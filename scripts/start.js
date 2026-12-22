const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const gift = require('../api/gift');
const types = {
  html:'text/html; charset=utf-8', css:'text/css; charset=utf-8',
  js:'text/javascript; charset=utf-8', webp:'image/webp', png:'image/png',
  mp3:'audio/mpeg', ttf:'font/ttf', svg:'image/svg+xml'
};
function createServer() {
  return http.createServer(async (req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    let file;
    try {file=new URL(req.url,'http://localhost').pathname;}
    catch {res.writeHead(400);return res.end();}
    if (file==='/api/gift') {
      try {return await gift(req,res);}
      catch {if (!res.headersSent) res.writeHead(500);return res.end();}
    }
    if (file==='/') file='/index.html';
    if (!['GET','HEAD'].includes(req.method) ||
        !/^\/(assets\/)?[\w-][\w.-]*$/.test(file) ||
        !fs.statSync('public'+file,{throwIfNoEntry:false})?.isFile()) {
      res.writeHead(404);return res.end();
    }
    res.setHeader('Content-Type',types[path.extname(file).slice(1)]||'text/plain');
    const size=fs.statSync('public'+file).size;
    let start=0,end=size-1;
    if(file.endsWith('.mp3')){
      res.setHeader('Accept-Ranges','bytes');
      const r=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
      if(r){
        start=Number(r[1]); if(r[2])end=Math.min(end,Number(r[2]));
        if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}
        res.statusCode=206;
        res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
      }
      res.setHeader('Content-Length',end-start+1);
    }
    if(req.method==='HEAD')return res.end();
    fs.createReadStream('public'+file,file.endsWith('.mp3')?{start,end}:{}).on('error',()=>res.destroy()).pipe(res);
  });
}
if (require.main===module) {
  try {
    require('./setup');
    const port=Number(process.env.PORT||3000);
    if (!Number.isInteger(port)||port<1||port>65535) throw Error('Use a PORT from 1 to 65535.');
    createServer().on('error',e=>{
      console.error(e.code==='EADDRINUSE' ? 'Port '+port+' is busy. Stop the other server with Ctrl+C or use a different PORT.' : e.message);
      process.exitCode=1;
    }).listen(port,'127.0.0.1',()=>{
      console.log('Open http://127.0.0.1:'+port);
      console.log('Phone preview: VS Code > Ports > Forward a Port > '+port+'. Leave this server running.');
    });
  } catch(e) {console.error(e.message); process.exitCode=1;}
}
module.exports=createServer;
