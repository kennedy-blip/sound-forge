import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const ignored = new Set(['node_modules','.git','dist','build','.svelte-kit']);
const bad=[];
async function walk(dir) {
  for (const item of await readdir(dir,{withFileTypes:true})) {
    if (ignored.has(item.name)) continue;
    const full=path.join(dir,item.name);
    if(item.isDirectory()) await walk(full);
    else {
      if(/\.(ts|tsx)$/i.test(item.name)||item.name==='tsconfig.json') bad.push(full);
      if(/\.(svelte|html)$/i.test(item.name) && /lang\s*=\s*["']ts["']/.test(await readFile(full,'utf8'))) bad.push(full+' (lang=ts)');
    }
  }
}
await walk('.');
if(bad.length){console.error(bad.join('\n'));process.exit(1);}
console.log('0.0% TypeScript — audit passed');