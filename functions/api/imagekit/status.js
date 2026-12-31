const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB

export async function onRequestGet(context) {
  const env = context.env || {};
  const publicKey = String(env.IMAGEKIT_PUBLIC_KEY || '').trim();
  const privateKey = String(env.IMAGEKIT_PRIVATE_KEY || '').trim();
  const urlEndpoint = String(env.IMAGEKIT_URL_ENDPOINT || '').trim();
  const configured = Boolean(publicKey && privateKey && urlEndpoint.startsWith('https://'));

  return new Response(
    JSON.stringify({ configured, maxFileSize: MAX_UPLOAD_BYTES }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
}
