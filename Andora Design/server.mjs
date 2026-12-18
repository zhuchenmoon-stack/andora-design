#!/usr/bin/env node
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname, sep } from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
const mobileRoot=resolve(root,'../小易移动端');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.md':'text/plain; charset=utf-8','.zip':'application/zip'};
const port=Number(process.env.PORT||4173);
const within=(dir,file)=>file.startsWith(dir.endsWith(sep)?dir:dir+sep);
http.createServer(async(req,res)=>{
  try {
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let base=root, rel=pathname==='/'?'/index.html':pathname;
    if(pathname==='/小易移动端'||pathname.startsWith('/小易移动端/')){
      base=mobileRoot;
      const tail=pathname.slice('/小易移动端'.length);
      rel=!tail||tail==='/'?'/index.html':tail;
    }else if(pathname==='/Andora Design'||pathname.startsWith('/Andora Design/')){
      const tail=pathname.slice('/Andora Design'.length);
      rel=!tail||tail==='/'?'/index.html':tail;
    }
    const file=resolve(base,'.'+rel);
    if(!within(base,file)){res.writeHead(403);res.end('Forbidden');return;}
    const data=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data);
  }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`设计系统-组件库: http://127.0.0.1:${port}`));
