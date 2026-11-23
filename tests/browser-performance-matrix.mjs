// Sequential engines/attempts so the matrix does not compete with itself for CPU.
import {spawn} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
const paths=JSON.parse(process.env.FIELDWORK_BROWSER_EXECUTABLES || '{}');
const reports=[];
for(const name of (process.env.FIELDWORK_BROWSERS || 'chrome,chromium,firefox,webkit').split(',')){
 const report=`audit/startup-performance-${name}.json`;
 const code=await new Promise(resolve=>{
  const child=spawn(process.execPath,['tests/browser-performance.mjs'],{stdio:'inherit',env:{...process.env,FIELDWORK_BROWSER:name,FIELDWORK_BROWSER_PATH:paths[name] || '',FIELDWORK_PERFORMANCE_REPORT:report}});
  child.on('close',resolve);
 });
 if(code===0)reports.push({...JSON.parse(await readFile(report,'utf8')),status:'measured'});
 else reports.push({browser:name,status:'failed-or-unavailable'});
}
await writeFile('audit/startup-performance.json',JSON.stringify({date:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),method:'Sequential browser engines and attempts; no concurrent verification matrix. WebKit is not actual Safari.',reports},null,2)+'\n');
if(reports.some(r=>r.status!=='measured'))process.exitCode=1;
