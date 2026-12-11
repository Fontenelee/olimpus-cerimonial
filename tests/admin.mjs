import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,relative,join,extname} from 'node:path';
import {validateContent} from '../src/lib/cms-schema.ts';
const report={checks:[],errors:[]};
async function check(name,fn){try{await fn();report.checks.push({name,passed:true});console.log('PASS',name);}catch(e){report.checks.push({name,passed:false,error:e.message});console.log('FAIL',name,e.message);}}
const original=JSON.parse(await readFile('src/content/site-data.json','utf8'));
await check('Validação rejeita links executáveis, páginas duplicadas e conteúdo desconhecido',()=>{
 for(const mutate of [d=>d.site.links.whatsapp='javascript:alert(1)',d=>d.site.logo='data:image/svg+xml,<svg/>',d=>d.site.phone='<script>',d=>d.site.whatsappNumber='numero',d=>d.privateKey='proibida',d=>d.pages=[{id:'p1',slug:'igual',title:'Página',description:'',body:'Texto',image:'',imageAlt:'',published:true},{id:'p2',slug:'igual',title:'Página',description:'',body:'Texto',image:'',imageAlt:'',published:true}]]){const d=structuredClone(original);mutate(d);assert.throws(()=>validateContent(d));}
 assert.equal(validateContent(original).site.name,original.site.name);
});
const root=resolve('dist-pages');const prefix='/olimpus-cerimonial';
const server=createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://local').pathname;if(!pathname.startsWith(prefix+'/')){res.writeHead(404);return res.end();}let file=resolve(root,'.'+decodeURIComponent(pathname.slice(prefix.length)));if(relative(root,file).startsWith('..'))throw Error();if((await stat(file)).isDirectory())file=join(file,'index.html');const data=await readFile(file);res.writeHead(200,{'content-type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'})[extname(file)]||'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(3006,'127.0.0.1',r));
const browser=await chromium.launch({channel:'msedge',headless:true});
await mkdir('.impeccable/review/admin',{recursive:true});
await mkdir('test-results/admin',{recursive:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
let state={head:'a'.repeat(40),tree:'b'.repeat(40),data:structuredClone(original)};let pending;let savedTree;let updates=0;let blobs=0;let blocked=false;let invalid=false;let failWrite=false;let statusPending=false;
const token='github_pat_SYNTHETIC_TEST_ONLY';
await context.route('https://api.github.com/**',async route=>{
 const request=route.request();const url=new URL(request.url());const path=url.pathname;const method=request.method();const body=request.postDataJSON();
 const respond=(value,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(value)});
 if(invalid)return respond({message:'Bad credentials'},401);
 if(path==='/user')return respond({login:'administradora-teste'});
 if(path==='/repos/Fontenelee/olimpus-cerimonial')return respond({permissions:{push:!blocked}});
 if(path.includes('/actions/workflows/'))return respond({workflow_runs:[{status:statusPending?'in_progress':'completed',conclusion:statusPending?null:'success',html_url:'https://github.com/Fontenelee/olimpus-cerimonial/actions'}]});
 if(path.endsWith('/git/ref/heads/main'))return respond({object:{sha:state.head}});
 if(path.includes('/contents/'))return respond({encoding:'base64',content:Buffer.from(JSON.stringify(state.data)).toString('base64')});
 if(path.includes('/git/commits/')&&method==='GET')return respond({tree:{sha:state.tree}});
 if(path.endsWith('/git/blobs')){blobs++;assert.match(body.content,/^[A-Za-z0-9+/=]+$/);return respond({sha:'c'.repeat(40)});}
 if(path.endsWith('/git/trees')){if(failWrite)return respond({message:'Forbidden'},403);savedTree=body;return respond({sha:'d'.repeat(40)});}
 if(path.endsWith('/git/commits')){pending={head:String(updates+1).repeat(40),tree:'d'.repeat(40),data:JSON.parse(savedTree.tree.find(x=>x.path==='src/content/site-data.json').content)};assert.deepEqual(body.parents,[state.head]);return respond({sha:pending.head});}
 if(path.endsWith('/git/refs/heads/main')){assert.equal(body.force,false);state=pending;updates++;return respond({object:{sha:state.head}});}
 if(path.endsWith('/commits'))return respond([{sha:state.head,html_url:'https://github.com/Fontenelee/olimpus-cerimonial',commit:{message:'Versão de teste sintética',author:{date:'2026-12-11T12:00:00Z',name:'Teste'}}}]);
 return respond({message:'Unexpected '+path},404);
});
await context.route('https://fontenelee.github.io/olimpus-cerimonial/deploy-info.json*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({commit:state.head})}));
const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
page.on('dialog',d=>d.accept());
const url='http://127.0.0.1:3006/olimpus-cerimonial/admin/';
const connect=async()=>{await page.getByLabel('Chave de acesso do GitHub',{exact:true}).fill(token);await page.getByRole('button',{name:'Conectar e editar'}).click();await page.getByRole('heading',{name:/^Contatos/}).waitFor();};
try{
 await check('Conexão exige credencial e permissão de edição',async()=>{
  await page.goto(url);await page.screenshot({path:'.impeccable/review/admin/conexao-desktop.png',fullPage:true});
  invalid=true;await page.getByLabel('Chave de acesso do GitHub',{exact:true}).fill('token-invalido');await page.getByRole('button',{name:'Conectar e editar'}).click();await page.getByRole('alert').filter({hasText:'chave expirou'}).waitFor();
  invalid=false;blocked=true;await page.getByRole('button',{name:'Conectar e editar'}).click();await page.getByRole('alert').filter({hasText:'permissão'}).waitFor();
  blocked=false;await connect();assert.equal(updates,0);
 });
 await check('Contatos, rascunho recuperado e chave somente em memória',async()=>{
  await page.getByLabel('Telefone',{exact:true}).fill('(61) 99999-0000');await page.getByLabel('Número do WhatsApp',{exact:true}).fill('5561999990000');await page.waitForTimeout(700);
  const storage=await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}));assert.ok(storage.includes('99999-0000'));assert.ok(!storage.includes(token));
  await page.screenshot({path:'.impeccable/review/admin/contatos-desktop.png',fullPage:true});
  await page.reload();await page.getByRole('heading',{name:'Conectar ao GitHub'}).waitFor();await connect();assert.equal(await page.getByLabel('Telefone',{exact:true}).inputValue(),'(61) 99999-0000');
 });
 await check('Validação impede publicação de endereço inválido',async()=>{
  await page.getByLabel('Instagram',{exact:true}).fill('javascript:alert(1)');await page.getByRole('button',{name:'Revisar e publicar'}).click();await page.getByRole('alert').filter({hasText:'https://'}).waitFor();assert.equal(updates,0);await page.getByLabel('Instagram',{exact:true}).fill(original.site.links.instagram);
 });
 await check('Criar página com título, endereço, texto e visibilidade',async()=>{
  await page.getByRole('button',{name:'Páginas',exact:true}).click();await page.getByRole('button',{name:'Criar página',exact:true}).click();await page.getByLabel('Título da página',{exact:true}).fill('Página de teste sintética');await page.getByLabel('Endereço da página',{exact:true}).fill('pagina-teste');await page.getByLabel('Texto da página',{exact:true}).fill('Conteúdo sintético para teste automatizado.\n\nSegundo parágrafo.');await page.getByLabel('Publicar página e mostrar no rodapé').check();await page.screenshot({path:'.impeccable/review/admin/paginas-desktop.png',fullPage:true});
 });
 await check('Envio de imagem entra na mesma publicação do conteúdo',async()=>{
  await page.getByRole('button',{name:'Fotos e logo',exact:true}).click();await page.locator('input[type=file]').first().setInputFiles('assets/brand/olimpus-logo-transparent.png');await page.getByRole('status').filter({hasText:'Imagem pronta'}).waitFor();
  await page.getByRole('button',{name:'Revisar e publicar'}).click();await page.getByRole('dialog').waitFor();await page.screenshot({path:'.impeccable/review/admin/revisao-desktop.png',fullPage:true});await page.getByRole('button',{name:'Publicar agora',exact:true}).click();await page.getByText('Site publicado com sucesso.',{exact:true}).waitFor();
  assert.equal(updates,1);assert.equal(blobs,1);assert.equal(state.data.site.phone,'(61) 99999-0000');assert.equal(state.data.pages[0].slug,'pagina-teste');assert.ok(savedTree.base_tree);assert.equal(savedTree.tree.length,2);assert.ok(!JSON.stringify(savedTree).includes(token));
 });
 await check('Conflito preserva rascunho e não sobrescreve outra versão',async()=>{
  await page.getByRole('button',{name:/^Contatos/}).click();await page.getByLabel('Telefone',{exact:true}).fill('(61) 98888-0000');state.head='f'.repeat(40);await page.getByRole('button',{name:'Revisar e publicar'}).click();await page.getByRole('button',{name:'Publicar agora',exact:true}).click();await page.getByRole('alert').filter({hasText:'outra sessão'}).waitFor();assert.equal(updates,1);assert.equal(await page.getByLabel('Telefone',{exact:true}).inputValue(),'(61) 98888-0000');await page.screenshot({path:'.impeccable/review/admin/conflito-desktop.png',fullPage:true});
 });
 await check('Falha de gravação permite tentar novamente sem perder dados',async()=>{
  await page.getByRole('button',{name:'Recarregar do GitHub'}).click();await page.getByRole('status').filter({hasText:'Conteúdo atualizado'}).waitFor();await page.getByLabel('Telefone',{exact:true}).fill('(61) 97777-0000');failWrite=true;await page.getByRole('button',{name:'Revisar e publicar'}).click();await page.getByRole('button',{name:'Publicar agora',exact:true}).click();await page.getByRole('alert').filter({hasText:'recusou'}).waitFor();assert.equal(updates,1);assert.equal(await page.getByLabel('Telefone',{exact:true}).inputValue(),'(61) 97777-0000');failWrite=false;
 });
 await check('Erro de publicação ganha foco visível no fim de um editor mobile',async()=>{
  await page.setViewportSize({width:390,height:844});await page.getByLabel('Instagram',{exact:true}).fill('link-invalido');await page.getByRole('button',{name:'Recarregar do GitHub'}).scrollIntoViewIfNeeded();await page.getByRole('button',{name:'Revisar e publicar'}).click();const alert=page.getByRole('alert').filter({hasText:'https://'});await alert.waitFor();await page.waitForTimeout(100);assert.equal(await alert.evaluate(el=>el===document.activeElement),true);const box=await alert.boundingBox();assert.ok(box.y>=0&&box.y+box.height<735);await page.screenshot({path:'.impeccable/review/admin/erro-mobile.png',fullPage:true});await page.getByLabel('Instagram',{exact:true}).fill(original.site.links.instagram);
 });
 await check('Acompanhamento esgotado informa estado não confirmado e permite nova consulta',async()=>{
  await page.clock.install();statusPending=true;await page.getByRole('button',{name:'Revisar e publicar'}).click();await page.getByRole('button',{name:'Publicar agora',exact:true}).click();await page.getByText('Conteúdo salvo. Publicação em andamento…',{exact:true}).waitFor();
  for(let i=0;i<43;i++){await page.clock.runFor(10000);await new Promise(r=>setTimeout(r,20));}
  await page.getByText('Conteúdo salvo. Publicação ainda não confirmada.',{exact:true}).waitFor();await page.screenshot({path:'.impeccable/review/admin/publicacao-nao-confirmada-mobile.png',fullPage:true});statusPending=false;await page.getByRole('button',{name:'Verificar publicação novamente'}).click();await page.getByText('Site publicado com sucesso.',{exact:true}).waitFor();
 });
 await check('Acessibilidade automatizada do painel conectado',async()=>{
  const result=await new AxeBuilder({page}).analyze();await writeFile('test-results/admin/axe.json',JSON.stringify(result.violations,null,2));assert.deepEqual(result.violations.map(v=>v.id),[]);
 });
 await check('Histórico, mobile e desconexão',async()=>{
  await page.getByRole('button',{name:'Histórico',exact:true}).click();await page.getByText('Versão de teste sintética',{exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:/^Contatos/}).click();await page.getByLabel('Telefone',{exact:true}).fill('(61) 96666-0000');await page.screenshot({path:'.impeccable/review/admin/contatos-mobile.png',fullPage:true});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('button',{name:'Revisar e publicar'}).click();await page.screenshot({path:'.impeccable/review/admin/revisao-mobile.png',fullPage:true});await page.keyboard.press('Escape');await page.getByRole('button',{name:'Sair',exact:true}).click();await page.getByRole('heading',{name:'Conectar ao GitHub'}).waitFor();assert.equal(await page.getByLabel('Chave de acesso do GitHub',{exact:true}).inputValue(),'');await page.screenshot({path:'.impeccable/review/admin/conexao-mobile.png',fullPage:true});
 });
 await check('Interface sem erros de execução',()=>assert.deepEqual(report.errors,[]));
}finally{await browser.close();await new Promise(r=>server.close(r));await writeFile('test-results/admin/report.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify({passed:report.checks.filter(c=>c.passed).length,total:report.checks.length}));if(report.checks.some(c=>!c.passed))process.exitCode=1;
