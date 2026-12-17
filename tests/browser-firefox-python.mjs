// Optional development-only QA. Install Playwright separately; never shipped.
// Loads the Python runtime and runs Python end to end in Firefox, through the real pages, sandbox
// frame and worker. Firefox applies the page's policy inside the opaque sandbox frame differently
// from Chrome, so a policy change that only Chrome tolerates fails here.
// Run it against a site that serves the real policy: the live site or a branch preview. The policy
// names the site's own hosts, so a local server can't load the runtime in Firefox.
import assert from 'node:assert/strict';
const engines=await import(process.env.FIELDWORK_PLAYWRIGHT_MODULE || 'playwright');
const browserName=process.env.FIELDWORK_BROWSER || 'firefox';
const engine=browserName==='chrome'?engines.chromium:engines[browserName];
if(!engine) throw new Error('Unknown browser '+browserName);
const browser=await engine.launch({headless:true,...(browserName==='chrome'?{channel:'chrome'}:{}),...(process.env.FIELDWORK_BROWSER_PATH?{executablePath:process.env.FIELDWORK_BROWSER_PATH}:{})});
console.log('Browser:',browserName,'version:',browser.version());
const base=(process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000').replace(/\/$/,'');
let failures=0;
// Waits for success or for the runtime's own error message, so a broken runtime fails in seconds.
const settle=(page,selector,text='')=>page.waitForFunction(([selector,text])=>{
 const main=document.querySelector('main')?.innerText||'';
 const error=main.match(/[^\n]*(could not start|could not be downloaded|took too long)[^\n]*/);
 if(error)return 'error: '+error[0];
 return document.querySelector(selector)?.textContent.includes(text)?'ok':false;
},[selector,text],{polling:200}).then(h=>h.jsonValue()).then(r=>assert.equal(r,'ok'));
async function check(name,fn){
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await context.newPage();page.setDefaultTimeout(120000);
 // Firefox reports violations in the sandbox frame and its worker to the page's console.
 const violations=[];
 page.on('console',m=>{if(/Content[- ]Security[- ]Policy|Refused to/i.test(m.text()))violations.push(m.text().slice(0,300));});
 page.on('pageerror',e=>{if(/Content[- ]Security[- ]Policy/i.test(String(e)))violations.push(String(e).slice(0,300));});
 try{await fn(page);assert.deepEqual(violations,[],'no content security policy violations');console.log('PASS',name);}
 catch(error){failures++;console.log('FAIL',name,String(error?.stack||error).split('\n').slice(0,6).join('\n'));}
 finally{await context.close();}
}
try{
 await check('a Read screen example loads the runtime and prints its output',async page=>{
  await page.goto(base+'/#chapter/decisions/read/2');
  await page.locator('[data-action="snippet-run"]').first().click();
  await settle(page,'.snippet-output .output-label');
  const output=await page.locator('.snippet-output pre, .snippet-output code').first().innerText();
  assert.equal(output.trim(),'False\nTrue\nTrue');
  assert.doesNotMatch(await page.locator('main').innerText(),/could not start/);
 });
 await check('an exercise runs the learner’s code and its checks pass',async page=>{
  await page.goto(base+'/#chapter/decisions/practise');
  await page.locator('[data-action="exercise"][data-id="d-over"]').first().click();
  const solution=await page.evaluate(()=>import('./content.js').then(m=>m.TASKS.find(t=>t.id==='d-over').solution));
  await page.locator('#code-editor').fill(solution);
  await page.locator('[data-action="run"]').click();
  await settle(page,'#result-title');
  assert.match(await page.locator('#result-title').innerText(),/Your code passe/);
 });
 await check('the Playground runs code a learner writes',async page=>{
  await page.goto(base+'/#lab');
  await page.locator('#code-editor').fill('print(6 * 7)');
  await page.locator('[data-action="run"]').click();
  await settle(page,'#feedback','42');
 });
}finally{await browser.close();}
if(failures){console.log(failures+' failed');process.exitCode=1;}
