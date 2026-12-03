// Optional development-only QA. Install Playwright separately; never shipped.
import assert from 'node:assert/strict';
const engines=await import(process.env.FIELDWORK_PLAYWRIGHT_MODULE || 'playwright');
const browserName=process.env.FIELDWORK_BROWSER || 'chrome';
const engine=browserName==='chrome'?engines.chromium:engines[browserName];
if(!engine) throw new Error('Unknown browser '+browserName);
const browser=await engine.launch({headless:true,...(browserName==='chrome'?{channel:'chrome'}:{}),...(process.env.FIELDWORK_BROWSER_PATH?{executablePath:process.env.FIELDWORK_BROWSER_PATH}:{})});
console.log('Browser:',browserName,'version:',browser.version());
// Optional private QA auth stays in operator-owned files, never in the worker.
const contextOptions=process.env.FIELDWORK_BROWSER_STORAGE_STATE?{storageState:process.env.FIELDWORK_BROWSER_STORAGE_STATE}:{};
const page=await browser.newPage(contextOptions);
// This suite tests the sandbox for both runners; SQL is hidden from learners, so QA shows it with a separate flag.
await page.addInitScript(()=>{try{localStorage.setItem('fieldwork-preview-tracks','sql');}catch{}});
const pageErrors=[];
const waitForWorkersToStop=async(target=page)=>{
 const until=Date.now()+2500;
 while(target.workers().length && Date.now()<until)await new Promise(resolve=>setTimeout(resolve,25));
 assert.equal(target.workers().length,0,'workers must close promptly after cancellation');
};
page.on('console',m=>{if(m.type()==='error') console.log('Browser:',m.text().slice(0,400));});
page.on('pageerror',e=>{pageErrors.push(String(e));console.log('Page error:',String(e));});
try {
 await page.goto(process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000');
 const runtimeResponse=await page.request.get(new URL('/runtime/pyodide.js',page.url()).href);
 assert.equal(runtimeResponse.headers()['access-control-allow-origin'],'*');
 assert.equal(runtimeResponse.headers()['cross-origin-resource-policy'],'cross-origin');
 const appResponse=await page.request.get(new URL('/app.js',page.url()).href);
 assert.equal(appResponse.headers()['access-control-allow-origin'],undefined);
 assert.equal(appResponse.headers()['x-content-type-options'],'nosniff');
 console.log('PASS served runtime CORS and application headers');
 await page.evaluate(()=>localStorage.setItem('isolation-canary','private-progress'));
 const run=async(code,extra={})=>page.evaluate(async({code,extra})=>{
  const {IsolatedPythonRunner}=await import('./runner.js');
  return new Promise((resolve,reject)=>{
   const runner=new IsolatedPythonRunner();
   const timer=setTimeout(()=>{runner.terminate();reject(new Error('QA timeout'));},120000);
   runner.onerror=e=>{clearTimeout(timer);runner.terminate();reject(new Error(String(e)));};
   runner.onmessage=async({data})=>{
    if(data.type==='error'||data.type==='result'){
     clearTimeout(timer);await runner.terminate();resolve(data);
    }
   };
   runner.postMessage({id:1,code,...extra});
  });
 },{code,extra});
 let result=await run('print(6 * 7)',{checks:[{label:'arithmetic',expr:'6 * 7 == 42'}],trace:true});
 assert.equal(result.type,'result',JSON.stringify(result));
 assert.equal(result.error,null);assert.equal(result.output,'42\n');assert.equal(result.checks[0].pass,true);assert(result.trace.length>0);
 console.log('PASS Python, behavioural checks and trace');
 result=await run('import pandas as pd\nprint(pd.DataFrame({"n":[2,3]}).n.sum())',{packages:['pandas']});
 assert.equal(result.error,null);assert.equal(result.output,'5\n');
 console.log('PASS pandas');
 result=await run(`import js
print('origin', js.origin)
try:
    js.indexedDB.open('fieldwork-progress')
    print('STORAGE ACCESSIBLE')
except Exception:
    print('storage blocked')
for url in ['https://example.com/fieldwork-probe', '${new URL('/privacy.html',process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000').href}']:
    try:
        request = js.XMLHttpRequest.new()
        request.open("GET", url, False)
        request.send()
        print('NETWORK ACCESSIBLE')
    except Exception:
        print('network blocked')
try:
    js.importScripts('${new URL('/app.js',process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000').href}')
    print('SCRIPT ACCESSIBLE')
except Exception:
    print('script blocked')
`);
 assert.equal(result.error,null);assert(result.output.includes('origin null'));assert(result.output.includes('storage blocked'));assert.equal((result.output.match(/network blocked/g)||[]).length,2);assert(result.output.includes('script blocked'));
 assert.equal(await page.evaluate(()=>localStorage.getItem('isolation-canary')),'private-progress');
 console.log('PASS opaque origin, storage denial, network and script restrictions');
 result=await run('print("<b>bold</b>")\nname = "printed"',{checks:[{label:'printed is the output, as text',expr:'printed == "<b>bold</b>\\n" and type(printed) is str'},{label:'learner names stay as written',expr:'name == "printed"'}]});
 assert.equal(result.error,null);assert(result.checks.every(c=>c.pass),JSON.stringify(result.checks));
 console.log('PASS checks read printed output as text');
 {
  const app=new URL('/',page.url()).href;await page.goto(app+'#chapter/basics/check');
  await page.locator('[data-action="exercise"][data-id="b-check-ready"]').click();await page.locator('#code-editor').waitFor();
  const records=()=>page.evaluate(()=>{const raw=localStorage.getItem('fieldwork-python-v2');return JSON.stringify(raw?JSON.parse(raw).state.records:[]);});
  const before=await records(),savedRaw=await page.evaluate(()=>localStorage.getItem('fieldwork-python-v2'));
  await page.fill('#code-editor',"print('<img src=x onerror=\"top.__fwLeak=1;localStorage.setItem(\\'fw-leak\\',\\'1\\')\">')\nprint('<script>top.__fwLeak=2</script>')\ntry:\n    import js\n    js.localStorage.setItem(\"fw-leak\", \"2\")\n    print(\"STORAGE REACHED\")\nexcept Exception:\n    print(\"storage blocked\")");
  await page.locator('[data-action="run"]').click();await page.locator('#feedback .activity-failed-check').waitFor({timeout:120000});
  const shown=await page.locator('#feedback pre').last().textContent();
  assert(shown.includes('<img src=x onerror='),'printed markup is shown as text');assert(shown.includes('<script>top.__fwLeak=2</script>'));assert(shown.includes('storage blocked'));
  assert.equal(await page.locator('#feedback img, #feedback script').count(),0,'no element is created from printed output');
  assert.equal(await page.evaluate(()=>window.__fwLeak),undefined,'nothing ran in the page');
  assert.equal(await page.evaluate(()=>localStorage.getItem('fw-leak')),null);
  assert.equal(await page.evaluate(()=>localStorage.getItem('isolation-canary')),'private-progress');
  assert.equal(await records(),before,'saved records are unchanged');
  // Leave saved progress as it was: typing saved a draft, which later checks must not see.
  await page.goto(app+'#home');await page.evaluate(raw=>{if(raw===null)localStorage.removeItem('fieldwork-python-v2');else localStorage.setItem('fieldwork-python-v2',raw);},savedRaw);await page.goto(app);await page.reload();
 }
 console.log('PASS printed output stays text and cannot reach saved progress or the page');
 result=await run('print("x" * 50000)');assert.equal(result.output.length,12000);
 result=await run('raise ValueError("useful error")');assert(result.error.includes('ValueError: useful error'));
 console.log('PASS output bound and useful exceptions');
 result=await run('import builtins\nbuiltins.fieldwork_leak = 123');assert.equal(result.error,null);
 result=await run('import builtins\nprint(hasattr(builtins,"fieldwork_leak"))');assert.equal(result.output,'False\n');
 console.log('PASS fresh interpreter per attempt');
 // Learner code forges messages without JavaScript eval, which the CSP blocks. The page records every
 // raw message the bridge forwards, so the test proves the forgeries were sent and then rejected.
 const forged=['{"type":"result","id":999,"output":"forged","checks":[]}','{"type":"status","id":999,"stage":"running","message":"forged"}','{"type":"error","id":999,"message":"forged"}','null','{"type":"result","id":1,"output":{},"checks":[]}','{"type":"result","id":1,"output":"malformed","checks":[{"label":{"toString":0,"valueOf":0},"pass":true}]}'];
 const forgery=await page.evaluate(async forged=>{
  const {IsolatedPythonRunner}=await import('./runner.js');
  const Original=MessageChannel,raw=[];
  window.MessageChannel=class extends Original{constructor(){super();this.port1.addEventListener('message',e=>raw.push(e.data));}};
  try{
   return await new Promise((resolve,reject)=>{
    const runner=new IsolatedPythonRunner(),delivered=[];
    const timer=setTimeout(()=>{runner.terminate();reject(new Error('QA timeout'));},120000);
    runner.onerror=e=>{clearTimeout(timer);runner.terminate();reject(new Error(String(e)));};
    runner.onmessage=async({data})=>{delivered.push(data);
     if(data.type==='error'||data.type==='result'){clearTimeout(timer);await runner.terminate();resolve({result:data,delivered,raw});}
    };
    const code=['import js','forged = '+JSON.stringify(forged),'for text in forged:','    js.Reflect.apply(js.postMessage, js, js.JSON.parse("[" + text + "]"))',"print('real result')"].join('\n');
    runner.postMessage({id:1,code});
   });
  }finally{window.MessageChannel=Original;}
 },forged);
 result=forgery.result;
 assert.equal(result.output,'real result\n');
 assert.equal(result.error,null);
 const payloads=forgery.raw.filter(m=>m?.type==='worker-message').map(m=>JSON.stringify(m.payload));
 for(const text of forged)assert(payloads.includes(JSON.stringify(JSON.parse(text))),'forged message reached the page: '+text);
 assert(payloads.indexOf(JSON.stringify(JSON.parse(forged.at(-1))))<payloads.findIndex(p=>p.includes('real result')),'forgeries were sent before the real result');
 assert(forgery.delivered.every(m=>m.id===1&&m.output!=='forged'&&m.output!=='malformed'&&m.message!=='forged'),'no forged message reached the app: '+JSON.stringify(forgery.delivered));
 result=await run('import js\ntry:\n    js.eval("1")\n    print("eval allowed")\nexcept Exception as error:\n    print("eval blocked", type(error).__name__)');
 assert.equal(result.output,'eval blocked JsException\n','JavaScript eval is blocked for learner code: '+result.output);
 console.log('PASS malformed worker messages and wrong run identities ignored');
 const closedMessages=await page.evaluate(async()=>{
  const {IsolatedPythonRunner}=await import('./runner.js');
  const runner=new IsolatedPythonRunner();let count=0;
  runner.onmessage=()=>count++;
  runner.postMessage({id:500,code:'print("cancelled")'});
  runner.terminate();
  window.postMessage({type:'result',id:500,output:'unsolicited',checks:[]},'*');
  await new Promise(resolve=>setTimeout(resolve,300));
  return count;
 });
 assert.equal(closedMessages,0);
 console.log('PASS cancelled startup and unsolicited window messages ignored');
 // Queue a terminal result behind a status, then cancel as the status arrives.
 await page.route('**/python-worker.js',route=>route.fulfill({contentType:'text/javascript',body:`self.onmessage=({data})=>{self.postMessage({type:'status',id:data.id,stage:'running',message:'Running your code…'});self.postMessage({type:'result',id:data.id,output:'stale',error:null,checks:[]});};`}));
 const delivered=await page.evaluate(async()=>{
  const {IsolatedPythonRunner}=await import('./runner.js');const runner=new IsolatedPythonRunner();let results=0;
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(reject,5000);
   runner.onmessage=async({data})=>{if(data.type==='status'){await runner.terminate();clearTimeout(timer);resolve();}else if(data.type==='result')results++;};
   runner.postMessage({id:501,code:'pass'});
  });
  await new Promise(resolve=>setTimeout(resolve,150));return results;
 });
 await page.unroute('**/python-worker.js');assert.equal(delivered,0);
 console.log('PASS queued stale result from a cancelled active run ignored');
 // Exercise actual UI timers, cancellation and recovery.
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#lab');
 await page.locator('#code-editor').fill('while True: pass');
 await page.locator('[data-action="run"]').click();
 await page.waitForFunction(()=>document.querySelector('#feedback')?.textContent.includes('Running your code'),{},{timeout:120000});
 await page.getByText('Stopped safely',{exact:true}).waitFor({timeout:12000});
 await page.waitForFunction(()=>!document.querySelector('iframe'));
 console.log('PASS eight-second UI timeout');
 await page.locator('#code-editor').fill('while True: pass');
 await page.locator('[data-action="run"]').click();
 await page.waitForFunction(()=>document.querySelector('#feedback')?.textContent.includes('Running your code'));
 const executionFrame=page.frames().find(f=>f.parentFrame());
 assert.equal(await executionFrame.evaluate(()=>{try{return parent.localStorage.getItem('isolation-canary');}catch{return 'blocked';}}),'blocked');
 assert.equal(await executionFrame.evaluate(()=>{try{return parent.document.title;}catch{return 'blocked';}}),'blocked');
 const policy=await executionFrame.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
 assert(policy.includes("default-src 'none'"));assert(policy.includes('connect-src '+new URL('/runtime/',page.url()).href+';'));
 // A queued message from an old port must not reach a closed runner.
 await page.evaluate(()=>window.postMessage({type:'result',id:1,output:'unsolicited',checks:[{pass:true}]},'*'));
 assert.equal(await executionFrame.evaluate(()=>{try{localStorage.setItem('escape','yes');return 'accessible';}catch{return 'blocked';}}),'blocked');
 await page.locator('[data-action="stop"]').click();
 await page.waitForFunction(()=>!document.querySelector('iframe'));
 await waitForWorkersToStop();
 await page.waitForFunction(()=>!document.querySelector('iframe'));
 await page.locator('#code-editor').fill('print("recovered")');
 await page.locator('[data-action="run"]').click();
 await page.waitForFunction(()=>document.querySelector('#feedback')?.textContent.includes('recovered'));
 console.log('PASS Stop and successful rerun');
 // Switching between coding surfaces must also cancel the previous attempt.
 await page.locator('#code-editor').fill('while True: pass');
 await page.locator('[data-action="run"]').click();
 await page.waitForFunction(()=>document.querySelector('#feedback')?.textContent.includes('Running your code'));
 await page.evaluate(()=>{location.hash='practice';});
 await page.waitForFunction(()=>!document.querySelector('iframe'));
 await waitForWorkersToStop();
 console.log('PASS navigation cancels execution');
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#today');
 const diagnostic=await page.evaluate(async()=>{
  const {TASKS,DIAGNOSTIC}=await import('./content.js');
  return DIAGNOSTIC.map(id=>TASKS.find(t=>t.id===id));
 });
 await page.locator('.main-cta[data-action="diagnostic"]').click();
 for(const task of diagnostic){
  if(task.type==='predict'){
   await page.locator(`[data-action="choice"][data-value="${task.answer}"]`).click();
   await page.locator('[data-action="check-choice"]').click();
  }else{
   await page.locator('#code-editor').fill(task.solution);
   await page.locator('[data-action="run"]').click();
  }
  await page.locator('#result-stage').waitFor({state:'visible',timeout:120000}).catch(async()=>{throw new Error('Diagnostic '+task.id+': '+await page.locator('#pip-coach').textContent()+' '+await page.locator('#feedback').textContent());});
  await page.locator('[data-action="complete"]').click();
 }
 await page.waitForFunction(()=>location.hash==='#session-complete');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-python-v2')).state.diagnostic.finished),true);
 console.log('PASS complete eight-question starting assessment');
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#settings');
 const downloadEvent=page.waitForEvent('download');
 await page.locator('[data-action="export"]').click();
 const exported=await downloadEvent;
 const stream=await exported.createReadStream();
 const chunks=[];for await(const chunk of stream) chunks.push(chunk);
 const backup=Buffer.concat(chunks);
 assert.equal(JSON.parse(backup).state.records.length,8);
 await page.evaluate(()=>localStorage.removeItem('fieldwork-python-v2'));
 await page.reload();
 page.once('dialog',dialog=>dialog.accept());
 await page.locator('#import-file').setInputFiles({name:'invented-qa-backup.json',mimeType:'application/json',buffer:backup});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('fieldwork-python-v2')||'{}').state?.records?.length===8);
 console.log('PASS backup export and recovery');
 // Skipping during a session changes questions without changing the URL.
 await page.locator('[data-action="diagnostic"]').click();
 await page.locator('[data-action="skip"]').click();
 await page.locator('[data-action="skip"]').click();
 await page.locator('#code-editor').fill('while True: pass');
 await page.locator('[data-action="run"]').click();
 await page.waitForFunction(()=>document.querySelector('#pip-coach')?.textContent.includes('Your code is running'));
 await page.locator('[data-action="skip"]').click();
 await page.waitForFunction(()=>!document.querySelector('iframe'));
 await waitForWorkersToStop();
 assert.equal(await page.locator('[data-action="run"]').isEnabled(),true);
 await page.locator('#code-editor').fill(diagnostic[3].solution);
 await page.locator('[data-action="run"]').click();
 await page.locator('#result-stage').waitFor({state:'visible',timeout:60000});
 console.log('PASS in-session skip cancels and the next question runs');
 const sqlTasks=await page.evaluate(async()=>{const {getTrack}=await import('./tracks.js');return getTrack('sql').tasks;});
 for(const task of sqlTasks){
  const result=await page.evaluate(async task=>{
   const {createRunner}=await import('./runner.js');
   return new Promise((resolve,reject)=>{
    const runner=createRunner('sql');const timer=setTimeout(()=>{runner.terminate();reject(new Error('SQL QA timeout'));},30000);
    runner.onerror=reject;
    runner.onmessage=async({data})=>{if(data.type==='result'||data.type==='error'){clearTimeout(timer);await runner.terminate();resolve(data);}};
    runner.postMessage({...task,id:1,code:task.solution});
   });
  },task);
  assert.equal(result.type,'result',JSON.stringify(result));assert.equal(result.error,null,task.id+': '+result.error);assert(result.checks.every(c=>c.pass),task.id);
 }
 console.log('PASS all nine SQL solutions through isolated browser runner');
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#tracks');
 await page.locator('[data-action="select-track"][data-id="sql"]').click();
 await page.locator('.main-cta[data-action="diagnostic"]').click();
 for(const id of ['sql-select','sql-where','sql-null','sql-join']){
  const task=sqlTasks.find(t=>t.id===id);
  await page.locator('#code-editor').fill(task.solution);
  await page.locator('[data-action="run"]').click();
  await page.locator('#result-stage').waitFor({state:'visible',timeout:30000});
  await page.locator('[data-action="complete"]').click();
 }
 await page.waitForFunction(()=>location.hash==='#session-complete');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-sql-v2')).state.diagnostic.finished),true);
 console.log('PASS SQL four-query starting check');
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#settings');
 const beforeImport=await page.evaluate(()=>localStorage.getItem('fieldwork-sql-v2'));
 await page.locator('#import-file').setInputFiles({name:'python-backup.json',mimeType:'application/json',buffer:backup});
 await page.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('belongs to python'));
 assert.equal(await page.evaluate(()=>localStorage.getItem('fieldwork-sql-v2')),beforeImport);
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#lab');
 await page.locator('#code-editor').fill('SELECT title FROM books; -- SQL draft');
 await page.locator('[data-action="run"]').click();
 await page.waitForFunction(()=>document.querySelector('#feedback')?.textContent.includes('Small Worlds'));
 assert.equal(await page.locator('[data-action="trace"]').count(),0);
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#project');
 await page.locator('[data-mission="p1"]').check();
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#tracks');
 await page.locator('[data-action="select-track"][data-id="python"]').click();
 const separate=await page.evaluate(()=>({python:JSON.parse(localStorage.getItem('fieldwork-python-v2')).state,sql:JSON.parse(localStorage.getItem('fieldwork-sql-v2')).state}));
 assert.equal(separate.sql.drafts.sandbox,'SELECT title FROM books; -- SQL draft');
 assert.notEqual(separate.python.drafts.sandbox,separate.sql.drafts.sandbox);
 assert.equal(separate.sql.project.p1,true);assert.notEqual(separate.python.project.p1,true);
 assert.equal(separate.python.diagnostic.results.length,3);assert.equal(separate.sql.diagnostic.results.length,4);
 console.log('PASS UI track separation, SQL milestone and wrong-track import rejection');
 // Migrate actual browser state, retaining the exact original legacy bytes.
 const legacyBytes=await page.evaluate(()=>{
  const raw=JSON.stringify(JSON.parse(localStorage.getItem('fieldwork-python-v2')).state);
  localStorage.setItem('python-fieldwork-v1',raw);localStorage.removeItem('fieldwork-python-v2');return raw;
 });
 await page.reload();
 await page.waitForFunction(()=>localStorage.getItem('fieldwork-python-v2')!==null);
 assert.equal(await page.evaluate(()=>localStorage.getItem('python-fieldwork-v1')),legacyBytes);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-python-v2')).state),JSON.parse(legacyBytes));
 console.log('PASS automatic local Python migration retains original data');
 await page.evaluate(()=>localStorage.setItem('fieldwork-python-v2','invalid JSON'));
 await page.reload();
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#lab');
 await page.locator('#code-editor').fill('print("safe draft")');
 assert.equal(await page.evaluate(()=>localStorage.getItem('fieldwork-python-v2')),'invalid JSON');
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#settings');
 page.once('dialog',dialog=>dialog.accept());
 await page.locator('#import-file').setInputFiles({name:'python-recovery.json',mimeType:'application/json',buffer:backup});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('fieldwork-python-v2')||'{}').state?.records?.length===8);
 console.log('PASS unreadable storage is preserved until explicit backup recovery');
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#tracks');
 await page.locator('[data-action="select-track"][data-id="sql"]').click();
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#lab');
 // Use a genuinely fresh browser context; warm immutable runtime caches may
 // correctly avoid network interception entirely in Chromium.
 const stopContext=await browser.newContext(contextOptions);const stopPage=await stopContext.newPage();
 await stopPage.addInitScript(()=>{try{localStorage.setItem('fieldwork-preview-tracks','sql');}catch{}});
 await stopPage.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#tracks');
 await stopPage.locator('[data-action="select-track"][data-id="sql"]').click();
 await stopPage.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#lab');
 let markRequested;
 const requested=new Promise(resolve=>markRequested=resolve);
 await stopContext.route('**/runtime/sqlite-3.54.1/sqlite3.wasm',async route=>{
  markRequested();await new Promise(resolve=>setTimeout(resolve,700));await route.continue().catch(()=>{});
 });
 await stopPage.locator('[data-action="run"]').click();
 await Promise.race([requested,new Promise((_,reject)=>setTimeout(()=>reject(new Error('SQLite WASM was not requested in a fresh context')),20000))]);
 await stopPage.locator('[data-action="stop"]').click();
 await stopPage.waitForFunction(()=>!document.querySelector('iframe'));await waitForWorkersToStop(stopPage);
 await stopContext.close();
 console.log('PASS SQL Stop during runtime loading');
 assert.deepEqual(pageErrors,[]);
 await page.waitForFunction(()=>!document.querySelector('iframe'));
 // UI stays usable at a narrow mobile viewport.
 await page.setViewportSize({width:390,height:844});
 await page.goto((process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000')+'/#today');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 console.log('PASS mobile homepage width');
 if(process.env.FIELDWORK_QA_SCREENSHOT) await page.screenshot({path:process.env.FIELDWORK_QA_SCREENSHOT,fullPage:true});
} finally {await browser.close();}
