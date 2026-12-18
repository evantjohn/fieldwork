// Release QA only: fresh, invented state; no normal browser profile or user data.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const engines=await import(process.env.FIELDWORK_PLAYWRIGHT_MODULE || 'playwright');
const browserName=process.env.FIELDWORK_BROWSER||'chrome';
const engine=browserName==='chrome'?engines.chromium:engines[browserName];
const browser=await engine.launch({headless:true,...(browserName==='chrome'?{channel:'chrome'}:{}),...(process.env.FIELDWORK_BROWSER_PATH?{executablePath:process.env.FIELDWORK_BROWSER_PATH}:{})});
const base=process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000';
const slowBase=process.env.FIELDWORK_SLOW_QA_URL || 'http://127.0.0.1:8001';
// Firefox can't load the runtime from a local server, so it runs the throttled check against the
// live site or a branch preview through scripts/qa_slow_proxy.py: same origin and policy, slower bytes.
const slowProxy=process.env.FIELDWORK_SLOW_PROXY;
const candidate=JSON.parse(await readFile('audit/release-candidate.json','utf8')).candidate_sha256;
execFileSync('python3',['scripts/release_candidate.py']);
const results=[];
async function check(name,work,options={}){
 const context=await browser.newContext(options);const page=await context.newPage();
 try{await work(page,context);results.push({name,status:'passed'});console.log('PASS',name);}
 catch(error){const message=String(error.message).replaceAll(process.cwd(),'<workspace>').replaceAll(base,'<tested-origin>');results.push({name,status:'failed',message});console.log('FAIL',name,message.slice(0,700));}
 finally{await context.close();}
}
async function tabTo(page,selector){
 for(let i=0;i<100;i++){
  if(await page.evaluate(s=>document.activeElement?.matches(s),selector))return;
  await page.keyboard.press('Tab');
 }
 throw new Error('Keyboard could not reach '+selector);
}
async function settle(page,text){await page.waitForFunction(t=>document.querySelector('#feedback')?.textContent.includes(t),text,{timeout:120000});}
async function inputCode(page,code){await tabTo(page,'#code-editor');await page.keyboard.press('Meta+A');await page.keyboard.insertText(code);}
try{
 await check('keyboard editor escape, reverse navigation and indentation',async page=>{
  await page.goto(base+'/#lab');await tabTo(page,'#code-editor');
  await page.keyboard.press('Meta+A');await page.keyboard.insertText('print(42)');
  await page.keyboard.press('Tab');assert.equal(await page.locator('#code-editor').inputValue(),'print(42)    ');
  await page.keyboard.press('Escape');await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'run');
  await page.keyboard.press('Shift+Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'code-editor');
  assert((await page.locator('#code-editor').getAttribute('aria-describedby')).includes('editor-shortcuts'));
 });
 await check('Escape then Tab explicitly focuses Run or Stop, independent of native button tab preferences',async(page,context)=>{
  await page.goto(base+'/#lab');await page.locator('#code-editor').focus();
  await page.evaluate(()=>{window.qaEscapedTab=false;document.addEventListener('keydown',e=>{if(e.key==='Tab'&&e.target.id==='code-editor')window.qaEscapedTab=e.defaultPrevented;});});
  await page.keyboard.press('Escape');await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'run');assert(await page.evaluate(()=>window.qaEscapedTab),'app must explicitly focus rather than rely on native Tab policy');
  await context.route('**/runtime/pyodide.asm.wasm',async route=>{await new Promise(resolve=>setTimeout(resolve,1500));await route.continue().catch(()=>{});});
  await page.locator('#code-editor').fill('print(42)');await page.locator('[data-action="run"]').click();await page.locator('#code-editor').focus();await page.keyboard.press('Escape');await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'stop');await page.keyboard.press('Enter');await settle(page,'Stopped safely');
 });
 await check('keyboard-only first-time Python and SQL starting checks',async page=>{
  // SQL is hidden from learners for the first release; QA shows it with a separate flag.
  await page.addInitScript(()=>{try{localStorage.setItem('fieldwork-preview-tracks','sql');}catch{}});
  await page.goto(base+'/#today');assert.equal(await page.locator('[data-action="select-track"]').count(),0);
  for(const language of ['python','sql']){
   if(language==='sql'){
    await page.goto(base+'/#tracks');await tabTo(page,'[data-action="select-track"][data-id="sql"]');await page.keyboard.press('Enter');
   }
   await tabTo(page,'.main-cta[data-action="diagnostic"]');await page.keyboard.press('Enter');
   const tasks=await page.evaluate(async language=>{const {getTrack}=await import('./tracks.js');const t=getTrack(language);return t.diagnostic.map(id=>t.tasks.find(q=>q.id===id));},language);
   for(const task of tasks){
    await page.locator('#pip-coach').waitFor();
    assert.equal(await page.locator('#pip-coach').getAttribute('role'),'status');
    assert.equal(await page.locator('#pip-coach').getAttribute('aria-live'),'polite');
    if(task.type==='predict'){
     await tabTo(page,`[data-action="choice"][data-value="${task.answer}"]`);await page.keyboard.press('Space');
     await tabTo(page,'[data-action="check-choice"]');await page.keyboard.press('Enter');
    }else{
     await inputCode(page,task.solution);await page.keyboard.press('Escape');await page.keyboard.press('Tab');
     assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'run');await page.keyboard.press('Enter');
    }
    await page.locator('#result-stage').waitFor({state:'visible',timeout:120000});
    assert.equal(await page.evaluate(()=>document.activeElement?.id),'result-title');
    await tabTo(page,'[data-action="complete"]');await page.keyboard.press('Enter');
   }
   await page.waitForFunction(()=>location.hash==='#session-complete');
   const saved=await page.evaluate(language=>JSON.parse(localStorage.getItem('fieldwork-'+language+'-v2')).state,language);
   assert(saved.diagnostic.finished);assert.equal(saved.diagnostic.results.length,tasks.length);
  }
 });
 await check('interrupted Python runtime download retains draft and retry works',async(page,context)=>{
  await context.route('**/runtime/pyodide.asm.wasm',route=>route.abort('connectionreset'));
  await page.goto(base+'/#lab');await page.locator('#code-editor').fill('print("download recovered")');await page.locator('[data-action="run"]').click();
  await settle(page,'Runtime unavailable');assert.equal(await page.locator('#code-editor').inputValue(),'print("download recovered")');
  await context.unroute('**/runtime/pyodide.asm.wasm');await page.locator('[data-action="run"]').click();await settle(page,'download recovered');
 });
 await check('interpreter crash retains draft and clean retry works',async(page,context)=>{
  await context.route('**/python-worker.js',route=>route.fulfill({contentType:'text/javascript',body:'throw new Error("Injected interpreter failure for QA");'}));
  await page.goto(base+'/#lab');await page.locator('#code-editor').fill('print("interpreter recovered")');await page.locator('[data-action="run"]').click();await settle(page,'Runtime unavailable');
  assert.equal(await page.locator('#code-editor').inputValue(),'print("interpreter recovered")');
  await context.unroute('**/python-worker.js');await page.locator('[data-action="run"]').click();await settle(page,'interpreter recovered');
 });
 await check('refresh during execution preserves draft and discards worker state',async page=>{
  await page.goto(base+'/#lab');await page.locator('#code-editor').fill('while True: pass');await page.locator('[data-action="run"]').click();await settle(page,'Running your code');
  await page.reload();assert.equal(await page.locator('#code-editor').inputValue(),'while True: pass');
  await page.locator('#code-editor').fill('print("refresh recovered")');await page.locator('[data-action="run"]').click();await settle(page,'refresh recovered');
 });
 await check('refresh during interrupted loading retains draft and recovers',async(page,context)=>{
  let requested;const loading=new Promise(resolve=>requested=resolve);
  await context.route('**/runtime/pyodide.asm.wasm',async route=>{requested();await new Promise(resolve=>setTimeout(resolve,1500));await route.abort('connectionreset').catch(()=>{});});
  await page.goto(base+'/#lab');await page.locator('#code-editor').fill('print("loading refresh recovered")');await page.locator('[data-action="run"]').click();await loading;
  await page.reload();assert.equal(await page.locator('#code-editor').inputValue(),'print("loading refresh recovered")');
  await context.unroute('**/runtime/pyodide.asm.wasm');await page.locator('[data-action="run"]').click();await settle(page,'loading refresh recovered');
 });
 await check('real throttled HTTP assets: SQL load, output and cancellation',async page=>{
  await page.addInitScript(()=>{try{localStorage.setItem('fieldwork-preview-tracks','sql');}catch{}});
  await page.goto(slowBase+'/#tracks',{timeout:90000});await page.locator('[data-action="select-track"][data-id="sql"]').click();await page.goto(slowBase+'/#lab');
  await page.locator('#code-editor').fill('SELECT COUNT(*) AS book_count FROM books;');await page.locator('[data-action="run"]').click();await settle(page,'book_count');
  const feedback=await page.locator('#feedback').textContent();assert(feedback.includes('6'));
  await page.locator('[data-action="run"]').click();await page.locator('[data-action="stop"]').click();await settle(page,'Stopped safely');
 },slowProxy?{proxy:{server:slowProxy}}:{});
 await check('first-party requests only for ordinary anonymous use',async(page,context)=>{
  const external=[];context.on('request',r=>{if(!r.url().startsWith(base) && /^https?:/.test(r.url()))external.push(new URL(r.url()).origin);});
  await page.goto(base+'/#today');await page.goto(base+'/#lab');await page.locator('#code-editor').fill('print(42)');await page.locator('[data-action="run"]').click();await settle(page,'42');
  assert.deepEqual(external,[]);
  assert.equal(await page.locator('input[type="password"]').count(),0);
 });
}finally{
 await browser.close();
 execFileSync('python3',['scripts/release_candidate.py']);
 await writeFile(process.env.FIELDWORK_RELEASE_REPORT||'audit/release-local-qa.json',JSON.stringify({date:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),candidate_sha256:candidate,browser:browserName,version:browser.version(),scope:'Local preliminary QA; keyboard navigation uses keyboard events and scripted text entry. Live-region DOM checks are not actual screen-reader verification. '+(slowProxy?'Throttled check runs through the loopback slow proxy at 128 KiB/s per connection with 250 ms latency;':'Slow server uses 128 KiB/s per response and 250 ms/request;')+' no real device or production host is claimed.',results},null,2)+'\n');
}
if(results.some(r=>r.status!=='passed'))process.exitCode=1;
