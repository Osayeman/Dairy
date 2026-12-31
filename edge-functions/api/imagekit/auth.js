const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB
const DEFAULT_PASS_DIGEST = '196e6edfdb600a8e9f5c6a7086d018aae135ce07c147afbfea3042f865cc41a1';

const enc = new TextEncoder();

function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualStr(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacHex(hashAlgo, secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: hashAlgo },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toHex(sig);
}

async function getSessionSecret(env) {
  const explicit = String(env.SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  const ikPriv = String(env.IMAGEKIT_PRIVATE_KEY || '').trim();
  if (ikPriv) {
    return hmacHex('SHA-256', ikPriv, 'doodle-memories-session-v1');
  }
  const adminPass = String(env.ADMIN_PASSWORD || '').trim();
  if (adminPass) {
    return hmacHex('SHA-256', adminPass, 'doodle-memories-session-v1');
  }
  return hmacHex('SHA-256', DEFAULT_PASS_DIGEST, 'doodle-memories-session-v1');
}

async function isValidAdminToken(token, env) {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  if (!/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(sig)) return false;
  const secret = await getSessionSecret(env);
  const expected = await hmacHex('SHA-256', secret, `${expStr}.${nonce}`);
  return timingSafeEqualStr(sig, expected);
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestGet(context) {
  const env = context.env || {};
  const authHeader = context.request.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const adminToken = match ? match[1].trim() : '';

  if (!(await isValidAdminToken(adminToken, env))) {
    return jsonResponse({ error: 'Unauthorized: please unlock Admin Studio first.' }, 401);
  }

  const publicKey = String(env.IMAGEKIT_PUBLIC_KEY || '').trim();
  const privateKey = String(env.IMAGEKIT_PRIVATE_KEY || '').trim();
  const urlEndpoint = String(env.IMAGEKIT_URL_ENDPOINT || '').trim();

  if (!publicKey || !privateKey || !urlEndpoint.startsWith('https://')) {
    return jsonResponse(
      {
        error:
          'ImageKit is not configured yet. Add IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in EdgeOne environment variables.',
      },
      503
    );
  }

  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 600; // 10 min validity
  const signature = await hmacHex('SHA-1', privateKey, `${token}${expire}`);

  return jsonResponse({
    token,
    expire,
    signature,
    publicKey,
    urlEndpoint,
    maxFileSize: MAX_UPLOAD_BYTES,
    folder: '/doodle-memories',
  });
}
