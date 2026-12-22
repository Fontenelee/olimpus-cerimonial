import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,relative,extname,join} from 'node:path';
const report={checks:[],errors:[],failedRequests:[]};
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain'};
const server=createServer(async(req,res)=>{try{
 const path=new URL(req.url,'http://localhost').pathname;
 const prefixed=path.startsWith('/olimpus-cerimonial/');
 const root=resolve(prefixed?'dist-pages':'dist-static');
 const rest=prefixed?path.slice('/olimpus-cerimonial'.length):path;
 let file=resolve(root,'.'+decodeURIComponent(rest));
 if(relative(root,file).startsWith('..')){res.writeHead(403);res.end();return;}
 if((await stat(file)).isDirectory())file=join(file,'index.html');
 const data=await readFile(file);res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream'});res.end(data);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(3006,'127.0.0.1',r));
const browser=await chromium.launch({channel:'msedge',headless:true});
async function check(name,fn){try{await fn();report.checks.push({name,passed:true});console.log('PASS',name);}catch(e){report.checks.push({name,passed:false,error:e.message});console.log('FAIL',name,e.message);}}
try{
 for(const prefix of ['', '/olimpus-cerimonial']){
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const apiRequests=[];
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)report.failedRequests.push({url:r.url(),status:r.status()});});
  page.on('request',r=>{if(r.url().includes('/api/'))apiRequests.push(r.url());});
  const base='http://127.0.0.1:3006'+prefix;
  await check(`Página e mídia estáticas em ${prefix||'raiz'}`,async()=>{
   await page.goto(base+'/');await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.getBoundingClientRect().top<innerHeight).every(i=>i.complete&&i.naturalWidth>0)),true);
   if(prefix)assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://fontenelee.github.io/olimpus-cerimonial/');
  });
  await check(`Popup sem chamadas de backend em ${prefix||'raiz'}`,async()=>{
   await page.getByRole('link',{name:'Meu perfil',exact:true}).click();await page.locator('.auth-dialog[open]').waitFor();
   assert.equal(await page.locator('.auth-dialog input').count(),0);
   assert.equal(await page.getByRole('link',{name:'Experimentar os cursos'}).evaluate(el=>el.href),base+'/cursos-demonstracao/');
   assert.equal(await page.locator('a[href*="/admin"]').count(),0);
   await page.getByRole('link',{name:'Experimentar meu perfil'}).click();
   await page.getByLabel('Nome do cônjuge').fill("Teste");
   await page.getByRole('button',{name:'Atualizar prévia'}).click();
   await page.getByText(/Prévia atualizada/).waitFor();
   assert.equal(await page.locator('a[href*="/admin"]').count(),0);
   assert.deepEqual(apiRequests,[]);
  });
  await check(`URLs diretas e menu mobile em ${prefix||'raiz'}`,async()=>{
   await page.goto(base+'/privacidade/');assert.equal(await page.locator('h1').count(),1);
   await page.goto(base+'/entrar/');await page.locator('.auth-dialog[open]').waitFor();
   assert.equal(await page.locator('.auth-dialog input').count(),0);
   await page.goto(base+'/');await page.setViewportSize({width:390,height:844});
   await page.getByRole('button',{name:'Abrir menu'}).click();await page.getByRole('link',{name:'Meu perfil'}).click();
   await page.locator('.auth-dialog[open]').waitFor();
   assert.equal(await page.locator('.auth-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
   assert.deepEqual(apiRequests,[]);
  });
  await check('Demonstração e atalhos sem API privada em '+prefix,async()=>{
   await page.goto(base+'/');
   const demo=base+'/cursos-demonstracao/';
   const link=page.getByRole('link',{name:'Cursos · demonstração'});
   assert.equal(await link.evaluate(el=>el.href),demo);
   await page.goto(demo);
   await page.getByText('Os primeiros passos').first().waitFor();
   assert.ok(await page.locator('.ac-top img').evaluate(el=>el.naturalWidth>0));
   assert.equal(await page.getByRole('link',{name:'Voltar ao site'}).evaluate(el=>el.href),base+'/');
   assert.equal(await page.getByRole('button',{name:'Testar administração'}).count(),0);
   await page.goto(demo+'?admin=1');
   await page.getByRole('button',{name:'Criar curso'}).click();
   await page.getByLabel('Nome do curso').waitFor();
   await page.goto(base+'/admin/');
   assert.equal(await page.getByRole('link',{name:'Testar cursos'}).evaluate(el=>el.href),demo+'?admin=1');
   assert.deepEqual(apiRequests,[]);
  });
  await page.close();
 }
 await check('Arquivos de servidor não aparecem na versão estática',async()=>{for(const dir of ['dist-pages','dist-static']){assert.ok((await readFile(join(dir,'.nojekyll'),'utf8'))==='');for(const file of ['.env.local','data/olimpus.sqlite','api/auth/get-session/index.html'])await assert.rejects(stat(join(dir,file)));}});
 await check('Sem erros de execução ou assets perdidos',()=>{assert.deepEqual(report.errors,[]);assert.deepEqual(report.failedRequests,[]);});
}finally{await browser.close();await new Promise(r=>server.close(r));await mkdir('test-results/export',{recursive:true});await writeFile('test-results/export/static.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify({passed:report.checks.filter(c=>c.passed).length,total:report.checks.length}));
if(report.checks.some(c=>!c.passed))process.exitCode=1;
