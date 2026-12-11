import {randomBytes} from 'node:crypto';
import {existsSync,writeFileSync} from 'node:fs';
const origin=new URL(process.argv[2]||'http://invalid');
if(origin.protocol!=='https:'||origin.hostname==='invalid')throw new Error('Uso: npm run configurar:producao -- https://seu-dominio.com');
if(existsSync('.env.production'))throw new Error('.env.production já existe e foi preservado. Edite sua configuração sem regenerar chaves em uso.');
writeFileSync('.env.production',`BETTER_AUTH_URL=${origin.origin}\nBETTER_AUTH_SECRET=${randomBytes(48).toString('hex')}\nOLIMPUS_DATA_KEY=${randomBytes(32).toString('hex')}\nOLIMPUS_LOCAL_MODE=false\nOLIMPUS_DATA_DIR=./data\nHOST=0.0.0.0\nPORT=3000\nSMTP_HOST=\nSMTP_PORT=587\nSMTP_USER=\nSMTP_PASSWORD=\nSMTP_FROM=\nGOOGLE_CLIENT_ID=\nGOOGLE_CLIENT_SECRET=\nTRUSTED_IP_HEADER=\n`,{mode:0o600,flag:'wx'});
console.log('.env.production criado com chaves exclusivas. Configure SMTP antes de liberar cadastro. Segredos não são exibidos.');
