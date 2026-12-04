import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';

// Shipped source and the lesson generator describe the product as it is, and don't point to
// private working notes outside the repo.
test('shipped source has no pilot wording or private note paths',async()=>{
 const dist=new URL('../dist/',import.meta.url);
 const files=(await readdir(dist)).filter(f=>/\.(js|html|css|md)$/.test(f)).map(f=>new URL(f,dist));
 files.push(new URL('../build_content.py',import.meta.url));
 for(const file of files){
  const text=await readFile(file,'utf8');
  assert.doesNotMatch(text,/\bpilot\b/i,file.pathname);
  assert.doesNotMatch(text,/polish-screenshots|owner-notes/,file.pathname);
 }
});
