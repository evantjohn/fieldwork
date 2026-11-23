// Separately installed engines; no dependencies are shipped with the app.
import {spawn} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
const candidate=JSON.parse(await readFile('audit/release-candidate.json','utf8')).candidate_sha256;
const paths=JSON.parse(process.env.FIELDWORK_BROWSER_EXECUTABLES || '{}');
const reports=[];
for(const name of (process.env.FIELDWORK_BROWSERS || 'chrome,chromium,firefox,webkit').split(',')){
 const file=`audit/ux-browser-${name}.json`;
 const code=await new Promise(resolve=>{
  const child=spawn(process.execPath,['tests/browser-ux.mjs'],{stdio:'inherit',env:{...process.env,FIELDWORK_BROWSER:name,FIELDWORK_BROWSER_PATH:paths[name] || '',FIELDWORK_UX_REPORT:file}});
  child.on('close',resolve);
 });
 try{
  const report=JSON.parse(await readFile(file,'utf8'));
  reports.push({...report,status:code===0&&report.candidate_sha256===candidate?'passed':'failed'});
 }catch{reports.push({browser:name,status:'unavailable'});}
}
await writeFile('audit/ux-browser-matrix.json',JSON.stringify({date:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),candidate_sha256:candidate,scope:'Automated layout/UX regression; no participants or physical devices. WebKit is not actual Safari.',reports},null,2)+'\n');
if(reports.some(r=>r.status!=='passed'))process.exitCode=1;
