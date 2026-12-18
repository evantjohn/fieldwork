// UX regression checks use fresh profiles and invented progress only.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const engines=await import(process.env.FIELDWORK_PLAYWRIGHT_MODULE || 'playwright');
const name=process.env.FIELDWORK_BROWSER || 'chrome';
const engine=name==='chrome'?engines.chromium:engines[name];
const browser=await engine.launch({headless:true,...(name==='chrome'?{channel:'chrome'}:{}),...(process.env.FIELDWORK_BROWSER_PATH?{executablePath:process.env.FIELDWORK_BROWSER_PATH}:{})});
const browserVersion=browser.version();
const base=process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000';
const results=[];
async function check(name,work,viewport={width:1366,height:768}){
 const context=await browser.newContext({viewport,...(process.env.FIELDWORK_BROWSER_STORAGE_STATE?{storageState:process.env.FIELDWORK_BROWSER_STORAGE_STATE}:{})});
 const page=await context.newPage();
 try{await work(page,context);results.push({name,status:'passed'});console.log('PASS',name);}
 catch(e){const message=e.message.replaceAll(process.cwd(),'<workspace>').replaceAll(base,'<tested-origin>');results.push({name,status:'failed',message});console.log('FAIL',name,message.slice(0,700));}
 finally{await context.close();}
}
async function route(page,path){await page.goto(base+'/#'+path);await page.locator('main h1').first().waitFor();}
async function home(page){assert.equal(await page.locator('.sidebar nav[aria-label="Main navigation"] [aria-current="page"] strong').textContent(),'Home');}
try{
 for(const viewport of [{width:1366,height:768},{width:1440,height:900},{width:390,height:844},{width:320,height:740}])await check(`first visit at ${viewport.width}×${viewport.height}: clear Home, visible action and separate Pip`,async page=>{
  await page.goto(base);await page.locator('.welcome-actions a[href="#start"]').waitFor();await page.evaluate(()=>document.fonts.ready);await home(page);
  assert.equal(await page.locator('h1').textContent(),'Practise writing Python® yourself.');
  assert.deepEqual(await page.locator('nav[aria-label="Main navigation"] strong').allTextContents(),['Home','Get started','My learning']);
  const box=await page.locator('.welcome-actions a[href="#start"]').boundingBox();assert(box.y+box.height<=viewport.height,'first action must fit without scrolling: bottom '+Math.ceil(box.y+box.height));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
  assert.equal(await page.locator('#code-editor').count(),0);assert.equal(await page.locator('[data-action="diagnostic"]').count(),0);
  assert.equal(await page.locator('.progress-line').count(),0);
  if(process.env.FIELDWORK_UX_SCREENSHOTS)await page.screenshot({path:process.env.FIELDWORK_UX_SCREENSHOTS+'-'+viewport.width+'.png',fullPage:true});
 },viewport);
 await check('legacy bookmarks resolve to consistent destination names',async page=>{
  for(const [old,name,title] of [['today','learning','My learning'],['journey','chapters','Chapters'],['lab','playground','Playground'],['project','projects','Projects'],['research','about','How Fieldwork works']]){
   await route(page,old);assert.equal(new URL(page.url()).hash,'#'+name);assert.equal(await page.locator('main h1').textContent(),title);
  }
  await route(page,'main');await page.reload();await page.locator('#welcome-title').waitFor();await home(page);
 });
 await check('chapter context, reflection save and stable returning Home',async page=>{
  // Chapters without Read and Try keep the single-page layout. Chapter 4 is one.
  await route(page,'chapter/collections');
  const lesson=await page.locator('.lesson-grid').boundingBox(),start=await page.locator('.chapter-start').boundingBox();assert(lesson.y<start.y);
  const first=await page.locator('.chapter-start [data-action="exercise"]').getAttribute('data-id');
  await page.locator('.chapter-start [data-action="exercise"]').click();
  assert.equal((await page.locator('.activity-exit').textContent()).trim(),'Back to chapter');assert.equal(await page.locator('.activity-exit').getAttribute('href'),'#chapter/collections');
  const correct=await page.evaluate(async id=>{const {TASKS}=await import('./content.js');const t=TASKS.find(t=>t.id===id);if(t.type!=='predict')throw new Error('expected a prediction first, got '+t.type);return t.answer;},first);
  await page.locator(`[data-action="choice"][data-value="${correct}"]`).click();await page.locator('[data-action="check-choice"]').click();
  await page.locator('.activity-reflection summary').click();await page.locator('#reflection-text').fill('QA ONLY — I tracked the value after each line.');await page.locator('[data-action="complete"]').click();
  await route(page,'notes');assert((await page.locator('main').textContent()).includes('QA ONLY — I tracked the value after each line.'));
  await route(page,'learning');assert.equal(await page.locator('h1').textContent(),'My learning');
  await page.locator('.main-cta[data-action="daily"]').click();assert.equal((await page.locator('.activity-exit').textContent()).trim(),'Exit to My learning');assert.equal(await page.locator('.sidebar').count(),0);assert((await page.locator('.activity-position').textContent()).includes('Python daily practice'));
 });
 await check('track-specific scope, backup ownership and planned Java',async page=>{
  // SQL is hidden from learners for the first release; QA shows it with a separate flag.
  await page.addInitScript(()=>{try{localStorage.setItem('fieldwork-preview-tracks','sql');}catch{}});
  await route(page,'tracks');assert.equal(await page.locator('[data-action="select-track"][data-id="java"]').count(),0);
  await page.locator('[data-action="select-track"][data-id="sql"]').click();await page.locator('#home-title').waitFor();assert.equal(await page.locator('h1').textContent(),'My learning');
  assert((await page.locator('.track-summary').textContent()).includes('9 queries in 3 chapters'));
  const scope=await page.locator('.home-flow').textContent();assert(scope.includes('one library-report mission'));assert(!scope.includes('six'));
  await route(page,'settings');assert((await page.locator('main').textContent()).includes('Import replaces only SQL data'));
  assert.equal((await page.locator('[data-action="export"]').textContent()).trim(),'Export SQL backup');
  const downloadEvent=page.waitForEvent('download');await page.locator('[data-action="export"]').click();const download=await downloadEvent;const stream=await download.createReadStream();let raw='';for await(const chunk of stream)raw+=chunk.toString();const backup=JSON.parse(raw);assert.equal(backup.track,'sql');assert.equal(backup.version,2);
  await route(page,'tracks');await page.locator('[data-action="select-track"][data-id="python"]').click();assert((await page.locator('.home-flow').textContent()).includes('six guided missions'));
 });
 await check('keyboard Help opens, closes and follows the named Chapters link',async page=>{
  await route(page,'home');await page.locator('[data-action="guide"]').focus();await page.keyboard.press('Enter');await page.locator('dialog[open]').waitFor();await page.keyboard.press('Escape');assert.equal(await page.locator('dialog[open]').count(),0);
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'guide');
  await page.keyboard.press('Enter');await page.locator('dialog a[href="#chapters"]').focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector('main h1')?.textContent==='Chapters');assert.equal(await page.locator('main h1').textContent(),'Chapters');
  await page.locator('.progress-explainer summary').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('.progress-explainer').getAttribute('open'),'');
 });
 await check('mobile menu and larger text preserve destination and layout',async page=>{
  await route(page,'learning');await page.locator('[data-action="nav"]').click();await page.locator('.platform-tools>summary').click();await page.locator('.platform-tools a[href="#chapters"]').click();await page.waitForFunction(()=>document.querySelector('main h1')?.textContent==='Chapters');
  assert.equal(await page.locator('main h1').textContent(),'Chapters');assert.equal(await page.locator('[data-action="nav"]').getAttribute('aria-expanded'),'false');
  await page.locator('[data-action="text-size"]').click();assert.equal(await page.locator('html').getAttribute('data-text-size'),'large');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await route(page,'start/python');await page.locator('[data-action="basics"]').click();await page.locator('.read-screen').waitFor();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal((await page.locator('.breadcrumb').innerText()).replace(/\s+/g,' '),'Chapters / Before you code');
 },{width:390,height:844});
}finally{
 await browser.close();
 const candidate=JSON.parse(await readFile('audit/release-candidate.json','utf8')).candidate_sha256;
 execFileSync('python3',['scripts/release_candidate.py']);
 await writeFile(process.env.FIELDWORK_UX_REPORT || 'audit/ux-browser-results.json',JSON.stringify({date:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),candidate_sha256:candidate,browser:name,version:browserVersion,environment:process.env.FIELDWORK_BROWSER_STORAGE_STATE?'Protected QA preview':'Local header-aware preview',scope:'Automated synthetic journeys; not participant research, a physical-device pass or spoken screen-reader verification.',results},null,2)+'\n');
}
if(results.some(r=>r.status!=='passed'))process.exitCode=1;
