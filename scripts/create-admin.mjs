import {existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
if(existsSync('.env.production'))process.loadEnvFile('.env.production');
const email=process.argv[process.argv.indexOf('--email')+1];
if(!process.argv.includes('--email')||!email?.includes('@'))throw new Error('Uso: npm run criar:admin -- --email email-da-conta');
const file=resolve(process.env.OLIMPUS_DATA_DIR||'data','olimpus.sqlite');
if(!existsSync(file))throw new Error('Banco ainda não existe. Inicie o site e cadastre sua conta primeiro.');
const db=new DatabaseSync(file);
db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; BEGIN IMMEDIATE');
try{
 if(db.prepare("SELECT id FROM user WHERE role='admin'").get()||db.prepare("SELECT value FROM app_setting WHERE key='owner'").get())throw new Error('A primeira administração já foi configurada.');
 const user=db.prepare('SELECT id,emailVerified,phone,cpfHash FROM user WHERE lower(email)=lower(?)').get(email);
 if(!user?.emailVerified||!user.phone||!user.cpfHash)throw new Error('Cadastre e confirme o e-mail da conta e complete CPF/telefone antes de promovê-la.');
 db.prepare("UPDATE user SET role='admin' WHERE id=?").run(user.id);
 db.prepare("INSERT INTO app_setting(key,value) VALUES('owner',?)").run(user.id);
 db.prepare('DELETE FROM session WHERE userId=?').run(user.id);
 db.prepare('INSERT INTO audit_event(actorId,action,targetId,createdAt) VALUES(?,?,?,?)').run('server-operator','initial_owner_cli',user.id,Date.now());
 db.exec('COMMIT');console.log('Primeira administração configurada. Entre novamente na conta.');
}catch(e){db.exec('ROLLBACK');throw e;}finally{db.close();}
