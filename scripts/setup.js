const fs = require('node:fs');
const crypto = require('node:crypto');
if (typeof process.loadEnvFile !== 'function' || typeof require('node:util').parseEnv !== 'function') throw Error('Install Node.js 24 and reopen VS Code.');
fs.mkdirSync('lib', { recursive: true });
if (fs.existsSync('lib/photo.bin') && !fs.existsSync('.env.local'))
  throw Error('Restore .env.local from the original setup before starting this copy. See README.md.');
if (!fs.existsSync('.env.local')) {
  if (!fs.existsSync('.env.gift')) throw Error('Restore your private .env.local from the original project before starting.');
  fs.writeFileSync(
    '.env.local',
    'GIFT_SECRET=' + crypto.randomBytes(32).toString('hex') + '\n',
    { mode: 0o600 },
  );
}
// Apply the local-only login once. The photo encryption key must stay unchanged.
if (fs.existsSync('.env.gift')) {
  const { parseEnv } = require('node:util');
  const incoming = parseEnv(fs.readFileSync('.env.gift', 'utf8'));
  let local = fs.readFileSync('.env.local', 'utf8');
  if (!parseEnv(local).GIFT_SECRET)
    throw Error('Missing GIFT_SECRET. Restore .env.local before continuing.');
  for (const field of ['GIFT_USER', 'GIFT_PASSWORD']) {
    if (!incoming[field]) throw Error('Incomplete .env.gift');
    local = local
      .split('\n')
      .filter((x) => !x.trim().startsWith(field + '='))
      .join('\n');
    local += '\n' + field + '=' + incoming[field] + '\n';
  }
  fs.writeFileSync('.env.local.tmp', local, { mode: 0o600 });
  fs.renameSync('.env.local.tmp', '.env.local');
  fs.unlinkSync('.env.gift');
}
process.loadEnvFile('.env.local');
if (!fs.existsSync('lib/photo.bin')) {
  const key = Buffer.from(process.env.GIFT_SECRET, 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const bytes = cipher.update(
    fs.readFileSync(fs.existsSync('private.webp') ? 'private.webp' : '../private.webp'),
  );
  fs.writeFileSync('lib/photo.bin', Buffer.concat([iv, bytes, cipher.final(), cipher.getAuthTag()]));
  console.log('Private photo prepared. Keep .env.local safe.');
}

require('./check')();
