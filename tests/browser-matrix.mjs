import {spawn} from 'node:child_process';
import {writeFile,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const candidate=JSON.parse(await readFile('audit/release-candidate.json','utf8')).candidate_sha256;
execFileSync('python3',['scripts/release_candidate.py']);
const paths=JSON.parse(process.env.FIELDWORK_BROWSER_EXECUTABLES || '{}');
const names=(process.env.FIELDWORK_BROWSERS || 'chrome,chromium,firefox,webkit').split(',');
const results=[];
for(const name of names)results.push(await new Promise(resolve=>{
 const child=spawn(process.execPath,['tests/browser-isolation.mjs'],{env:{...process.env,FIELDWORK_BROWSER:name,FIELDWORK_BROWSER_PATH:paths[name] || ''}});
 let output='';let errors='';
 child.stdout.on('data',chunk=>{output+=chunk;process.stdout.write(`[${name}] ${chunk}`);});
 child.stderr.on('data',chunk=>{output+=chunk;errors+=chunk;});
 child.on('close',code=>{
  const result={browser:name,version:output.match(/version: ([^\r\n]+)/)?.[1] || null,status:code===0?'passed':output.includes('Browser:')?'failed':'unavailable',checks:output.split('\n').filter(l=>l.startsWith('PASS '))};
  if(code)result.failure=errors.replaceAll(process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000','<tested-origin>').split('\n').find(l=>/Error:|TimeoutError|AssertionError|doesn't exist|Timeout .*exceeded/.test(l))?.trim() || 'Browser process failed';
  console.log(name,result.status,result.failure || '');if(code)console.log(errors.slice(-2400));resolve(result);
 });
}));
execFileSync('python3',['scripts/release_candidate.py']);
await writeFile(process.env.FIELDWORK_MATRIX_REPORT || 'audit/browser-matrix.json',JSON.stringify({date:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),candidate_sha256:candidate,environment:(process.env.FIELDWORK_BROWSER_STORAGE_STATE?'Authenticated hosted QA preview; URLs/auth state excluded. ':'Local header-aware static preview. ')+'Sequential engines and fresh Playwright profiles. WebKit is not actual Safari. Core-run QA loading allowance is 120 seconds.',results},null,2)+'\n');
if(results.some(r=>r.status!=='passed'))process.exitCode=1;
