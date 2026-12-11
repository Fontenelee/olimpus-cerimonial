import {randomBytes} from 'node:crypto';
import {existsSync,writeFileSync} from 'node:fs';
if(!existsSync('.env.local')){writeFileSync('.env.local',`BETTER_AUTH_URL=http://127.0.0.1:3000\nBETTER_AUTH_SECRET=${randomBytes(48).toString('hex')}\nOLIMPUS_DATA_KEY=${randomBytes(32).toString('hex')}\nOLIMPUS_LOCAL_MODE=true\nOLIMPUS_DATA_DIR=./data\n`,{mode:0o600,flag:'wx'});console.log('Configuração local criada. Segredos não são exibidos.');}else console.log('Configuração local existente preservada.');
console.log('Depois de iniciar o servidor, abra /configurar-equipe para criar a primeira conta administradora.');
