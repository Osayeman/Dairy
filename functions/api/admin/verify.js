const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const DEFAULT_PASS_SALT = 'doodle-memories-static-v1';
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

async function sha256Hex(str) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(str));
  return toHex(digest);
}

async function hmacSha256Hex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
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
    return hmacSha256Hex(ikPriv, 'doodle-memories-session-v1');
  }
  const adminPass = String(env.ADMIN_PASSWORD || '').trim();
  if (adminPass) {
    return hmacSha256Hex(adminPass, 'doodle-memories-session-v1');
  }
  return hmacSha256Hex(DEFAULT_PASS_DIGEST, 'doodle-memories-session-v1');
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

export async function onRequestPost(context) {
  const env = context.env || {};
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request.' }, 400);
  }

  const candidate = typeof body?.password === 'string' ? body.password.trim() : '';
  if (!candidate || candidate.length > 128) {
    return jsonResponse({ error: 'Incorrect password.' }, 401);
  }

  const envPass = String(env.ADMIN_PASSWORD || '').trim();
  let ok = false;
  if (envPass.length > 0) {
    const a = await sha256Hex(`${DEFAULT_PASS_SALT}:${candidate}`);
    const b = await sha256Hex(`${DEFAULT_PASS_SALT}:${envPass}`);
    ok = timingSafeEqualStr(a, b);
  } else {
    const digest = await sha256Hex(`${DEFAULT_PASS_SALT}:${candidate}`);
    ok = timingSafeEqualStr(digest, DEFAULT_PASS_DIGEST);
  }

  if (!ok) {
    return jsonResponse({ error: 'Incorrect password.' }, 401);
  }

  const exp = Date.now() + TOKEN_TTL_MS;
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = toHex(nonceBytes);
  const payload = `${exp}.${nonce}`;
  const secret = await getSessionSecret(env);
  const sig = await hmacSha256Hex(secret, payload);

  return jsonResponse({ token: `${payload}.${sig}`, expiresInMs: TOKEN_TTL_MS }, 200);
}
