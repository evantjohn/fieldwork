// Optional development-only QA. Install Playwright separately; never shipped.
// Checks the content security policy that is actually in force: the served header, no violations during
// normal use, and which policies govern the page, the sandbox frame and its worker.
//
// Code injected through the browser's debugging protocol (page.evaluate and friends) is exempt from the
// eval rule, so these checks use actions every policy governs: loading scripts and making requests.
// Each violation event names the policy that blocked it (originalPolicy), which shows where each applies.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const engines=await import(process.env.FIELDWORK_PLAYWRIGHT_MODULE || 'playwright');
const browserName=process.env.FIELDWORK_BROWSER || 'chrome';
const engine=browserName==='chrome'?engines.chromium:engines[browserName];
if(!engine) throw new Error('Unknown browser '+browserName);
const browser=await engine.launch({headless:true,...(browserName==='chrome'?{channel:'chrome'}:{}),...(process.env.FIELDWORK_BROWSER_PATH?{executablePath:process.env.FIELDWORK_BROWSER_PATH}:{})});
console.log('Browser:',browserName,'version:',browser.version());
const base=(process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000').replace(/\/$/,'');
const contextOptions=process.env.FIELDWORK_BROWSER_STORAGE_STATE?{storageState:process.env.FIELDWORK_BROWSER_STORAGE_STATE}:{};
const headers=await readFile(new URL('../dist/_headers',import.meta.url),'utf8');
const expected=headers.match(/^\s*Content-Security-Policy:\s*(.+)$/m)?.[1].trim();
assert(expected,'dist/_headers sets a Content-Security-Policy');
let failures=0;
async function check(name,fn){
 const context=await browser.newContext({acceptDownloads:true,...contextOptions,...(fn.viewport?{viewport:fn.viewport}:{})});
 const page=await context.newPage();
 try{await fn(page);console.log('PASS',name);}
 catch(error){failures++;console.log('FAIL',name,String(error?.stack||error).split('\n').slice(0,6).join('\n'));}
 finally{await context.close();}
}
// Records every policy violation in every frame, plus the browser's own console reports.
async function watch(page){
 const seen=[];
 await page.addInitScript(()=>{addEventListener('securitypolicyviolation',e=>{(window.__cspViolations??=[]).push({directive:e.effectiveDirective,blocked:e.blockedURI,policy:e.originalPolicy});});});
 page.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))seen.push(m.text().slice(0,300));});
 page.on('pageerror',e=>{if(/Content Security Policy/i.test(String(e)))seen.push(String(e).slice(0,300));});
 return async()=>{
  for(const frame of page.frames()){try{seen.push(...(await frame.evaluate(()=>window.__cspViolations||[])).map(v=>JSON.stringify(v)));}catch{}}
  return seen;
 };
}
const runIn=(page,trackId,taskId)=>page.evaluate(async([trackId,taskId])=>{
 const {getTrack}=await import('./tracks.js');const {createRunner}=await import('./runner.js');
 const task=getTrack(trackId).tasks.find(t=>t.id===taskId);
 return new Promise((resolve,reject)=>{
  const runner=createRunner(trackId);const timer=setTimeout(()=>{runner.terminate();reject(new Error('timeout '+taskId));},120000);
  runner.onerror=e=>{clearTimeout(timer);reject(new Error(String(e)));};
  runner.onmessage=async({data})=>{if(data.type==='result'||data.type==='error'){clearTimeout(timer);await runner.terminate();resolve(data);}};
  runner.postMessage({...task,id:1,code:task.solution});
 });
},[trackId,taskId]);

try{
 await check('every page and file is served with the policy in dist/_headers',async page=>{
  for(const path of ['/','/index.html','/licenses.html','/privacy.html','/404.html','/app.js','/runner.js','/sandbox-bridge.js','/not-found.js','/runtime/pyodide.js','/runtime/sqlite-3.54.1/sqlite3.wasm']){
   const response=await page.request.get(base+path);
   assert.equal(response.status(),200,path);
   assert.equal(response.headers()['content-security-policy'],expected,path);
  }
  assert(!/'unsafe-eval'|'unsafe-inline'[^;]*;\s*style/.test(expected.match(/script-src[^;]*/)[0]),'script-src has no unsafe keywords');
 });

 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const fn=async page=>{
   const violations=await watch(page);
   // Running code through the app: a Read example and the Playground.
   await page.goto(base+'/#chapter/basics/read/1');
   await page.locator('[data-action="snippet-run"]').first().click({timeout:15000});
   await page.locator('.snippet-output .console-output').first().waitFor({timeout:120000});
   await page.goto(base+'/#lab');await page.locator('#code-editor').fill('print(sum(range(4)))');await page.locator('[data-action="run"]').click();
   await page.locator('#feedback').getByText('6').first().waitFor({timeout:120000});
   // Backup export downloads through a blob URL.
   await page.goto(base+'/#settings');
   const download=page.waitForEvent('download');await page.locator('[data-action="export"]').click();await download;
   // Every main route, last because Get started can switch the language to SQL.
   for(const route of ['home','start','start/python','chapters','learning','tracks','settings','about','lab','start/sql']){
    await page.goto(base+'/#'+route);await page.locator('main h1').first().waitFor({timeout:15000});
   }
   for(const path of ['/licenses.html','/privacy.html','/404.html']){await page.goto(base+path);await page.waitForLoadState('networkidle');}
   assert.equal(await page.locator('.not-found-pip svg.pip').count(),1,'the 404 page draws Pip from its script file');
   const seen=await violations();
   assert.deepEqual(seen,[],'no policy violations during normal use');
   // Control: a deliberate violation must be reported, so the empty list above means something.
   await page.goto(base+'/#home');await page.locator('main h1').first().waitFor();
   await page.evaluate(()=>{const s=document.createElement('script');s.textContent='1';document.head.append(s);});
   await page.waitForTimeout(300);
   assert((await violations()).length>0,'the watcher reports a deliberate violation');
  };
  fn.viewport=viewport;
  await check(`normal use causes no policy violations at ${viewport.width}`,fn);
 }

 await check('Python, pandas and SQL run under the policy',async page=>{
  const violations=await watch(page);
  await page.goto(base+'/');await page.locator('main h1').first().waitFor();
  const ids=await page.evaluate(async()=>{const {getTrack}=await import('./tracks.js');const t=getTrack('python').tasks;
   return {plain:t.find(x=>x.solution&&!/import/.test(x.solution)&&x.type!=='predict'&&x.type!=='order')?.id,pandas:t.find(x=>/import pandas/.test(x.solution||''))?.id};});
  for(const [track,id] of [['python',ids.plain],['python',ids.pandas],['sql','sql-join']]){
   const result=await runIn(page,track,id);
   assert.equal(result.type,'result',id+': '+JSON.stringify(result).slice(0,300));
   assert.equal(result.error,null,id);assert(result.checks.every(c=>c.pass),id+' checks pass');
  }
  assert.deepEqual(await violations(),[]);
 });

 await check('page, sandbox frame and worker each enforce the expected policies',async page=>{
  await page.goto(base+'/');await page.locator('main h1').first().waitFor();
  const blockedIn=async(target)=>target.evaluate(async()=>{
   const seen=[];const scope=typeof window==='undefined'?self:window;
   scope.addEventListener('securitypolicyviolation',e=>seen.push({directive:e.effectiveDirective,policy:e.originalPolicy}));
   const outside='https://example.invalid/fieldwork-csp-probe';
   await fetch(outside).catch(()=>{});
   if(typeof document!=='undefined'){
    // An inline script the page didn't ship.
    const inline=document.createElement('script');inline.textContent='window.__inlineRan=true';document.head.append(inline);
    // A same-site request outside the runtime folder.
    await fetch(new URL('/index.html',document.baseURI)).catch(()=>{});
   }else{
    await fetch(new URL('/index.html',self.FIELDWORK_RUNTIME_URL)).catch(()=>{});
   }
   await new Promise(r=>setTimeout(r,500));
   return {seen,inlineRan:typeof window!=='undefined'&&window.__inlineRan===true};
  });
  const isSandboxPolicy=p=>/^default-src 'none'; script-src 'nonce-[0-9a-f]+' 'wasm-unsafe-eval' http/.test(p);
  // Main page: only the header policy applies.
  const pageResult=await blockedIn(page);
  assert.equal(pageResult.inlineRan,false,'inline script is blocked on the page');
  assert(pageResult.seen.length>=2,'page violations were reported: '+JSON.stringify(pageResult.seen));
  assert(pageResult.seen.every(v=>v.policy===expected),'page violations come from the header policy');
  // Start a run and keep its frame and worker alive while they are inspected.
  // Firefox's EvalError doesn't quote the policy, so there the test listens in the worker for the violation itself.
  const firefox=browserName==='firefox';
  const workerStarted=firefox?page.waitForEvent('worker'):null;
  await page.evaluate(async()=>{const {createRunner}=await import('./runner.js');window.__runner=createRunner('python');
   window.__ran=new Promise(r=>{window.__runner.onmessage=({data})=>{if(data.type==='result'||data.type==='error')r(data);};});
   window.__runner.postMessage({id:1,code:'import js\ntry:\n    js.eval("1")\n    print("eval allowed")\nexcept Exception as error:\n    print(str(error))'});});
  if(firefox)await (await workerStarted).evaluate(()=>{self.__evalViolations=[];self.addEventListener('securitypolicyviolation',e=>self.__evalViolations.push({directive:e.effectiveDirective,blocked:e.blockedURI,policy:e.originalPolicy}));});
  const learner=await page.evaluate(()=>window.__ran);
  assert.match(learner.output,/EvalError/,'learner eval is blocked');
  if(firefox){
   await page.waitForTimeout(500);
   const reported=await page.workers()[0].evaluate(()=>self.__evalViolations);
   assert(reported.some(v=>v.directive==='script-src'&&v.blocked==='eval'&&v.policy===expected),'the page policy reports the blocked eval: '+JSON.stringify(reported));
  }else{
  assert(learner.output.includes("script-src 'self' 'wasm-unsafe-eval'"),'the page policy blocks learner eval: '+learner.output.slice(0,200));
  }
  const frame=page.frames().find(f=>f!==page.mainFrame());
  assert(frame,'the sandbox frame exists');
  const frameResult=await blockedIn(frame);
  assert.equal(frameResult.inlineRan,false,'inline script is blocked in the sandbox frame');
  const framePolicies=new Set(frameResult.seen.map(v=>v.policy));
  assert(framePolicies.has(expected),'the inherited page policy applies in the frame: '+JSON.stringify(frameResult.seen));
  assert([...framePolicies].some(isSandboxPolicy),'the sandbox policy applies in the frame: '+JSON.stringify(frameResult.seen));
  assert(frameResult.seen.some(v=>isSandboxPolicy(v.policy)&&v.directive==='connect-src'),'the sandbox policy blocks same-site requests outside the runtime');
  const workers=page.workers();
  assert.equal(workers.length,1,'one sandbox worker');
  assert.match(workers[0].url(),/^blob:null\//,'the worker has an opaque origin');
  const workerResult=await blockedIn(workers[0]);
  const workerPolicies=new Set(workerResult.seen.map(v=>v.policy));
  assert(workerPolicies.has(expected),'the inherited page policy applies in the worker: '+JSON.stringify(workerResult.seen));
  assert([...workerPolicies].some(isSandboxPolicy),'the sandbox policy applies in the worker: '+JSON.stringify(workerResult.seen));
  assert([...workerPolicies].every(p=>p===expected||isSandboxPolicy(p)),'no other policy');
  for(const p of [...framePolicies,...workerPolicies])assert(!p.includes("'unsafe-eval'"),'no policy allows eval');
  await page.evaluate(()=>window.__runner.terminate());
 });
}finally{await browser.close();}
console.log(failures?`${failures} CSP check(s) failed`:'All CSP checks passed');
process.exitCode=failures?1:0;
