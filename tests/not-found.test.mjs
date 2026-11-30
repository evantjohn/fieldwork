import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';

const page=await readFile(new URL('../dist/404.html',import.meta.url),'utf8');
const dist=new URL('../dist/',import.meta.url);

test('404 page uses the shared stylesheets and links Home',()=>{
 for(const sheet of ['/style.css','/tokens.css','/studio.css'])assert(page.includes(`href="${sheet}"`),'missing '+sheet);
 assert.match(page,/<a class="button primary" href="\/">Go to Home<\/a>/);
 assert.match(page,/<title>[^<]*Fieldwork<\/title>/);
 assert.match(page,/<html lang="en">/);
});

test('404 page assets are root-absolute so nested missing paths still load them',async()=>{
 const refs=[...page.matchAll(/(?:href|src|from)\s*=?\s*["']([^"']+)["']/g)].map(m=>m[1]).filter(r=>!r.startsWith('http'));
 assert(refs.length>=6);
 for(const ref of refs){
  assert(ref.startsWith('/'),ref+' is relative');
  if(ref!=='/')await access(new URL('.'+ref,dist));
 }
});
