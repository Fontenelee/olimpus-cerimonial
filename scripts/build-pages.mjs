import {cp,mkdir,mkdtemp,readFile,writeFile,readdir,symlink,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {validateContent} from '../src/lib/cms-schema.ts';
const root=process.cwd();
const content=validateContent(JSON.parse(await readFile(join(root,'src/content/site-data.json'),'utf8')));
const base=(process.env.PAGES_BASE_PATH||'').replace(/\/$/,'');
if(base && !/^\/[A-Za-z0-9_.-]+$/.test(base))throw new Error('PAGES_BASE_PATH deve ser vazio ou /nome-do-repositorio');
const outputName=process.env.PAGES_OUTPUT||'dist-pages';
if(!['dist-pages','dist-static'].includes(outputName))throw new Error('Destino permitido: dist-pages ou dist-static');
const output=resolve(root,outputName);
const stageParent=resolve(root,'work');
await mkdir(stageParent,{recursive:true});
const stage=await mkdtemp(join(stageParent,'pages-build-'));
const forbidden=['app/api','lib/server','app/paginas','app/(portal)/area','app/(portal)/configurar-equipe','app/(portal)/redefinir-senha'];
await cp(join(root,'src'),join(stage,'src'),{recursive:true,filter:path=>{
 const rel=relative(join(root,'src'),path).split(sep).join('/');
 return !forbidden.some(p=>rel===p||rel.startsWith(p+'/'));
}});
for(const path of ['public','package.json','tsconfig.json','next-env.d.ts'])await cp(join(root,path),join(stage,path),{recursive:true});
await symlink(join(root,'node_modules'),join(stage,'node_modules'),process.platform==='win32'?'junction':'dir');
for(const page of content.pages.filter(p=>p.published)){
 const folder=join(stage,'src/app/paginas',page.slug);
 await mkdir(folder,{recursive:true});
 await writeFile(join(folder,'page.tsx'),`import {ContentPage,pageMetadata} from '@/components/ContentPage';\nexport const metadata=pageMetadata(${JSON.stringify(page.slug)});\nexport default function Page(){return <ContentPage slug=${JSON.stringify(page.slug)}/>;}\n`);
}
for(const [route,mode] of [['entrar','login'],['cadastro','register'],['recuperar-acesso','recover']]){
 await writeFile(join(stage,'src/app/(portal)',route,'page.tsx'),`import { AuthPanel } from '@/components/portal/AuthPanel';\nexport default function Page(){return <AuthPanel mode="${mode}" google={false} mail={false} local={false} preview/>;}\n`);
}
// Static builds have no account sessions. The isolated editor uses GitHub permissions.
for (const route of ['admin','cursos-demonstracao']){
 const file=join(stage,'src/app',route,'page.tsx');
 const page=(await readFile(file,'utf8')).replace(/^import .* from "@\/lib\/server\/account";\r?\n/m,'').replace(/^import .* from "next\/navigation";\r?\n/m,'');
 await writeFile(file,page.slice(0,page.indexOf('export default'))+(route==='admin'?'export default function Admin(){return <SiteAdmin />;}':'export default function Demo(){return <Academy demo previewAdmin />;}'));
}
const popupPath=join(stage,'src/components/portal/AuthPopup.tsx');
let popup=await readFile(popupPath,'utf8');
const start=popup.indexOf('const response = await fetch(');
const end=popup.indexOf('setPopup({ ...(await response.json()), mode });',start);
if(start<0||end<0)throw new Error('O componente AuthPopup mudou; revise a adaptação estática.');
popup=popup.slice(0,start)+'setPopup({ google: false, mail: false, local: false, preview: true, mode });'+popup.slice(end+'setPopup({ ...(await response.json()), mode });'.length);
await writeFile(popupPath,popup);
async function sourceFiles(dir){const files=[];for(const item of await readdir(dir,{withFileTypes:true})){const p=join(dir,item.name);if(item.isDirectory())files.push(...await sourceFiles(p));else if(/\.(tsx?|css)$/.test(p))files.push(p);}return files;}
for(const path of await sourceFiles(join(stage,'src'))){
 let source=await readFile(path,'utf8');
 const sourcePath=relative(join(stage,'src'),path).split(sep).join('/');
 if(base&&sourcePath!=='components/Travel.tsx'&&!sourcePath.startsWith('components/academy/')&&!sourcePath.startsWith('components/admin/')&&!sourcePath.startsWith('lib/cms-')&&!sourcePath.startsWith('app/admin/')&&sourcePath!=='components/ContentPage.tsx')source=source.replace(/(["'`])\/(?=[A-Za-z0-9_#?$]|["'`])/g,(_,quote)=>quote+base+'/');

 await writeFile(path,source);
}
await writeFile(join(stage,'next.config.ts'),`export default {output:'export',trailingSlash:true,basePath:${JSON.stringify(base)},poweredByHeader:false,images:{unoptimized:true}};\n`);
const siteOrigin=process.env.PAGES_SITE_URL?new URL(process.env.PAGES_SITE_URL).origin:'';
const portal=(await readFile(join(root,'src/content/portal.json'),'utf8'))
const portalOrigin=JSON.parse(portal).origin
if(portalOrigin && (new URL(portalOrigin).protocol!=='https:'||new URL(portalOrigin).origin!==portalOrigin||portalOrigin===siteOrigin))throw Error('Defina a origem HTTPS do portal privado, sem caminho nem barra final.')
const result=spawnSync(process.execPath,[join(root,'node_modules/next/dist/bin/next'),'build','--webpack'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SITE_URL:siteOrigin,NEXT_PUBLIC_STATIC_EXPORT:'1',NEXT_PUBLIC_PORTAL_URL:portalOrigin,NEXT_PUBLIC_BASE_PATH:base}});
if(result.status!==0)process.exit(result.status||1);
// Only generated export directories directly inside this project may be replaced.
if(relative(root,output)!==outputName || !output.startsWith(root+sep))throw new Error('Destino fora do projeto');
if(existsSync(output))await rm(output,{recursive:true,force:true});
await cp(join(stage,'out'),output,{recursive:true});
await writeFile(join(output,'.nojekyll'),'');
await writeFile(join(output,'deploy-info.json'),JSON.stringify({commit:process.env.GITHUB_SHA||'local',builtAt:new Date().toISOString()}));
await writeFile(join(output,'LEIA-ME.txt'),'Olimpus — site institucional estático. Envie todo o conteúdo desta pasta para a raiz pública da hospedagem. Sem servidor de login, banco ou chat. Use o pacote completo em hospedagem Node.js para essas funções.\n');
console.log(JSON.stringify({output,basePath:base||'/',backend:false}));
