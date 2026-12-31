export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB

export interface ImageKitStatus {
  configured: boolean;
  maxFileSize: number;
}

interface ImageKitAuthPayload {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  urlEndpoint: string;
  maxFileSize: number;
  folder: string;
}

export interface UploadedMediaResult {
  url: string;
  fileId: string;
  name: string;
  mediaType: 'image' | 'video';
}

export const STATIC_SESSION_TOKEN = 'static-local-only';
const STATIC_PASS_SALT = 'doodle-memories-static-v1';
const STATIC_PASS_DIGEST = '196e6edfdb600a8e9f5c6a7086d018aae135ce07c147afbfea3042f865cc41a1';

function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyStaticAdminPassword(password: string): Promise<boolean> {
  if (!password || password.length > 128 || !globalThis.crypto?.subtle) {
    return false;
  }
  const encoded = new TextEncoder().encode(`${STATIC_PASS_SALT}:${password}`);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return constantTimeHexEqual(hashHex, STATIC_PASS_DIGEST);
}

export async function fetchImageKitStatus(): Promise<ImageKitStatus> {
  try {
    const res = await fetch('/api/imagekit/status', { cache: 'no-store' });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { configured: false, maxFileSize: MAX_UPLOAD_BYTES };
    }
    const data = (await res.json()) as Partial<ImageKitStatus>;
    return {
      configured: Boolean(data.configured),
      maxFileSize: typeof data.maxFileSize === 'number' ? data.maxFileSize : MAX_UPLOAD_BYTES,
    };
  } catch {
    return { configured: false, maxFileSize: MAX_UPLOAD_BYTES };
  }
}

export async function verifyAdminPasswordOnServer(password: string): Promise<string> {
  let res: Response | null = null;
  try {
    res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
  } catch {
    res = null;
  }

  if (res) {
    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson
      ? ((await res.json().catch(() => ({}))) as { token?: string; error?: string })
      : {};

    // Always trust explicit JSON rejections or rate limits from the live backend.
    if (res.status === 401 && isJson && typeof data.error === 'string') {
      throw new Error(
        'Incorrect password. Double-check for typos (or use your ADMIN_PASSWORD secret if you set one).'
      );
    }

    if (res.status === 429 && isJson && typeof data.error === 'string') {
      throw new Error(data.error);
    }

    if (res.ok && isJson && data.token) {
      return data.token;
    }
  }

  // On static/edge hosts (e.g. EdgeOne Pages) where the Node backend route isn't served
  // or returns a proxy error (403/404/405/500/502/503/HTML), verify against the salted
  // local digest so the browser-side editor still unlocks cleanly.
  if (!globalThis.crypto?.subtle) {
    throw new Error('Password check requires HTTPS or the app server.');
  }

  const ok = await verifyStaticAdminPassword(password);
  if (!ok) {
    throw new Error('Incorrect password. Please try again.');
  }
  return STATIC_SESSION_TOKEN;
}

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp|svg)$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv|3gp|mkv)$/i;

export function validateUploadFile(file: File): { ok: true; mediaType: 'image' | 'video' } | { ok: false; error: string } {
  const isImage = file.type.startsWith('image/') || (!file.type && IMAGE_EXT_RE.test(file.name));
  const isVideo = file.type.startsWith('video/') || (!file.type && VIDEO_EXT_RE.test(file.name));
  if (!isImage && !isVideo) {
    return { ok: false, error: 'Please pick a photo or video file.' };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return { ok: false, error: `File is ${sizeMb} MB. Uploads can be up to 20 MB.` };
  }
  return { ok: true, mediaType: isVideo ? 'video' : 'image' };
}

/**
 * Uploads a photo or video (up to 20 MB) directly to ImageKit using short-lived
 * HMAC-SHA1 upload auth parameters signed by our server (/api/imagekit/auth).
 */
export async function uploadFileToImageKit(
  file: File,
  adminToken: string,
  slotNumber: number,
  onProgress?: (percent: number) => void
): Promise<UploadedMediaResult> {
  const validation = validateUploadFile(file);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const authRes = await fetch('/api/imagekit/auth', {
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
  });
  const authData = (await authRes.json().catch(() => ({}))) as Partial<ImageKitAuthPayload> & {
    error?: string;
  };
  if (!authRes.ok || !authData.signature || !authData.token || !authData.publicKey || !authData.expire) {
    throw new Error(authData.error || 'Unable to authorize ImageKit upload.');
  }

  const safeName = `memory-${String(slotNumber).padStart(2, '0')}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('fileName', safeName);
  formData.append('publicKey', authData.publicKey);
  formData.append('signature', authData.signature);
  formData.append('expire', String(authData.expire));
  formData.append('token', authData.token);
  formData.append('folder', authData.folder || '/doodle-memories');
  formData.append('useUniqueFileName', 'true');

  return new Promise<UploadedMediaResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://upload.imagekit.io/api/v1/files/upload');

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        const pct = Math.min(100, Math.round((evt.loaded / evt.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as {
          url?: string;
          fileId?: string;
          name?: string;
          message?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.url && parsed.url.startsWith('https://')) {
          if (parsed.url.length > 500) {
            reject(new Error('ImageKit returned a URL longer than 500 characters.'));
            return;
          }
          resolve({
            url: parsed.url,
            fileId: parsed.fileId || '',
            name: parsed.name || file.name,
            mediaType: validation.mediaType,
          });
        } else {
          reject(new Error(parsed.message || `Upload failed (status ${xhr.status}).`));
        }
      } catch {
        reject(new Error('Unexpected response from ImageKit.'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading to ImageKit.'));
    };

    xhr.send(formData);
  });
}
