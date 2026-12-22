const fs = require('node:fs');
const crypto = require('node:crypto');

function check() {
  if (!process.env.VERCEL && fs.existsSync('.env.local')) {
    process.loadEnvFile('.env.local');
  }
  const {GIFT_USER: user, GIFT_PASSWORD: pass, GIFT_SECRET: secret} = process.env;
  if (!user?.trim() || !pass?.trim() || pass === 'unwrap-me' || !/^[a-f0-9]{64}$/i.test(secret || '')) {
    throw Error('Check GIFT_USER, GIFT_PASSWORD and GIFT_SECRET in .env.local or Vercel. See README.md.');
  }
  if (!fs.existsSync('lib/photo.bin')) throw Error('Missing lib/photo.bin. Run npm run setup in the original project.');
  for (const file of ['index.html','style.css','app.js','scene.js','bloom.js','assets/under-tree.webp','assets/just-the-two-of-us.mp3','assets/noel.webp','assets/winter.svg','assets/antlers.webp','assets/kitten.webp','winter.css','winter.js','assets/gift.webp','assets/flowers.png','assets/opening.webp','assets/icons.svg','assets/hand.ttf','assets/ui.ttf','assets/title.ttf']) {
    if (!fs.existsSync('public/'+file)) throw Error('Missing public/'+file);
  }
  const bytes = fs.readFileSync('lib/photo.bin');
  try {
    const d = crypto.createDecipheriv('aes-256-gcm',Buffer.from(secret,'hex'),bytes.subarray(0,12));
    d.setAuthTag(bytes.subarray(-16));
    const image = Buffer.concat([d.update(bytes.subarray(12,-16)),d.final()]);
    if (image.toString('ascii',8,12)!=='WEBP') throw Error();
  } catch {
    throw Error('The encrypted photo and GIFT_SECRET do not match. Restore the matching key from your private backup.');
  }
}
if (require.main===module) {
  try { check(); console.log('Build check passed. Assets, login settings and encrypted photo are ready.'); }
  catch(error) {console.error(error.message);process.exitCode=1;}
}
module.exports=check;
