import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(fileURLToPath(new URL('../',import.meta.url))),port=Number(process.argv[2]||8805);
const scenarios=new Set(['preparing','success','error','invalid','html','timeout','full','closed','status-error','unverified']);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg'};
createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1:'+port);
    if(url.pathname==='/_qa/form'){
      const scenario=scenarios.has(url.searchParams.get('scenario'))?url.searchParams.get('scenario'):'preparing';
      let html=await readFile(resolve(root,'original-song-form.html'),'utf8');
      const fixture=await readFile(resolve(root,'tests/form-fixture.js'),'utf8'),checks=await readFile(resolve(root,'tests/form-checks.js'),'utf8');
      html=html.replace('<head>','<head><base href="/">').replace('<script src="assets/original-song-form.js"></script>',`<script>window.fixtureScenario=${JSON.stringify(scenario)};${fixture}</script><script src="assets/original-song-form.js"></script><script>${checks}</script>`);
      res.writeHead(200,{'Content-Type':types['.html'],'Cache-Control':'no-store'});res.end(html);return;
    }
    if(url.pathname==='/_qa/game'){
      let html=await readFile(resolve(root,'cat-game/index.html'),'utf8');const checks=await readFile(resolve(root,'tests/game-checks.js'),'utf8');
      const storage=`const fixtureStorage={values:new Map(),blocked:false,getItem(k){if(this.blocked)throw Error('blocked');return this.values.get(k)??null},setItem(k,v){if(this.blocked)throw Error('blocked');this.values.set(k,String(v))}};const localStorage=fixtureStorage;`;
      html=html.replace('<head>','<head><base href="/">').replace("(()=>{'use strict';","(()=>{'use strict';"+storage).replace("addEventListener('beforeunload',()=>cancelAnimationFrame(raf));",checks+"\naddEventListener('beforeunload',()=>cancelAnimationFrame(raf));");
      res.writeHead(200,{'Content-Type':types['.html'],'Cache-Control':'no-store'});res.end(html);return;
    }
    const file=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+sep)){res.writeHead(403);res.end();return}
    const content=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(content);
  }catch{res.writeHead(404);res.end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log('Preview: http://127.0.0.1:'+port));
