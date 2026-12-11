import {readFile} from 'node:fs/promises';
import {validateContent} from '../src/lib/cms-schema.ts';
validateContent(JSON.parse(await readFile('src/content/site-data.json','utf8')));
console.log('Conteúdo do site validado.');
