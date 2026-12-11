import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.PUBLIC_PREVIEW_URL;
if(!base)throw new Error('Informe PUBLIC_PREVIEW_URL');
const report={url:base,checks:[],errors:[]};
async function check(name,fn){try{await fn();report.checks.push({name,passed:true});console.log('PASS',name);}catch(e){report.checks.push({name,passed:false,error:e.message});console.log('FAIL',name,e.message);}}
const get=path=>fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(15000)});
await check('Site público responde por HTTPS',async()=>{const r=await get('/');assert.equal(r.status,200);assert.ok((await r.text()).includes('Olimpus'));assert.ok(r.headers.get('x-robots-tag').includes('noindex'));assert.equal(r.headers.get('set-cookie'),null);});
await check('Administração, API privada e arquivos locais bloqueados',async()=>{for(const path of ['/configurar-equipe','/area','/api/portal','/api/portal/team','/api/auth/get-session','/.env.local','/data/olimpus.sqlite','/api%2fportal'])assert.equal((await get(path)).status,404,path);});
await check('Gravações e cadastro bloqueados no acesso público',async()=>{for(const path of ['/api/portal/setup','/api/auth/sign-up/email','/api/portal/conversations/equipe-interna/messages'])assert.equal((await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:'{}',signal:AbortSignal.timeout(15000)})).status,403,path);});
await check('Configuração pública não expõe credenciais ou acesso local',async()=>{const data=await (await get('/api/auth-options')).json();assert.deepEqual(data,{google:false,mail:false,local:false,preview:true});});
const b=await chromium.launch({channel:'msedge',headless:true});
const page=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
page.on('pageerror',e=>report.errors.push(e.message));
await mkdir('test-results/public-preview',{recursive:true});
try{
 await check('Site, imagens e popup carregam pelo link público',async()=>{
  await page.goto(base,{waitUntil:'networkidle'});
  assert.equal(await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.getBoundingClientRect().top<innerHeight).every(i=>i.complete&&i.naturalWidth>0)),true);
  await page.getByRole('link',{name:'Minha área',exact:true}).click();
  await page.locator('.auth-dialog[open]').waitFor();
  await page.getByText('Prévia pública para apresentação.',{exact:false}).waitFor();
  assert.equal(await page.getByLabel('E-mail ou telefone',{exact:true}).isDisabled(),true);
  assert.equal(await page.getByRole('button',{name:'Entrar na minha área',exact:true}).isDisabled(),true);
  await page.screenshot({path:'test-results/public-preview/popup.png'});
 });
 await check('URL direta também restringe cadastro',async()=>{await page.goto(base+'/cadastro');await page.locator('.auth-dialog[open]').waitFor();assert.equal(await page.getByLabel('Nome completo',{exact:true}).isDisabled(),true);});
 await check('Instalação local mantém login habilitado',async()=>{await page.goto('http://127.0.0.1:3000/entrar');await page.locator('.auth-dialog[open]').waitFor();assert.equal(await page.getByLabel('E-mail ou telefone',{exact:true}).isDisabled(),false);assert.equal(await page.getByRole('button',{name:'Entrar na minha área',exact:true}).isDisabled(),false);});
 await check('Sem erros de execução',()=>assert.deepEqual(report.errors,[]));
}finally{await b.close();await writeFile('test-results/public-preview/report.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify({passed:report.checks.filter(c=>c.passed).length,total:report.checks.length}));
if(report.checks.some(c=>!c.passed))process.exitCode=1;
