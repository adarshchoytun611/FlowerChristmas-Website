const assert=require('node:assert/strict');
const server=require('./start')();
require('./setup');
server.listen(0,'127.0.0.1',async()=>{
  try {
    const url='http://127.0.0.1:'+server.address().port;
    const get=path=>fetch(url+path);
    for (const path of ['/','/app.js','/assets/icons.svg','/assets/opening.webp']) assert.equal((await get(path)).status,200);
    for (const path of ['/.env.local','/private.webp','/lib/photo.bin','/api/gift.js','/scripts/start.js']) assert.equal((await get(path)).status,404);
    assert.equal((await get('/api/gift')).status,401);
    const login=(password,checkOnly=false)=>fetch(url+'/api/gift',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:process.env.GIFT_USER,password,checkOnly})});
    assert.equal((await login(process.env.GIFT_PASSWORD+'!')).status,401);
    const check=await login(process.env.GIFT_PASSWORD,true);
    assert.equal(check.status,204);
    assert.equal(check.headers.has('set-cookie'),false);
    assert.equal((await get('/api/gift')).status,401);
    assert.equal((await login(process.env.GIFT_PASSWORD+'!',true)).status,401);
    const response=await login(process.env.GIFT_PASSWORD);
    assert.equal(response.status,204);
    const cookie=response.headers.get('set-cookie').split(';')[0];
    const photo=await fetch(url+'/api/gift',{headers:{cookie}});
    assert.equal(photo.status,200);
    assert.equal(photo.headers.get('content-type'),'image/webp');
    assert.equal(Buffer.from(await photo.arrayBuffer()).toString('ascii',8,12),'WEBP');
    const logout=await fetch(url+'/api/gift',{method:'DELETE',headers:{cookie}});
    assert.equal(logout.status,204);
    assert.match(logout.headers.get('set-cookie'),/present=; Path=\/api; Max-Age=0/);
    const music=await fetch(url+'/assets/just-the-two-of-us.mp3',{headers:{range:'bytes=0-31'}});
    assert.equal(music.status,206);
    assert.equal(music.headers.get('content-type'),'audio/mpeg');
    assert.equal((await music.arrayBuffer()).byteLength,32);
    console.log('Passed: logout, music range requests, website files, private paths, login, session and photo.');
  } finally {server.close();}
});
