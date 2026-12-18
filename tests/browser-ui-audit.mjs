// Focused regression checks for the Home/workspace audit. Fresh synthetic profiles only.
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
const engines=await import(process.env.FIELDWORK_PLAYWRIGHT_MODULE||'playwright');
const name=process.env.FIELDWORK_BROWSER||'chrome';
const browser=await (name==='chrome'?engines.chromium:engines[name]).launch({headless:true,...(name==='chrome'?{channel:'chrome'}:{}),...(process.env.FIELDWORK_BROWSER_PATH?{executablePath:process.env.FIELDWORK_BROWSER_PATH}:{})});
const base=process.env.FIELDWORK_QA_URL||'http://127.0.0.1:8000';
const {tmpdir}=await import('node:os');
const {join}=await import('node:path');
const output=process.env.FIELDWORK_UI_AUDIT_OUTPUT||join(tmpdir(),'fieldwork-ui-audit-fixes');
const candidate=JSON.parse(await readFile('audit/release-candidate.json','utf8')).candidate_sha256;
await mkdir(output,{recursive:true});
const results=[],observations={};
async function check(label,work,viewport={width:390,height:844}){
 if(process.env.FIELDWORK_UI_AUDIT_FILTER&&!label.includes(process.env.FIELDWORK_UI_AUDIT_FILTER))return;
 const context=await browser.newContext({viewport});const page=await context.newPage();
 try{await work(page);results.push({label,status:'passed'});console.log('PASS',label);}
 catch(error){results.push({label,status:'failed',message:error.message});console.log('FAIL',label,error.message.slice(0,500));await page.screenshot({path:output+'/failure-'+results.length+'.png',fullPage:true});}
 finally{await context.close();}
}
async function openTask(page,id,stage,sql=false){
 if(sql){await page.goto(base+'/#tracks');await page.locator('[data-action="select-track"][data-id="sql"]').click();}
 await page.goto(base+'/#chapter/'+stage+(['basics','values','decisions','loops'].includes(stage)?(id.includes('-check-')?'/check':'/practise'):''));await page.locator(`[data-action="exercise"][data-id="${id}"]`).last().click();await page.locator('#question-stage').waitFor();
}
async function textContrast(page){return await page.evaluate(()=>{
 function rgba(v){return v.match(/[\d.]+/g)?.map(Number)||[0,0,0,0];}
 function compose(a,b){const alpha=a[3]??1;return [0,1,2].map(i=>a[i]*alpha+b[i]*(1-alpha)).concat(1);}
 function bg(e){const stack=[];while(e){stack.push(rgba(getComputedStyle(e).backgroundColor));e=e.parentElement;}return stack.reverse().reduce((b,a)=>compose(a,b),[255,255,255,1]);}
 function lum(c){return c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);}
 const all=[];for(const e of document.querySelectorAll('main *,header *,aside *')){if(!e.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})||e.closest('svg,button:disabled,[aria-disabled="true"]'))continue;const text=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();if(!text||text==='/')continue;
 const st=getComputedStyle(e),back=bg(e),front=compose(rgba(st.color),back),ratio=(Math.max(lum(front),lum(back))+.05)/(Math.min(lum(front),lum(back))+.05),large=parseFloat(st.fontSize)>=24||parseFloat(st.fontSize)>=18.6667&&parseInt(st.fontWeight)>=700;
 all.push({text:text.slice(0,80),selector:e.tagName+'.'+String(e.className),ratio,required:large?3:4.5,foreground:st.color,background:back,font:st.fontSize});}return {all,failures:all.filter(x=>x.ratio<x.required)};});}
const noOverflow=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
async function run(page,code){await page.locator('#code-editor').fill(code);await page.locator('[data-action="run"]').click();}
try{
 await check('mobile drawer contains visible keyboard focus, closes with Escape and restores its toggle',async page=>{
  await page.goto(base+'/#learning');await page.locator('[data-action="nav"]').focus();await page.keyboard.press('Enter');
  await page.waitForTimeout(250);assert.equal(await page.locator('.page').evaluate(e=>e.inert),true);
  for(let i=0;i<22;i++){
   assert(await page.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect();return !!e.closest('.sidebar,[data-action="nav"]')&&r.bottom>0&&r.top<innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,Math.max(1,Math.min(innerHeight-1,r.y+r.height/2))));}),'focus must remain visible in drawer or close button');
   await page.keyboard.press(i%3===0?'Shift+Tab':'Tab');
  }
  await page.keyboard.press('Escape');assert.equal(await page.locator('[data-action="nav"]').getAttribute('aria-expanded'),'false');assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'nav','drawer Escape focus');assert.equal(await page.locator('.page').evaluate(e=>e.inert),false);
  await page.keyboard.press('Enter');await page.locator('.sidebar [data-action="guide"]').focus();await page.keyboard.press('Enter');await page.locator('dialog[open]').waitFor();await page.keyboard.press('Tab');assert(await page.evaluate(()=>!!document.activeElement.closest('dialog')));await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'nav','Help Escape focus');
  await page.keyboard.press('Enter');await page.locator('.platform-tools>summary').click();await page.locator('.sidebar a[href="#chapters"]').focus();await page.keyboard.press('Enter');await page.locator('h1').filter({hasText:'Chapters'}).waitFor();assert.equal(await page.locator('.page').evaluate(e=>e.inert),false);
  await page.setViewportSize({width:1280,height:800});await page.waitForFunction(()=>!document.querySelector('.sidebar').inert);await page.locator('.sidebar nav a:first-child').focus();assert(await page.evaluate(()=>document.activeElement.matches('.sidebar nav a:first-child')),'desktop focus must be established before resizing');
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'nav','desktop-to-mobile focus transfer');
  await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(250);assert(await page.evaluate(()=>document.activeElement.matches('.sidebar nav a:first-child')));
 });
 await check('arranged-code moves retain focus and announce the new position, including boundaries',async page=>{
  await openTask(page,'l-order','loops');await page.locator('[data-action="move"][data-index="0"][data-direction="1"]').focus();
  await page.locator('.activity-concept summary').click();await page.locator('[data-action="move"][data-index="0"][data-direction="1"]').focus();
  for(let i=0;i<7;i++){
   await page.keyboard.press('Space');const focus=await page.evaluate(()=>({action:document.activeElement.dataset.action,index:document.activeElement.dataset.index,disabled:document.activeElement.disabled}));
   assert.equal(await page.locator('.activity-concept').getAttribute('open'),'');assert.equal(focus.action,'move');assert.equal(focus.disabled,false);assert((await page.locator('#order-status').textContent()).includes('position '+(Number(focus.index)+1)));
  }
 });
 await check('selected answers keep an explicit cue in forced colours after focus moves',async page=>{
  await page.emulateMedia({forcedColors:'active'});await openTask(page,'v-trace','values');await page.locator('.choice').first().focus();await page.keyboard.press('Space');await page.keyboard.press('Tab');
  assert(await page.evaluate(()=>matchMedia('(forced-colors: active)').matches));assert.equal(await page.locator('.choice[aria-pressed="true"] .choice-selection').textContent(),'Selected');assert(await page.locator('.choice[aria-pressed="true"] .choice-selection').isVisible());
  await page.locator('.choice').nth(1).focus();await page.keyboard.press('Space');assert.equal(await page.locator('.choice-selection:visible').count(),1);
  observations.forcedColours=await page.locator('.choice[aria-pressed="true"]').evaluate(e=>({media:matchMedia('(forced-colors: active)').matches,background:getComputedStyle(e).backgroundColor,outline:getComputedStyle(e).outlineColor,cue:getComputedStyle(e.querySelector('.choice-selection')).color}));
  await page.waitForTimeout(250);await page.screenshot({path:output+'/prediction-forced-colors.png',fullPage:true});
 });
 await check('optional concept and example are available before attempting; help marks only that track supported',async page=>{
  await openTask(page,'v-trace','values');assert.equal(await page.locator('.activity-concept').getAttribute('open'),null);
  assert(await page.locator('.activity-concept summary').isVisible());await page.locator('.activity-concept summary').focus();await page.keyboard.press('Enter');
  assert(await page.locator('.activity-concept pre').isVisible());assert((await page.locator('.activity-concept').textContent()).includes('variable'));
  const support=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-python-v2')).state.draftSupport);assert.equal(support['v-trace'],true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('fieldwork-sql-v2')),null);
 });
 for(const viewport of [{width:320,height:740},{width:400,height:725},{width:390,height:844},{width:768,height:1024},{width:1440,height:900}])await check(`both Home choices and readable workspace reflow at ${viewport.width}×${viewport.height}`,async page=>{
  await page.goto(base+'/#learning');await page.locator('.main-cta').waitFor();await page.evaluate(()=>document.fonts.ready);
  for(const selector of ['.main-cta','.quiet-link[data-action="basics"]']){const box=await page.locator(selector).boundingBox();assert(box.y+box.height<=viewport.height,'entry choice below viewport: '+Math.ceil(box.y+box.height));}
  assert(await noOverflow(page));await page.screenshot({path:output+'/home-'+viewport.width+'.png',fullPage:true});
  await page.locator('.quiet-link').click();await page.locator('.read-screen').waitFor();assert(await noOverflow(page),'Chapter 0 Read');
  await page.goto(base+'/#chapter/values/practise');await page.locator('[data-action="exercise"][data-id="v-trace"]').last().click();await page.locator('#question-stage').waitFor();assert(await noOverflow(page));await page.locator('[data-action="text-size"]').click();assert(await noOverflow(page));
  await page.evaluate(()=>document.documentElement.style.fontSize='34px');assert(await noOverflow(page));
 },viewport);
 await check('secondary text meets contrast in Home, drawer, prediction, hint and success states',async page=>{
  const checkText=async label=>{await page.waitForTimeout(250);const data=await textContrast(page);assert.deepEqual(data.failures,[],label+': '+JSON.stringify(data.failures));};
  await page.goto(base+'/#learning');await checkText('learning');await page.locator('[data-action="nav"]').click();await checkText('drawer');await page.keyboard.press('Escape');await page.locator('.quiet-link').click();await page.locator('.read-screen').waitFor();await checkText('Chapter 0 Read');await page.goto(base+'/#chapter/values/practise');await page.locator('[data-action="exercise"][data-id="v-trace"]').last().click();await page.locator('#question-stage').waitFor();await checkText('prediction');await page.locator('[data-action="hint"]').click();await checkText('hint');await page.locator('.choice').nth(1).click();await checkText('selected');await page.locator('[data-action="check-choice"]').click();await checkText('success');
 });
 // Every code/debug task uses the shared exercise editor, but check each route
 // so a later label change cannot silently target Playground or another track.
 for(const viewport of [{width:1280,height:800},{width:390,height:844}])await check(`all Python/SQL editor names and shortcut contrast at ${viewport.width}px`,async page=>{
  // SQL is hidden from learners for the first release; QA shows it with a separate flag.
  await page.addInitScript(()=>{try{localStorage.setItem('fieldwork-preview-tracks','sql');}catch{}});
  await page.goto(base);
  const tracks=await page.evaluate(async()=>{const {TRACKS}=await import('./tracks.js');return TRACKS.filter(t=>t.status==='implemented').map(t=>({id:t.id,title:t.title,tasks:t.tasks.filter(q=>['code','debug'].includes(q.type)).map(q=>({id:q.id,stage:q.stage,check:!!q.check}))}));});
  const measured=[];
  async function verify(expected,where){
   assert.equal(await page.getByRole('textbox',{name:expected,exact:true}).count(),1,where+' accessible name');
   const refs=await page.locator('#code-editor').evaluate(e=>({label:e.getAttribute('aria-labelledby'),description:e.getAttribute('aria-describedby'),broken:[e.getAttribute('aria-labelledby'),e.getAttribute('aria-describedby')].filter(Boolean).flatMap(v=>v.split(/\s+/)).filter(id=>!document.getElementById(id))}));
   assert.deepEqual(refs.broken,[],where+' unresolved ARIA references');assert.equal(refs.description,'editor-shortcuts');
   const instructions=await page.locator('#editor-shortcuts').textContent();assert(instructions.includes('Escape, then Tab'));assert(instructions.includes('Ctrl/⌘+Enter'));
   const ratio=(await textContrast(page)).all.find(row=>row.selector==='SMALL.editor-shortcuts');assert(ratio,where+' visible shortcut instructions');assert(ratio.ratio>=4.5,where+' contrast '+ratio.ratio);
   measured.push({where,name:expected,ratio:ratio.ratio,foreground:ratio.foreground,background:ratio.background});
   assert(await noOverflow(page),where+' horizontal overflow');
  }
  // Chapters with Read, Try, Practise and Check steps list their exercises under Practise or Check.
  const stepped=await page.evaluate(()=>import('./content.js').then(m=>m.STAGES.filter(s=>s.steps).map(s=>s.id)));
  for(const track of tracks){
   await page.goto(base+'/#tracks');await page.locator(`[data-action="select-track"][data-id="${track.id}"]`).click();
   for(const task of track.tasks){await page.goto(base+'/#chapter/'+task.stage+(task.check?'/check':stepped.includes(task.stage)?'/practise':''));await page.locator(`[data-action="exercise"][data-id="${task.id}"]`).last().click();await page.locator('#question-stage:not([hidden]) #code-editor').waitFor();await verify('Your '+track.title+(track.id==='sql'?' query':' code'),track.id+'/'+task.id);}
   await page.goto(base+'/#playground');await page.locator('main h1').filter({hasText:'Playground'}).waitFor();await page.locator('#code-editor').waitFor();await verify(track.id==='sql'?'SQL query editor':'Python code editor',track.id+'/playground');
   await page.locator('#code-editor').focus();await page.keyboard.press('Escape');await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'run');
   await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:output+'/'+track.id+'-playground-'+viewport.width+'.png',fullPage:true});
   await page.emulateMedia({forcedColors:'active'});assert(await page.locator('#editor-shortcuts').isVisible());assert(await page.getByRole('textbox',{name:track.id==='sql'?'SQL query editor':'Python code editor',exact:true}).isVisible());await page.screenshot({path:output+'/'+track.id+'-playground-forced-'+viewport.width+'.png',fullPage:true});await page.emulateMedia({forcedColors:'none'});
  }
  assert.equal(measured.length,84); // 70 code/debug exercises, 12 Check exercises, 2 Playgrounds
  observations['editors'+viewport.width]=measured;
 },viewport);
 await check('shared route text remains readable and reflows on mobile',async page=>{
  const failures=[];for(const route of ['home','start','start/python','start/sql','learning','chapters','projects','notes','about','settings','tracks','playground']){
   await page.goto(base+'/#'+route);await page.locator('main h1').first().waitFor();await page.evaluate(()=>document.fonts.ready);const contrast=await textContrast(page);failures.push(...contrast.failures.map(f=>({route,...f})));assert(await noOverflow(page),route+' overflow');
  }assert.deepEqual(failures,[]);
 });
 await check('both Playground editors retain drafts, real execution and readable shortcuts after reload',async page=>{
  await page.addInitScript(()=>{try{localStorage.setItem('fieldwork-preview-tracks','sql');}catch{}});
  for(const track of ['python','sql']){
   await page.goto(base+'/#tracks');await page.locator(`[data-action="select-track"][data-id="${track}"]`).click();await page.goto(base+'/#playground');
   const code=track==='python'?'print("QA Playground label recovery", 42)':'SELECT COUNT(*) AS book_count FROM books;';await page.locator('#code-editor').fill(code);await page.reload();assert.equal(await page.locator('#code-editor').inputValue(),code);
   await page.locator('[data-action="run"]').click();await page.waitForFunction(text=>document.querySelector('#feedback')?.textContent.includes(text),track==='python'?'QA Playground label recovery 42':'book_count',{timeout:120000});
  }
 });
 await check('Python label, stable multiline editor, keyboard exit, full errors and successful explanation',async page=>{
  await openTask(page,'v-rate','values');const editor=page.getByRole('textbox',{name:'Your Python code',exact:true});assert(await editor.isVisible());
  const initial=await page.locator('.editor-body').boundingBox();assert(initial.height>=200);
  await editor.fill('missing_value\n'+Array(15).fill('# more lines').join('\n'));assert(Math.abs((await page.locator('.editor-body').boundingBox()).height-initial.height)<1,'editor height must remain stable within one CSS pixel');
  await editor.focus();await page.keyboard.press('Escape');await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'run');
  await page.keyboard.press('Enter');await page.locator('.activity-error').waitFor({timeout:120000});assert(Math.abs((await page.locator('.editor-body').boundingBox()).height-initial.height)<1,'editor height must remain stable within one CSS pixel');
  await page.locator('[data-action="read-feedback"]').focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'feedback');
  await page.locator('.activity-error summary').click();assert((await page.locator('.activity-error pre').textContent()).includes('NameError'));
  await page.locator('[data-action="editor-size"]').click();assert((await page.locator('.editor-body').boundingBox()).height>initial.height);await page.locator('[data-action="editor-size"]').click();assert(Math.abs((await page.locator('.editor-body').boundingBox()).height-initial.height)<1,'editor height must remain stable within one CSS pixel');
  await page.screenshot({path:output+'/python-error.png',fullPage:true});
  await run(page,'total = 240\nlate = 60\npercentage = late / total * 100');await page.locator('#result-stage:not([hidden])').waitFor({timeout:120000});assert((await page.locator('.activity-explanation').textContent()).includes('60 / 240'));
  await page.screenshot({path:output+'/python-success.png',fullPage:true});
 });
 await check('SQL label, fixture data, genuine checks and authored success explanation',async page=>{
  await page.addInitScript(()=>{try{localStorage.setItem('fieldwork-preview-tracks','sql');}catch{}});
  await openTask(page,'sql-select','queries',true);assert(await page.getByRole('textbox',{name:'Your SQL query',exact:true}).isVisible());assert.equal(await page.getByRole('textbox',{name:/Python/}).count(),0);
  await page.locator('.sql-fixtures>summary').click();assert.equal(await page.locator('.fixture-table').count(),2);assert.equal(await page.locator('.fixture-table tbody tr').count(),9);assert.equal(await page.locator('.fixture-setup').getAttribute('open'),null);assert.equal(await page.locator('.fixture-setup pre').isVisible(),false);assert((await page.locator('.fixture-table').first().textContent()).includes('NULL'));assert(await noOverflow(page));
  await page.screenshot({path:output+'/sql-fixtures.png',fullPage:true});
  await run(page,'SELECT title FROM books;');await page.locator('.activity-failed-check').waitFor({timeout:120000});assert(await page.locator('[data-action="read-feedback"]').isVisible());const card=await page.locator('.activity-code-card').boundingBox(),feedback=await page.locator('#feedback').boundingBox();assert(feedback.y-card.y-card.height<=24,'expanded fixtures must not push feedback away from the code');
  await run(page,'SELECT title, genre FROM books;');await page.locator('#result-stage:not([hidden])').waitFor({timeout:120000});assert((await page.locator('.activity-explanation').textContent()).includes('does not remove repeated values'));
  await page.screenshot({path:output+'/sql-success.png',fullPage:true});
 });
}finally{
 await writeFile(output+'/results.json',JSON.stringify({date:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),candidate_sha256:candidate,browser:name,version:browser.version(),observations,scope:'Local synthetic profiles; viewport and forced-colour emulation, not physical devices or spoken screen-reader verification.',results},null,2)+'\n');await browser.close();
}
if(results.some(r=>r.status!=='passed'))process.exitCode=1;
