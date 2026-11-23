import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const files=readdirSync(join(root,'dist')).filter(f=>f.endsWith('.js'));
for(const file of files){
 const r=spawnSync(process.execPath,['--check',join(root,'dist',file)],{stdio:'inherit'});
 if(r.status!==0)process.exit(r.status||1);
}
console.log(`${files.length} first-party JavaScript modules parse.`);
