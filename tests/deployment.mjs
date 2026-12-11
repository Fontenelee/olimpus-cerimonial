import {spawn,spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {mkdir,mkdtemp,writeFile,readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
await mkdir('work',{recursive:true});
const fixture=await mkdtemp(resolve('work/deploy-test-'));
const env={...process.env,BETTER_AUTH_URL:'https://olimpus.example',BETTER_AUTH_SECRET:randomBytes(48).toString('hex'),OLIMPUS_DATA_KEY:randomBytes(32).toString('hex'),OLIMPUS_LOCAL_MODE:'false',OLIMPUS_DATA_DIR:fixture,HOST:'127.0.0.1',PORT:'3005',SMTP_HOST:'',SMTP_FROM:''};
const report={checks:[]};
async function check(name,fn){try{await fn();report.checks.push({name,passed:true});console.log('PASS',name);}catch(e){report.checks.push({name,passed:false,error:e.message});console.log('FAIL',name,e.message);}}
await check('Servidor de produção rejeita modo local',()=>{const r=spawnSync(process.execPath,['scripts/start-production.mjs'],{env:{...env,OLIMPUS_LOCAL_MODE:'true'},encoding:'utf8'});assert.notEqual(r.status,0);assert.match(r.stderr,/OLIMPUS_LOCAL_MODE/);});
await check('Configuração de produção cria chaves sem exibir valores e preserva arquivo existente',async()=>{
 const command=[resolve('scripts/setup-production.mjs'),'https://olimpus.example'];
 const first=spawnSync(process.execPath,command,{cwd:fixture,encoding:'utf8'});assert.equal(first.status,0);const data=await readFile(join(fixture,'.env.production'),'utf8');assert.match(data,/OLIMPUS_LOCAL_MODE=false/);assert.match(data,/OLIMPUS_DATA_KEY=[a-f0-9]{64}/);assert.ok(!first.stdout.includes(data.match(/BETTER_AUTH_SECRET=(.+)/)[1]));const second=spawnSync(process.execPath,command,{cwd:fixture,encoding:'utf8'});assert.notEqual(second.status,0);assert.equal(await readFile(join(fixture,'.env.production'),'utf8'),data);
});
let server;
try{
 server=spawn(process.execPath,['scripts/start-production.mjs'],{env,stdio:'ignore',windowsHide:true});
 await check('Servidor de produção responde e bloqueia configuração pública de administrador',async()=>{
  let response;for(let i=0;i<50;i++){try{response=await fetch('http://127.0.0.1:3005/entrar');if(response.ok)break;}catch{}await new Promise(r=>setTimeout(r,300));}
  assert.equal(response?.status,200);const options=await (await fetch('http://127.0.0.1:3005/api/auth-options')).json();assert.equal(options.local,false);
  const setup=await fetch('http://127.0.0.1:3005/configurar-equipe',{redirect:'manual'});assert.equal(setup.status,307);assert.match(setup.headers.get('location'),/entrar/);
  assert.equal((await fetch('http://127.0.0.1:3005/api/auth/get-session')).status,200);
 });
 await check('CLI administrativo exige conta verificada, revoga sessão e não configura segunda administração',()=>{
  const db=new DatabaseSync(join(fixture,'olimpus.sqlite'));const now=new Date().toISOString();
  db.prepare('INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt,role,phone,cpfHash) VALUES(?,?,?,?,?,?,?,?,?)').run('test-owner','Admin de teste','admin@olimpus.test',0,now,now,'client','5561990000000','fixture-hash');
  const command=['scripts/create-admin.mjs','--email','admin@olimpus.test'];
  assert.notEqual(spawnSync(process.execPath,command,{env,encoding:'utf8'}).status,0);
  db.prepare('UPDATE user SET emailVerified=1 WHERE id=?').run('test-owner');
  db.prepare('INSERT INTO session(id,expiresAt,token,createdAt,updatedAt,userId) VALUES(?,?,?,?,?,?)').run('test-session',new Date(Date.now()+600000).toISOString(),'test-token',now,now,'test-owner');
  const result=spawnSync(process.execPath,command,{env,encoding:'utf8'});assert.equal(result.status,0,result.stderr);
  assert.equal(db.prepare('SELECT role FROM user WHERE id=?').get('test-owner').role,'admin');assert.equal(db.prepare('SELECT count(*) AS n FROM session WHERE userId=?').get('test-owner').n,0);
  assert.notEqual(spawnSync(process.execPath,command,{env,encoding:'utf8'}).status,0);db.close();
 });
}finally{server?.kill();await mkdir('test-results/export',{recursive:true});await writeFile('test-results/export/production.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify({passed:report.checks.filter(c=>c.passed).length,total:report.checks.length}));if(report.checks.some(c=>!c.passed))process.exitCode=1;
