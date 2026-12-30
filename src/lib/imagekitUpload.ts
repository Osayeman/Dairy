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

export async function fetchImageKitStatus(): Promise<ImageKitStatus> {
  try {
    const res = await fetch('/api/imagekit/status');
    if (!res.ok) return { configured: false, maxFileSize: MAX_UPLOAD_BYTES };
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
  let res: Response;
  try {
    res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
  } catch {
    throw new Error('Could not reach the server to verify your password. Please try again.');
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson
    ? ((await res.json().catch(() => ({}))) as { token?: string; error?: string })
    : {};

  if (res.status === 401) {
    throw new Error(
      'Incorrect password. Double-check for typos (or use your ADMIN_PASSWORD secret if you set one).'
    );
  }

  if (res.status === 429) {
    throw new Error(data.error || 'Too many attempts. Please wait a minute and try again.');
  }

  if (!res.ok || !isJson || !data.token) {
    throw new Error(
      data.error ||
        `Password service is unavailable (HTTP ${res.status}). Make sure the app server is running.`
    );
  }

  return data.token;
}

export function validateUploadFile(file: File): { ok: true; mediaType: 'image' | 'video' } | { ok: false; error: string } {
  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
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
