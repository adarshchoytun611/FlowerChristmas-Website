const crypto = require('node:crypto');
const fs = require('node:fs');
const attempts = new Map();
const hash = (value) => crypto.createHash('sha256').update(String(value)).digest();
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));

module.exports = async function gift(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const end = (code, message = '') => {
    res.statusCode = code;
    res.end(message);
  };
  const { GIFT_SECRET: secret, GIFT_USER: user, GIFT_PASSWORD: password, VERCEL } = process.env;
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', 'present=; Path=/api; Max-Age=0; HttpOnly; SameSite=Strict' +
      (VERCEL || req.headers['x-forwarded-proto']==='https' ? '; Secure' : ''));
    return end(204);
  }
  if (!user || !password || !/^[a-f0-9]{64}$/i.test(secret || '') || (VERCEL && password === 'unwrap-me'))
    return end(503);
  const sign = (expiry) =>
    crypto
      .createHmac('sha256', Buffer.from(secret, 'hex'))
      .update(JSON.stringify(['session', expiry, user, password]))
      .digest('hex');
  if (req.method === 'POST') {
    if (!req.headers['content-type']?.startsWith('application/json')) return end(415);
    const ip = String((VERCEL && req.headers['x-real-ip']) || req.socket?.remoteAddress || 'local');
    const now = Date.now();
    for (const [id, a] of attempts) if (now > a.until) attempts.delete(id);
    const a = attempts.get(ip) || { count: 0, until: now + 60000 };
    if (a.count >= 10) return end(429);
    let body = req.body;
    try {
      if (!body) {
        body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 2048) return end(413);
        }
      }
      if (typeof body === 'string') body = JSON.parse(body);
    } catch {
      return end(400);
    }
    if (
      typeof body?.username !== 'string' ||
      typeof body.password !== 'string' ||
      !(same(body.username.trim(), user) & same(body.password, password))
    ) {
      a.count++;
      attempts.set(ip, a);
      return end(401);
    }
    // Live checks use the same attempt limit and never start a session.
    if (body.checkOnly === true) return end(204);
    attempts.delete(ip);
    const expiry = String(now + 3600000);
    res.setHeader(
      'Set-Cookie',
      'present=' +
        expiry +
        '.' +
        sign(expiry) +
        '; Path=/api; Max-Age=3600; HttpOnly; SameSite=Strict' +
        (VERCEL || req.headers['x-forwarded-proto']==='https' ? '; Secure' : ''),
    );
    return end(204);
  }
  if (req.method !== 'GET') return end(405);
  const [, expires, mac] = req.headers.cookie?.match(/(?:^|; *)present=(\d+)\.([a-f0-9]{64})/) || [];
  if (!expires || Date.now() > Number(expires) || !same(mac, sign(expires))) return end(401);
  try {
    const bytes = fs.readFileSync(process.cwd() + '/lib/photo.bin');
    const cipher = crypto.createDecipheriv(
      'aes-256-gcm',
      Buffer.from(secret, 'hex'),
      bytes.subarray(0, 12),
    );
    cipher.setAuthTag(bytes.subarray(-16));
    const photo = Buffer.concat([cipher.update(bytes.subarray(12, -16)), cipher.final()]);
    res.setHeader('Content-Type', 'image/webp');
    return end(200, photo);
  } catch {
    return end(503);
  }
};
