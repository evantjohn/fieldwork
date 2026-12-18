// Entry hierarchy regression journeys. Fresh synthetic profiles; existing Playwright tooling.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const engines=await import(process.env.FIELDWORK_PLAYWRIGHT_MODULE||'playwright'),name=process.env.FIELDWORK_BROWSER||'chrome';
const browser=await (name==='chrome'?engines.chromium:engines[name]).launch({headless:true,...(name==='chrome'?{channel:'chrome'}:{}),...(process.env.FIELDWORK_BROWSER_PATH?{executablePath:process.env.FIELDWORK_BROWSER_PATH}:{})});
const base=process.env.FIELDWORK_QA_URL||'http://127.0.0.1:8000',out=process.env.FIELDWORK_SAGE_OUTPUT||'/private/tmp/fieldwork-entry-journeys';await mkdir(out,{recursive:true});const results=[],candidate=JSON.parse(await readFile('audit/release-candidate.json','utf8')).candidate_sha256;
async function check(label,work,width=1440){const c=await browser.newContext({viewport:{width,height:width===390?844:900}}),p=await c.newPage();p.setDefaultTimeout(12000);try{await work(p);results.push({label,status:'passed'});console.log('PASS',label);}catch(e){results.push({label,status:'failed',message:e.message});console.log('FAIL',label,e.message.slice(0,500));await p.screenshot({path:out+'/failure-'+results.length+'.png',fullPage:true});}finally{await c.close();}}
async function shot(p,label){await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:out+'/'+label+'.png',fullPage:true});}
async function go(p,route){await p.goto(base+'/#'+route);await p.locator('main h1').waitFor();}
// SQL is hidden from learners for the first release. QA shows it with a separate flag that holds no progress.
async function showSQL(p){await p.addInitScript(()=>{try{localStorage.setItem('fieldwork-preview-tracks','sql');}catch{}});}
async function seed(p){await go(p,'home');await p.evaluate(async()=>{const {freshState,dayKey}=await import('./engine.js'),{getTrack}=await import('./tracks.js'),{saveProgress}=await import('./progress.js');const s=freshState();s.diagnostic={finished:true,results:[]};s.drafts['v-rate']='total=240\nlate=60\npercentage=late/total*100';s.sessions[dayKey()]={queue:[{id:'v-trace',reason:'Next step'},{id:'v-rate',reason:'Spaced recall'}],completed:['v-trace'],finished:false};saveProgress(localStorage,getTrack('python'),s);});await p.reload();}
try{
 for(const width of [1440,390])await check('first visit introduces platform, then Python basics with authored explanation at '+width,async p=>{
  await go(p,'home');assert((await p.locator('main').textContent()).includes('Practise writing Python® yourself.'));assert.equal(await p.locator('#code-editor,[data-action="diagnostic"],.home-trust').count(),0);assert.equal(await p.locator('.breadcrumb').count(),0,'top-level pages have no breadcrumb');assert.equal(await p.locator('.sidebar>.language-pill').count(),0);await shot(p,'home-'+width);if(width===390){await p.locator('[data-action="nav"]').focus();await p.keyboard.press('Enter');assert(await p.evaluate(()=>!!document.activeElement.closest('.sidebar')));await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'nav');}
  await p.locator('.welcome-actions a[href="#start"]').click();await p.locator('.start-languages').waitFor();await p.locator('.start-language[href="#start/python"]').click();await p.locator('[data-action="basics"]').waitFor();await shot(p,'start-python-'+width);await p.locator('[data-action="basics"]').click();await p.locator('.read-screen').waitFor();assert.equal(new URL(p.url()).hash,'#chapter/basics/read');assert.equal(await p.locator('main h1').textContent(),'Chapter 0: Before you code');assert((await p.locator('.read-screen').textContent()).includes('A program is a list of instructions'));assert(await p.evaluate(()=>{const raw=localStorage.getItem('fieldwork-python-v2');return !raw||Object.keys(JSON.parse(raw).state.draftSupport).length===0;}),'nothing is marked as supported');await shot(p,'beginner-'+width);await p.goBack();await p.locator('.start-routes').waitFor();assert.equal(new URL(p.url()).hash,'#start/python');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 },width);
 await check('SQL selection uses its real explanation, query checks and separate draft',async p=>{
  await showSQL(p);
  await go(p,'start');await p.locator('[href="#start/sql"]').click();await p.waitForFunction(()=>location.hash==='#start/sql'&&document.querySelector('.start-routes')?.textContent.includes('4-question'));assert((await p.locator('.start-routes').textContent()).includes('4-question'));await p.locator('[data-action="basics"]').click();await p.locator('.activity-concept[open]').waitFor();const code=p.getByRole('textbox',{name:'Your SQL query',exact:true});await code.fill('SELECT title FROM books;');await p.locator('[data-action="run"]').click();await p.locator('.activity-failed-check').waitFor({timeout:120000});await code.fill('SELECT title, genre FROM books;');await p.locator('[data-action="run"]').click();await p.locator('#result-stage:not([hidden])').waitFor({timeout:120000});await p.locator('[data-action="complete"]').click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-sql-v2')).state.records.length),1);assert.equal(await p.evaluate(()=>localStorage.getItem('fieldwork-python-v2')),null);
 });
 for(const width of [1440,390])await check('returning learner resumes real pending session and keeps prior completion at '+width,async p=>{
  await seed(p);await shot(p,'returning-home-'+width);await p.locator('[data-action="continue-learning"]').click();await p.locator('#home-title').waitFor();await p.locator('[data-action="pick-up"]').click();await p.locator('#code-editor').waitFor();assert((await p.locator('#code-editor').inputValue()).includes('percentage='));assert.equal(await p.locator('.activity-exit').getAttribute('href'),'#learning');await p.locator('[data-action="run"]').click();await p.locator('#result-stage:not([hidden])').waitFor({timeout:120000});await p.locator('[data-action="complete"]').click();await p.locator('.session-summary').waitFor();const saved=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('fieldwork-python-v2')).state.sessions)[0]);assert.deepEqual(saved.completed,['v-trace','v-rate']);assert(saved.finished);await go(p,'learning');await shot(p,'my-learning-'+width);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'My learning must not scroll sideways');assert.equal(await p.locator('#code-editor').count(),0);assert((await p.locator('.learning-reviews').textContent()).includes('Nothing is due'));
 },width);
 await check('keyboard-only Home to SQL basics, visible focus and clear exit',async p=>{
  await showSQL(p);
  await go(p,'home');await p.locator('.skip-link').focus();
  // The app's hashchange handler refocuses <main>; wait for it so it cannot steal focus from the next step.
  await p.evaluate(()=>{window.__skipHandled=new Promise(r=>addEventListener('hashchange',r,{once:true}));});
  await p.keyboard.press('Enter');await p.evaluate(()=>window.__skipHandled);assert.equal(await p.evaluate(()=>document.activeElement.id),'main');await p.locator('.welcome-actions a').focus();await p.keyboard.press('Enter');await p.locator('[href="#start/sql"]').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('.start-routes')?.textContent.includes('4-question'));await p.locator('[data-action="basics"]').focus();await p.keyboard.press('Enter');await p.locator('.activity-concept[open]').waitFor();await p.locator('#code-editor').focus();await p.keyboard.press('Escape');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'run');await p.locator('.activity-exit').focus();await p.keyboard.press('Enter');await p.locator('.start-routes').waitFor();
 });
 await check('standalone draft and Playground work remain reachable without an assessment',async p=>{
  await showSQL(p);
  await go(p,'start/sql');await p.locator('[data-action="basics"]').click();await p.locator('#code-editor').fill('SELECT title FROM books;');await go(p,'learning');await p.locator('[data-action="pick-up"]').click();assert.equal(await p.locator('#code-editor').inputValue(),'SELECT title FROM books;');await go(p,'home');await p.locator('[data-action="continue-learning"]').click();await p.locator('#home-title').waitFor();await p.locator('[data-action="pick-up"]').click();assert.equal(await p.locator('#code-editor').inputValue(),'SELECT title FROM books;');await p.evaluate(async()=>{const {freshState}=await import('./engine.js'),{saveProgress}=await import('./progress.js'),{getTrack}=await import('./tracks.js');const state=freshState();state.drafts.sandbox='SELECT 1;';saveProgress(localStorage,getTrack('sql'),state);});await go(p,'home');await p.reload();await p.locator('[data-action="continue-learning"]').click();await p.locator('#home-title').waitFor();await p.locator('[data-action="pick-up"]').click();await p.getByRole('textbox',{name:'SQL query editor',exact:true}).waitFor();assert.equal(await p.locator('#code-editor').inputValue(),'SELECT 1;');
 });
 await check('Continue finds saved work in another track without altering its bytes',async p=>{
  await seed(p);await p.evaluate(()=>localStorage.setItem('fieldwork-active-track','sql'));await p.reload();assert((await p.locator('.returning-caption').textContent()).includes('Python'));await p.locator('[data-action="continue-learning"]').click();await p.locator('#home-title').waitFor();await p.locator('[data-action="pick-up"]').click();assert((await p.locator('.activity-position').textContent()).includes('Python'));assert((await p.locator('#code-editor').inputValue()).includes('percentage='));
 });
 await check('Home does not mutate saved data; aliases and tool navigation retain access',async p=>{
  await seed(p);const before=await p.evaluate(()=>localStorage.getItem('fieldwork-python-v2'));await go(p,'home');assert.equal(await p.evaluate(()=>localStorage.getItem('fieldwork-python-v2')),before);await p.locator('.platform-tools>summary').click();await p.keyboard.press('Escape');assert.equal(await p.locator('.platform-tools').getAttribute('open'),null);assert(await p.locator('.platform-tools>summary').evaluate(e=>e===document.activeElement));await p.keyboard.press('Enter');await p.locator('#welcome-title').click();assert.equal(await p.locator('.platform-tools').getAttribute('open'),null);await p.locator('.platform-tools>summary').click();await p.locator('.platform-tools a[href="#notes"]').click();await p.locator('h1').filter({hasText:'Notes'}).waitFor();await go(p,'today');assert.equal(new URL(p.url()).hash,'#learning');await go(p,'get-started');assert.equal(new URL(p.url()).hash,'#start');
 });
 for(const width of [1440,390])await check('chapter example keeps its line breaks and automatic help is described as automatic at '+width,async p=>{
  await showSQL(p);
  await go(p,'chapter/values/practise');await p.locator('[data-action="exercise"][data-id="v-rate"]').first().click();await p.locator('.activity-concept summary').click();await p.locator('.activity-concept[open]').waitFor();
  const lines=(await p.locator('.activity-concept .activity-example code').innerText()).split('\n').filter(Boolean);assert(lines.length>=5,'example rendered as '+lines.length+' line(s)');
  // SQL's basics route still opens help automatically, and says so.
  await go(p,'start/sql');await p.locator('[data-action="basics"]').click();await p.locator('.activity-concept[open]').waitFor();
  const help=await p.locator('.activity-concept small').textContent();assert(help.includes('because the help is open'));assert(!help.includes('Opening this help'));
 },width);
 await check('unknown and stale routes land on a real page without trapping Back',async p=>{
  for(const [route,expected,heading] of [['no-such-page','#home','#welcome-title'],['chapter/no-such-chapter','#chapters','main h1'],['practice','#learning','main h1']]){
   // A fresh tab for each route: after Back, a browser may drop the forward entry when the next
   // hash is set (Firefox does), which would make history.length a count of something else.
   p=await p.context().newPage();p.setDefaultTimeout(12000);
   await go(p,'settings');const depth=await p.evaluate(()=>history.length);await p.evaluate(r=>{location.hash=r;},route);await p.waitForFunction(e=>location.hash===e,expected);await p.locator(heading).waitFor();
   assert.equal(await p.evaluate(()=>history.length),depth+1,route+' added more than one history entry');
   await p.goBack();await p.waitForFunction(()=>location.hash==='#settings');await p.locator('main h1').filter({hasText:'Settings'}).waitFor();
  }
 });
 for(const width of [1440,390])await check('404 page uses the shared tokens, shows Pip and links Home at '+width,async p=>{
  const response=await p.goto(base+'/404.html');assert.equal(response.status(),200);await p.locator('.not-found .pip').waitFor();
  assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(246, 245, 242)');assert((await p.locator('h1').evaluate(e=>getComputedStyle(e).fontFamily)).includes('Manrope'));
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot(p,'not-found-'+width);
  await p.getByRole('link',{name:'Go to Home'}).click();await p.locator('#welcome-title').waitFor();
 },width);
 await check('an unfinished starting check is offered as "Continue" everywhere, never as a fresh start',async p=>{
  await go(p,'start/python');await p.locator('[data-action="diagnostic"]').click();await p.locator('#question-stage').waitFor();await p.locator('[data-action="skip"]').click();await p.locator('#question-stage').waitFor();
  for(const [route,sel] of [['start/python','[data-action="diagnostic"]'],['learning','.focus-actions [data-action="diagnostic"]'],['chapters','.journey-recommendation [data-action="diagnostic"]'],['settings','[data-action="diagnostic"]']]){
   await go(p,route);assert.equal((await p.locator(sel).textContent()).trim(),'Continue the starting check',route);
   const text=await p.locator('main').innerText();assert(!/Take the starting check|Find my starting point/.test(text),route+' still offers a fresh start');
  }
  await go(p,'learning');assert.equal(await p.locator('.pip-introduction').count(),0,'Pip does not repeat the card while the check is unfinished');
  assert((await p.locator('#next-step-title + p').textContent()).includes('You’re on question 2 of 8'));
 });
 const inView=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;},s);
 const waitInView=(p,s)=>p.waitForFunction(s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;},s,{timeout:3000});
 await check('a wrong-choice hint shows code words as code',async p=>{
  await go(p,'chapter/decisions/practise');await p.locator('[data-action="exercise"][data-id="d-truth"]').first().click();
  await p.locator('[data-action="choice"][data-value="0"]').click();await p.locator('[data-action="check-choice"]').click();
  await p.locator('#quiz-feedback-hint').waitFor();
  assert.equal((await p.locator('#quiz-feedback-hint code').allTextContents()).join('|'),'late');
  assert.equal((await p.locator('#quiz-feedback-hint').textContent()).trim(),'late is 0. What does an if do with 0?');
 });
 for(const width of [1440,390])await check('quiz feedback appears below the answers, in view and focused, for wrong and right answers at '+width,async p=>{
  // Prediction: a wrong answer, then the right one.
  await go(p,'chapter/values/practise');await p.locator('[data-action="exercise"][data-id="v-trace"]').first().click();
  const hints=await p.evaluate(()=>import('./content.js').then(m=>m.TASKS.find(t=>t.id==='v-trace').choiceHints));
  await p.locator('[data-action="choice"][data-value="0"]').click();await p.locator('[data-action="check-choice"]').click();
  await waitInView(p,'#quiz-feedback');
  assert.equal(await p.evaluate(()=>document.activeElement?.id),'quiz-feedback');
  assert.equal((await p.locator('#quiz-feedback-title').textContent()).trim(),'Not quite');
  assert.equal((await p.locator('#quiz-feedback-hint').textContent()).trim(),hints[0]);
  assert(await p.locator('#quiz-feedback .pip').isVisible(),'Pip appears with the feedback');
  assert(await p.locator('[data-action="check-choice"]').isEnabled(),'the learner can try again');
  await p.locator('[data-action="choice"][data-value="1"]').click();
  assert.equal(await p.locator('#quiz-feedback').count(),0,'changing the answer clears the old feedback');
  await p.locator('[data-action="check-choice"]').click();
  await waitInView(p,'#result-title');await waitInView(p,'.activity-continue');
  assert.equal(await p.evaluate(()=>document.activeElement?.id),'result-title');
  assert(await p.locator('.activity-answer-card pre').isVisible(),'the code stays on screen');
  assert(await p.locator('[data-action="choice"][data-value="1"]').isDisabled(),'the answers are locked');
  assert(await p.locator('.activity-support-note').isVisible(),'the hint after a wrong answer counts as support');
  // Ordering: the starting order is wrong; then arrange the authored order.
  await go(p,'chapter/loops/practise');await p.locator('[data-action="exercise"][data-id="l-order"]').first().click();
  await p.locator('[data-action="check-order"]').click();
  await waitInView(p,'#quiz-feedback');
  assert.equal(await p.evaluate(()=>document.activeElement?.id),'quiz-feedback');
  assert.equal((await p.locator('#quiz-feedback-hint').textContent()).trim(),'Line 1 is in the wrong place. Think about what has to exist before it runs.');
  const lines=await p.evaluate(()=>import('./content.js').then(m=>m.TASKS.find(t=>t.id==='l-order').lines));
  for(let i=0;i<lines.length;i++){for(;;){const current=await p.locator('.parsons-row code').allTextContents();const j=current.indexOf(lines[i]);if(j<=i)break;await p.locator(`[data-action="move"][data-index="${j}"][data-direction="-1"]`).click();}}
  await p.locator('[data-action="check-order"]').click();
  await waitInView(p,'#result-title');await waitInView(p,'.activity-continue');
  assert.equal(await p.evaluate(()=>document.activeElement?.id),'result-title');
  assert(await p.locator('[data-action="move"]').first().isDisabled(),'the lines are locked');
 },width);
 await check('with reduced motion, quiz feedback is in view straight after Check at 390',async p=>{
  await p.emulateMedia({reducedMotion:'reduce'});
  await go(p,'chapter/values/practise');await p.locator('[data-action="exercise"][data-id="v-trace"]').first().click();
  // Open the help so the page is long and the feedback starts below the screen, as on the old basics route.
  await p.locator('.activity-concept summary').click();await p.locator('.activity-concept[open]').waitFor();
  await p.locator('[data-action="choice"][data-value="0"]').click();await p.locator('[data-action="check-choice"]').click();
  assert(await inView(p,'#quiz-feedback'),'wrong-answer feedback is in view without waiting');
  await p.locator('[data-action="choice"][data-value="1"]').click();await p.locator('[data-action="check-choice"]').click();
  assert(await inView(p,'#result-title'),'the result is in view without waiting');
 },390);
 await check('every route has its own page title',async p=>{
  for(const [route,title] of [['home','Fieldwork: practise Python'],['start','Get started – Fieldwork'],['start/python','Get started – Fieldwork'],['learning','My learning – Fieldwork'],['chapters','Chapters – Fieldwork'],['chapter/values','Chapter 1: Values & text – Fieldwork'],['settings','Settings & backups – Fieldwork'],['notes','Notes – Fieldwork'],['playground','Playground – Fieldwork']]){
   await go(p,route);assert.equal(await p.title(),title,route);
  }
  await go(p,'chapter/values/practise');await p.locator('[data-action="exercise"][data-id="v-rate"]').first().click();await p.locator('#question-stage').waitFor();
  assert.equal(await p.title(),'A useful first calculation – Fieldwork','an exercise is named in the title');
 });
 await check('focus follows Run & check: Stop while running, the feedback after a failed run, Run after stopping',async p=>{
  const focused=()=>p.evaluate(()=>{const a=document.activeElement;return a?.dataset?.action||a?.id||a?.tagName;});
  await go(p,'chapter/values/practise');await p.locator('[data-action="exercise"][data-id="v-rate"]').first().click();
  await p.fill('#code-editor','total = 240\nlate = 60\nprint(late)');
  await p.locator('[data-action="run"]').click();
  assert.equal(await focused(),'stop','focus moves to Stop while the code runs');
  await p.locator('#feedback .activity-failed-check').waitFor({timeout:120000});
  await p.waitForFunction(()=>document.activeElement?.id==='feedback');
  // Run from the editor with the keyboard: focus stays in the editor.
  await p.locator('#code-editor').focus();await p.keyboard.press(process.platform==='darwin'?'Meta+Enter':'Control+Enter');
  await p.locator('#feedback .activity-failed-check').waitFor({timeout:120000});await p.waitForFunction(()=>!document.querySelector('[data-action="stop"]'));
  assert.equal(await focused(),'code-editor','running from the editor leaves focus in the editor');
  // Stop a run that never ends: focus returns to Run.
  await p.fill('#code-editor','while True:\n    pass');
  await p.locator('[data-action="run"]').click();await p.locator('[data-run-label]',{hasText:'Running'}).waitFor({timeout:120000});
  await p.locator('[data-action="stop"]').click();
  assert.equal(await focused(),'run','focus returns to Run after Stop');
 });
 const nothingSaved=p=>p.evaluate(()=>localStorage.getItem('fieldwork-python-v2'));
 for(const width of [1440,390])await check('Chapter 0 Read runs its example with one click; errors show the line, the last line and the full error at '+width,async p=>{
  await go(p,'chapter/basics/read/1');await p.locator('[data-action="snippet-run"]').click();await p.locator('.snippet-output .console-output').waitFor({timeout:120000});
  assert.equal((await p.locator('.snippet-output .console-output').innerText()).trim(),'Hello\nThis program has two lines.');
  await go(p,'chapter/basics/read/3');await p.locator('[data-action="snippet-run"]').click();await p.locator('.snippet-output .activity-error').waitFor({timeout:120000});
  assert.equal((await p.locator('.snippet-output .console-output').innerText()).trim(),'Start','lines before the error still ran');
  assert.equal((await p.locator('.snippet-output .activity-error strong').innerText()).trim(),'Error on line 2');
  assert.equal((await p.locator('.snippet-output .error-last').innerText()).trim(),"NameError: name 'prnt' is not defined. Did you mean: 'print'?");
  assert.equal(await p.locator('.snippet-output .activity-error summary').innerText(),'Show full error');
  await p.locator('.snippet-output .activity-error summary').click();const full=await p.locator('.snippet-output .activity-error pre').innerText();
  assert(full.includes('File "your_code.py", line 2'),full);assert(!full.includes('<exec>'),'the runner’s own line is hidden');assert(!full.includes('solution.py'));
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await nothingSaved(p),null,'running a Read example saves nothing');
 },width);
 await check('Try: Pip responds to the change, and nothing is saved or marked supported',async p=>{
  await go(p,'chapter/basics/try');
  await p.fill('#snippet-try-1','print(60 * 48)');await p.locator('[data-snippet="try-1"] [data-action="snippet-run"]').click();
  await p.locator('#try-response-1:not(:empty)').waitFor({timeout:120000});assert((await p.locator('#try-response-1').innerText()).includes('Python did the sum before printing'));
  await p.fill('#snippet-try-1','print(60 * 24)');await p.locator('[data-snippet="try-1"] [data-action="snippet-run"]').click();
  await p.waitForFunction(()=>document.querySelector('#try-response-1').innerText.includes('Change 24 to 48'),null,{timeout:120000});
  assert.equal(await nothingSaved(p),null,'Try saves nothing');
 });
 await check('Check: no hints, help or tools; passes are saved as done without help; the chapter is done after all three',async p=>{
  await go(p,'chapters');assert.equal((await p.locator('.chapter-row-number').first().innerText()).trim(),'0');assert.equal((await p.locator('.chapter-row-link').first().innerText()).trim(),'Before you code');
  const answers={'b-check-ready':'print("Ready to start")','b-check-greeting':'print("Good morning")','b-check-hours':'print("Hours in a week")\nprint(7 * 24)'};
  for(const [id,answer] of Object.entries(answers)){
   await go(p,'chapter/basics/check');await p.locator(`[data-action="exercise"][data-id="${id}"]`).click();await p.locator('#code-editor').waitFor();
   assert.equal(await p.locator('[data-action="hint"]').count(),0,'no nudges');assert.equal(await p.locator('.activity-concept').count(),0,'no help panel');assert.equal(await p.locator('#activity-tools').count(),0,'no tools');
   if(id==='b-check-ready'){await p.fill('#code-editor','print("ready")');await p.locator('[data-action="run"]').click();await p.locator('#feedback .activity-failed-check').waitFor({timeout:120000});}
   await p.fill('#code-editor',answer);await p.locator('[data-action="run"]').click();await p.locator('#result-stage:not([hidden])').waitFor({timeout:120000});
   await p.locator('[data-action="complete"]').click();await p.waitForFunction(()=>location.hash==='#chapter/basics/check');
  }
  const records=await p.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-python-v2')).state.records);
  assert.deepEqual(records.map(r=>[r.taskId,r.pass,r.assisted]),[['b-check-ready',true,false],['b-check-greeting',true,false],['b-check-hours',true,false]]);
  await p.locator('.chapter-done').waitFor();assert((await p.locator('.chapter-done').innerText()).includes('Chapter 0 done'));
  const next=p.locator('.chapter-done a.button.primary');assert.equal((await next.innerText()).trim(),'Start Chapter 1: Values & text');assert.equal(await next.getAttribute('href'),'#chapter/values/read');
  const feedbackLink=p.locator('.chapter-done .chapter-feedback a');assert.equal((await p.locator('.chapter-done .chapter-feedback').innerText()).trim(),'How was this chapter? Send feedback');
  assert.equal(await feedbackLink.getAttribute('href'),'mailto:fieldworklearn@gmail.com?subject=Feedback%20on%20Chapter%200%3A%20Before%20you%20code');
  assert.equal(await p.locator('.chapter-done a.text-link').getAttribute('href'),'#chapters');assert.equal((await p.locator('.chapter-done a.text-link').innerText()).trim(),'Back to chapters');
  await next.click();await p.waitForFunction(()=>location.hash==='#chapter/values/read');await p.locator('.read-screen').waitFor();
 });
 await check('daily practice sends a new learner whose chapter is Chapter 0 to its Read step, not its Check exercises',async p=>{
  const seed=withRecord=>p.evaluate(async withRecord=>{const {freshState}=await import('./engine.js'),{getTrack}=await import('./tracks.js'),{saveProgress}=await import('./progress.js');
   const s=freshState();s.diagnostic={finished:true,results:[{id:'v-trace',pass:false,assisted:false},{id:'d-edge',pass:false,assisted:false}]};
   if(withRecord)s.records=[{taskId:'b-check-ready',stage:'basics',pass:true,assisted:false,at:new Date().toISOString(),confidence:'unsure',note:'',mode:'practice'}];
   saveProgress(localStorage,getTrack('python'),s);},withRecord);
  await go(p,'home');await seed(false);await p.reload();await go(p,'learning');
  await p.locator('main [data-action="daily"]').first().click();await p.waitForFunction(()=>location.hash==='#chapter/basics/read');
  await p.locator('.read-screen').waitFor();assert.equal(await p.locator('#question-stage').count(),0,'no Check exercise opened');
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-python-v2')).state.sessions),{},'no session was created');
  // Once a Chapter 0 exercise is saved, daily practice opens a session as before.
  await seed(true);await p.reload();await go(p,'learning');
  await p.locator('main [data-action="daily"]').first().click();await p.locator('#question-stage').waitFor();assert.equal(new URL(p.url()).hash,'#practice');
 });
 for(const width of [1440,390])await check('Home’s Continue learning opens My learning with a card naming where you left off at '+width,async p=>{
  await go(p,'home');await p.evaluate(async()=>{const {freshState}=await import('./engine.js'),{getTrack}=await import('./tracks.js'),{saveProgress}=await import('./progress.js');
   const s=freshState();s.records=[{taskId:'v-trace',stage:'values',pass:true,assisted:false,at:new Date().toISOString(),confidence:'unsure',note:'',mode:'practice'}];s.drafts['v-rate']='total = 240\nlate = 60\n';saveProgress(localStorage,getTrack('python'),s);});
  await p.reload();await p.locator('[data-action="continue-learning"]').click();await p.locator('#home-title').waitFor();
  assert.equal(new URL(p.url()).hash,'#learning','Continue learning opens My learning, not the exercise');assert.equal(await p.locator('#question-stage').count(),0);
  assert.equal((await p.locator('#pick-up-title').innerText()).trim(),'Pick up where you left off');
  assert.equal((await p.locator('.pick-up-place').innerText()).trim(),'Chapter 1: Values & text, Practise, exercise 2 of 3');
  assert.equal(await p.locator('main .button.primary').count(),1,'one main action on the page');
  await p.locator('[data-action="pick-up"]').click();await p.locator('#code-editor').waitFor();assert((await p.locator('#code-editor').inputValue()).includes('late = 60'));
 },width);
 await check('My learning shows progress as one plain line, naming retained topics only once there is one',async p=>{
  const seed=retained=>p.evaluate(async retained=>{const {freshState}=await import('./engine.js'),{getTrack}=await import('./tracks.js'),{saveProgress}=await import('./progress.js');
   const at=d=>new Date(Date.now()-d*864e5).toISOString(),rec=(id,stage,d)=>({taskId:id,stage,pass:true,assisted:false,at:at(d),confidence:'unsure',note:'',mode:'practice'});
   const s=freshState();s.diagnostic={finished:true,results:[{id:'v-trace',pass:true,assisted:false}]};
   s.records=retained?[rec('v-convert','functions',10),rec('v-label','functions',5),rec('v-clean','functions',1)]:[rec('v-trace','values',1),rec('v-rate','values',1)];
   saveProgress(localStorage,getTrack('python'),s);},retained);
  await go(p,'home');await seed(false);await p.reload();await go(p,'learning');
  assert.equal(await p.locator('.stat').count(),0,'no metric tiles');
  assert.equal((await p.locator('.progress-line').innerText()).trim(),'2 exercises done in 1 day of practice.');
  await seed(true);await p.reload();await go(p,'learning');
  assert.equal((await p.locator('.progress-line').innerText()).trim(),'3 exercises done in 3 days of practice, and 1 topic retained.');
 });
 for(const width of [1440,390])await check('with SQL shown for QA, Get started makes Python the default and offers SQL second; Java isn’t shown at '+width,async p=>{
  await showSQL(p);await go(p,'start');
  assert.equal(await p.locator('.start-language').count(),1,'one language card: Python');assert.equal(await p.locator('.start-language.selected h2').evaluate(e=>e.firstChild.textContent.trim()),'Python');
  assert(await p.locator('[data-action="basics"]').isVisible(),'Python’s routes are shown straight away');
  const sql=p.locator('.start-other a[href="#start/sql"]');assert.equal((await sql.innerText()).trim(),'Start with SQL');assert(await sql.evaluate(e=>e.classList.contains('secondary')));
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await sql.click();await p.waitForFunction(()=>location.hash==='#start/sql'&&document.querySelector('.start-routes')?.textContent.includes('4-question'));
  await go(p,'tracks');assert(!/\bJava\b/.test(await p.locator('main').innerText()),'no Java on the language page');
  await p.goto(base+'/licenses.html');assert(!/\bJava\b/.test(await p.locator('body').innerText()),'no Java on the Licences page');
 },width);
 await check('Settings tells a new learner how many questions the starting check has',async p=>{
  await go(p,'settings');assert.equal((await p.locator('main h3',{hasText:'Starting check'}).locator('xpath=following-sibling::p[1]').textContent()).trim(),'8 questions that recommend a chapter to start with.');
 });
 await check('a finished starting check makes today’s practice the main action, with Retake as a link',async p=>{
  await go(p,'start/python');await p.locator('[data-action="diagnostic"]').click();
  for(let i=0;i<8&&!(await p.locator('.session-summary').count());i++){await p.locator('[data-action="skip"]').click();await p.locator('.session-summary, #question-stage').first().waitFor();}
  await p.locator('.session-summary').waitFor();
  for(const [route,primary] of [['start/python','.start-routes .button.primary'],['learning','.focus-actions .button.primary'],['chapters','.journey-recommendation .button.primary']]){
   await go(p,route);assert.equal(await p.locator(primary).count(),1,route+' has one main action');
   assert.equal((await p.locator(primary).textContent()).trim(),'Start today’s practice',route);
  }
  for(const route of ['start/python','settings']){
   await go(p,route);const retake=p.locator('[data-action="diagnostic"]');
   assert.equal((await retake.textContent()).trim(),'Retake the starting check',route);
   assert.equal(await retake.getAttribute('class'),'link-button',route+' shows Retake as a link');
  }
 });
 await check('only nested pages show a breadcrumb',async p=>{
  for(const route of ['home','start','learning','settings'])
   {await go(p,route);assert.equal(await p.locator('.breadcrumb').count(),0,route);}
  await go(p,'chapter/values');assert.equal((await p.locator('.breadcrumb').innerText()).replace(/\s+/g,' '),'Chapters / Values & text');
  await p.locator('.breadcrumb a').click();await p.locator('main h1').filter({hasText:'Chapters'}).waitFor();
 });
 // First release: Python only. SQL's code, content, runtime and saved progress stay, hidden from learners.
 for(const width of [1440,390])await check('no SQL anywhere a learner looks; Pip asks which language to learn next at '+width,async p=>{
  const noSQL=async where=>{const text=await p.locator('body').innerText();assert(!/\bSQL\b/.test(text),'SQL shown on '+where+': '+(text.match(/.{0,40}\bSQL\b.{0,40}/)||[''])[0]);};
  for(const route of ['home','start','start/python','learning','chapters','settings','about','projects','notes','playground']){
   await go(p,route);await noSQL('#'+route);
   assert(!/\bSQL\b/.test(await p.title()),'page title of #'+route);
   assert.equal(await p.locator('.language-pill').count(),0,'no language switch on #'+route);
  }
  await go(p,'home');assert.equal((await p.locator('#welcome-title').innerText()).trim(),'Practise writing Python® yourself.');
  // The menu: no language switch, and a way to send feedback.
  if(width===390)await p.locator('[data-action="nav"]').click();
  await p.locator('.platform-tools summary').click();
  const menu=await p.locator('.platform-tools').innerText();assert(!/Change language|\bSQL\b/.test(menu),'menu: '+menu);
  const send=p.locator('.platform-tools a',{hasText:'Send feedback'});assert(await send.isVisible());
  assert.equal(await send.getAttribute('href'),'mailto:fieldworklearn@gmail.com?subject=Fieldwork%20feedback');
  assert.equal(await p.locator('footer a',{hasText:'Feedback'}).getAttribute('href'),'mailto:fieldworklearn@gmail.com');
  // Old SQL addresses land on Python's Get started.
  for(const route of ['start/sql','tracks']){await p.goto(base+'/#'+route);await p.waitForFunction(()=>location.hash==='#start');await p.locator('.python-first').waitFor();await noSQL('#'+route);}
  // Pip's card, in SQL's place, on Get started and My learning.
  for(const route of ['start','learning']){
   await go(p,route);const card=p.locator('.pip-next');
   assert.equal(await card.count(),1,route);assert(await card.isVisible(),route);
   assert.equal((await card.locator('h2').innerText()).trim(),'What should Pip learn next?');
   assert.equal((await card.locator('p').innerText()).trim(),'I only speak Python so far. Which language should I learn next?');
   assert(await card.locator('.pip').count(),'Pip appears');
   const suggest=card.locator('a.button');assert.equal((await suggest.innerText()).trim(),'Suggest a language');
   assert.equal(await suggest.getAttribute('href'),'mailto:fieldworklearn@gmail.com?subject=Language%20suggestion');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll on '+route);
  }
  await p.goto(base+'/privacy.html');await noSQL('the privacy page');
 },width);
 await check('saved SQL progress stays untouched while SQL is hidden',async p=>{
  await go(p,'home');
  await p.evaluate(async()=>{const {freshState}=await import('./engine.js'),{getTrack}=await import('./tracks.js'),{saveProgress}=await import('./progress.js');const s=freshState();s.drafts.sandbox='SELECT title FROM books;';s.diagnostic={finished:true,results:[]};saveProgress(localStorage,getTrack('sql'),s);localStorage.setItem('fieldwork-active-track','sql');});
  const before=await p.evaluate(()=>localStorage.getItem('fieldwork-sql-v2'));assert(before);
  await p.reload();await p.locator('main h1').waitFor();
  for(const route of ['home','start','learning','chapters','settings','playground']){await go(p,route);assert(!/\bSQL\b/.test(await p.locator('body').innerText()),'#'+route);}
  await go(p,'playground');assert.equal(await p.getByRole('textbox',{name:'Python code editor',exact:true}).count(),1,'the Playground is Python');
  assert.equal(await p.evaluate(()=>localStorage.getItem('fieldwork-sql-v2')),before,'SQL progress bytes are unchanged');
 });
 await check('More help & tools is never empty when it can be opened, and opening it causes no policy violations',async p=>{
  const violations=[];p.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))violations.push(m.text());});
  await go(p,'home');
  const ids=await p.evaluate(async()=>{const {getTrack}=await import('./tracks.js');const t=getTrack('python');const pick=type=>t.tasks.find(x=>x.type===type&&!x.check);return {code:pick('code'),debug:pick('debug')};});
  const open=async(id,stage)=>{const s=await p.evaluate(stage=>import('./content.js').then(m=>!!m.STAGES.find(x=>x.id===stage).steps),stage);await go(p,'chapter/'+stage+(s?'/practise':''));await p.locator(`[data-action="exercise"][data-id="${id}"]`).first().click();await p.locator('#question-stage').waitFor();};
  const toolsAfterAttempt=async()=>{
   const tools=p.locator('#activity-tools');if(!await tools.count())return 'none';
   if(await tools.evaluate(e=>e.hidden))return 'hidden';
   await tools.locator('summary').click();
   const content=await tools.evaluate(e=>[...e.children].filter(c=>c.tagName!=='SUMMARY').map(c=>c.innerText.trim()).join(' '));
   assert(content.length>0,'an opened panel has content');
   assert(await tools.locator('button').first().isVisible(),'its tools are visible');
   return 'has content';
  };
  // Quizzes have no tools after a wrong answer, so no control appears.
  await open('v-trace','values');await p.locator('[data-action="choice"][data-value="0"]').click();await p.locator('[data-action="check-choice"]').click();await p.locator('#quiz-feedback').waitFor();
  assert.equal(await toolsAfterAttempt(),'none','prediction');
  await open('l-order','loops');await p.locator('[data-action="check-order"]').click();await p.locator('#quiz-feedback').waitFor();
  assert.equal(await toolsAfterAttempt(),'none','ordering');
  // Code and debug exercises: the panel appears after an attempt and always has its tools.
  for(const task of [ids.code,ids.debug]){
   await open(task.id,task.stage);await p.fill('#code-editor','print("not it")');await p.locator('[data-action="run"]').click();
   await p.locator('#feedback .activity-failed-check, #feedback .activity-error').first().waitFor({timeout:120000});
   assert.equal(await toolsAfterAttempt(),'has content',task.type+' '+task.id);
  }
  assert.deepEqual(violations,[],'no policy violations');
 });
 // Exercise tools: follow the code without checks, an example only when chosen, and Reset code beside Run.
 const openExercise=async(p,id,stage)=>{if(!p.url().startsWith('http'))await go(p,'home');const steps=await p.evaluate(stage=>import('./content.js').then(m=>!!m.STAGES.find(x=>x.id===stage).steps),stage);await go(p,'chapter/'+stage+(steps?'/practise':''));await p.locator(`[data-action="exercise"][data-id="${id}"]`).first().click();await p.locator('#question-stage').waitFor();};
 const failingRun=async(p,code)=>{if(code!==undefined)await p.fill('#code-editor',code);await p.locator('[data-action="run"]').click();await p.locator('#feedback .activity-failed-check, #feedback .activity-error').first().waitFor({timeout:120000});await p.waitForFunction(()=>!document.querySelector('[data-action="stop"]'));};
 const recordRequests=p=>p.evaluate(async()=>{const {IsolatedRunner}=await import('./runner.js');if(window.__requests)return;window.__requests=[];const post=IsolatedRunner.prototype.postMessage;IsolatedRunner.prototype.postMessage=function(request){window.__requests.push({checks:request.checks.length,trace:!!request.trace});return post.call(this,request);};});
 for(const width of [1440,390])await check('Follow the code steps through one line at a time, with values after each line and no checks, at '+width,async p=>{
  const violations=[];p.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))violations.push(m.text());});
  await openExercise(p,'v-rate','values');await recordRequests(p);
  await failingRun(p);
  await p.locator('#activity-tools summary').click();
  // Only the starter code: nothing to step through yet, and nothing runs.
  const before=await p.evaluate(()=>window.__requests.length);
  await p.locator('[data-action="trace"]').click();await p.locator('.stepper').waitFor();
  assert.equal((await p.locator('.stepper p').first().innerText()).trim(),'There’s nothing to step through yet. Write some code in the editor, then select Follow the code step by step.');
  assert.equal(await p.evaluate(()=>window.__requests.length),before,'nothing ran');
  // Comments only: the same.
  await p.fill('#code-editor','# I will work out the share here');await p.locator('[data-action="trace"]').click();
  await p.waitForFunction(()=>document.querySelector('.stepper p')?.textContent.startsWith('There’s nothing to step through yet.'));
  // Real code: a step-through, with no checks sent and the feedback left as it was.
  await p.fill('#code-editor','total = 240\nlate = 60\nshare = late / total');
  const feedback=await p.locator('#feedback').innerText(),coach=await p.locator('#pip-coach').innerText(),summary=await p.locator('#run-summary').innerText();
  await p.locator('[data-action="trace"]').click();await p.locator('.stepper-code').waitFor({timeout:120000});
  assert.deepEqual(await p.evaluate(()=>window.__requests.at(-1)),{checks:0,trace:true},'no checks are sent');
  assert.equal(await p.locator('#feedback').innerText(),feedback,'the check feedback is unchanged');
  assert.equal(await p.locator('#pip-coach').innerText(),coach);assert.equal(await p.locator('#run-summary').innerText(),summary,'no new attempt');
  const state=async()=>({count:(await p.locator('#stepper-count').innerText()).trim(),line:(await p.locator('.stepper-code li.current code').innerText()).trim(),
   values:await p.locator('.stepper .variable-table>div').evaluateAll(rows=>rows.map(r=>r.innerText.replace(/\s+/g,' ').trim()))});
  assert.deepEqual(await state(),{count:'Step 1 of 3',line:'total = 240',values:['total 240 new']});
  assert(await p.locator('[data-action="trace-back"]').isDisabled(),'Back starts disabled');
  await p.locator('[data-action="trace-next"]').click();
  assert.deepEqual(await state(),{count:'Step 2 of 3',line:'late = 60',values:['total 240','late 60 new']});
  await p.locator('[data-action="trace-next"]').click();
  assert.deepEqual(await state(),{count:'Step 3 of 3',line:'share = late / total',values:['total 240','late 60','share 0.25 new']});
  assert(await p.locator('[data-action="trace-next"]').isDisabled(),'Next stops at the last line');
  await p.locator('[data-action="trace-back"]').click();assert.equal((await state()).count,'Step 2 of 3');
  assert.equal(await p.evaluate(()=>document.activeElement?.dataset.action),'trace-back','focus stays on the button');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll');
  await p.locator('[data-action="trace-close"]').click();assert.equal(await p.locator('.stepper').count(),0);
  // A debug exercise: its starter code can be followed; a function that's never called is explained.
  const debug=await p.evaluate(()=>import('./content.js').then(m=>{const t=m.TASKS.find(t=>t.type==='debug'&&!t.check);return {id:t.id,stage:t.stage};}));
  await openExercise(p,debug.id,debug.stage);await failingRun(p);await p.locator('#activity-tools summary').click();
  await p.locator('[data-action="trace"]').click();await p.locator('.stepper-code').waitFor({timeout:120000});
  assert.deepEqual(await p.evaluate(()=>window.__requests.at(-1)),{checks:0,trace:true});
  assert(/doesn’t call it/.test(await p.locator('.stepper').innerText()),'the uncalled function is explained');
  await p.fill('#code-editor',(await p.locator('#code-editor').inputValue()).trimEnd()+'\nprint(is_valid_status("Completed"))');
  await p.locator('[data-action="trace"]').click();await p.waitForFunction(()=>document.querySelector('#stepper-count')&&!/of 1$/.test(document.querySelector('#stepper-count').textContent));
  let inside=false;for(let i=0;i<10&&!inside;i++){inside=/inside is_valid_status\(\)/.test(await p.locator('.stepper-context').first().innerText());if(!inside&&await p.locator('[data-action="trace-next"]').isEnabled())await p.locator('[data-action="trace-next"]').click();else break;}
  assert(inside,'stepping reaches the line inside the function');
  assert.deepEqual(violations,[],'no policy violations');
 },width);
 for(const width of [1440,390])await check('See a worked example shows a similar problem in steps, only when chosen, in an open panel, at '+width,async p=>{
  await openExercise(p,'v-rate','values');await failingRun(p,'total = 240\nlate = 60\nprint(late)');
  await p.locator('#activity-tools summary').click();assert.equal(await p.locator('.solution-box').count(),0,'not shown before it is chosen');
  assert.equal((await p.locator('[data-action="solution"]').innerText()).trim(),'See a worked example');
  await p.locator('[data-action="solution"]').click();assert.equal(await p.locator('.solution-box').count(),0,'still hidden after one attempt');
  await failingRun(p,'total = 240\nlate = 60\nprint(total)');if(!await p.locator('#activity-tools').evaluate(e=>e.open))await p.locator('#activity-tools summary').click();
  assert.equal(await p.locator('.solution-box').count(),0);
  await p.locator('[data-action="solution"]').click();await p.locator('.solution-box').waitFor();
  assert(await p.locator('#activity-tools').evaluate(e=>e.open),'the panel stays open');assert(await p.locator('.solution-box').isVisible());
  assert.equal(await p.evaluate(()=>document.activeElement?.id),'solution-box','focus moves to the example');
  assert.equal(await p.locator('[data-action="solution"]').count(),0,'the link goes once the example is shown');
  const example=await p.locator('.solution-box').innerText();
  assert(example.startsWith('A worked example'),'headed as a worked example');
  assert.equal(await p.locator('.solution-box ol>li').count(),4,'four numbered steps');
  assert(example.includes('Out of 80 clinic appointments, 10 were missed.'),'a similar problem');
  assert(!/percentage = late \/ total \* 100|late \/ total/.test(example),'never the exercise’s own answer');
 },width);
 for(const width of [1440,390])await check('Reset code sits beside Run, says "Code reset" and can be undone, with no dialogs, at '+width,async p=>{
  const dialogs=[];p.on('dialog',d=>{dialogs.push(d.type());d.dismiss();});
  await openExercise(p,'v-rate','values');const starter=await p.locator('#code-editor').inputValue();
  const reset=p.locator('#run-controls [data-action="reset-code"]');assert.equal((await reset.innerText()).trim(),'Reset code');
  const [runBox,resetBox]=[await p.locator('#run-controls [data-action="run"]').boundingBox(),await reset.boundingBox()];
  assert(Math.abs(runBox.y-resetBox.y)<4||resetBox.y>runBox.y,'Reset is beside or just below Run');
  await p.fill('#code-editor','total = 240\nlate = 60\nmy_work = late * 2');await reset.click();
  assert.equal(await p.locator('#code-editor').inputValue(),starter,'the starter code is back');
  assert.equal((await p.locator('#reset-note').innerText()).replace(/\s+/g,' ').trim(),'Code reset. Undo');
  assert.equal(await p.evaluate(()=>document.activeElement?.dataset.action),'undo-reset','focus moves to Undo');
  await p.locator('#reset-note [data-action="undo-reset"]').click();
  assert.equal(await p.locator('#code-editor').inputValue(),'total = 240\nlate = 60\nmy_work = late * 2','Undo brings the code back');
  assert.equal((await p.locator('#reset-note').innerText()).trim(),'Your code is back.');
  await failingRun(p);await p.locator('#activity-tools summary').click();
  assert.equal(await p.locator('#activity-tools [data-action="reset-code"]').count(),0,'Reset has left the More help panel');
  await openExercise(p,'v-trace','values');assert.equal(await p.locator('[data-action="reset-code"]').count(),0,'no Reset on a prediction question');
  assert.deepEqual(dialogs,[],'no browser dialogs');
 },width);
 for(const width of [1440,390])await check('Chapter 2 opens with how its exercises are set up, and ends with its Check step, at '+width,async p=>{
  await go(p,'chapter/decisions');assert.equal(new URL(p.url()).hash,'#chapter/decisions/read');
  assert.deepEqual((await p.locator('.chapter-steps li').allInnerTexts()).map(t=>t.replace(/\d/g,'').trim()),['Read','Try','Practise','Check'],'four steps, Check last');
  assert.equal((await p.locator('#read-title').innerText()).trim(),'2.1 How the exercises are set up');
  await p.locator('[data-action="snippet-run"]').click();await p.locator('.snippet-output .console-output').waitFor({timeout:120000});
  assert.equal((await p.locator('.snippet-output .console-output').innerText()).trim(),'120\n180');
  await go(p,'chapter/decisions/read/3');assert.equal((await p.locator('#read-title').innerText()).trim(),'2.3 Choosing what runs');
  // Its example can be changed in place: age 4 runs the first ticket line.
  await p.fill('#snippet-read-3',(await p.locator('#snippet-read-3').inputValue()).replace('age = 12','age = 4'));
  await p.locator('[data-snippet="read-3"] [data-action="snippet-run"]').click();await p.locator('.snippet-output .console-output').waitFor({timeout:120000});
  assert.equal((await p.locator('.snippet-output .console-output').innerText()).trim(),'free');
  await go(p,'chapter/decisions/try');await p.fill('#snippet-try-0','def in_minutes(hours):\n    return hours * 60\n\nprint(in_minutes(5))\nprint(in_minutes(3))');
  await p.locator('[data-snippet="try-0"] [data-action="snippet-run"]').click();
  await p.waitForFunction(()=>document.querySelector('#try-response-0').innerText.includes('handed back 300'),null,{timeout:120000});
  await go(p,'chapter/decisions/practise');const next=p.locator('.step-nav a');
  assert.equal((await next.innerText()).trim(),'Continue to Check','Practise leads on to Check');
  assert.equal(await next.getAttribute('href'),'#chapter/decisions/check');
  await go(p,'chapter/decisions/check');assert.equal(await p.locator('.exercise-card').count(),3);
  assert(!(await p.locator('.chapter-steps').innerText()).includes('New'),'a new learner sees no New marker');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await nothingSaved(p),null,'Read and Try save nothing');
  if(width===390)await shot(p,'chapter-2-read-390');
 },width);
 for(const width of [1440,390])await check('a learner who finished Chapter 2 before its Check step existed sees it marked New, and the chapter stays finished, at '+width,async p=>{
  await go(p,'home');
  const before=await p.evaluate(async()=>{const {freshState,statsFor,recommendedStage}=await import('./engine.js'),{getTrack}=await import('./tracks.js'),{saveProgress}=await import('./progress.js');
   const track=getTrack('python'),s=freshState();s.diagnostic={finished:true,results:[]};
   // Every Chapter 2 Practise exercise passed without help, on three days over a week, before the Check exercises were added.
   const days=['2026-12-01','2026-12-04','2026-12-09'];
   s.records=track.tasks.filter(t=>t.stage==='decisions'&&!t.check).map((t,i)=>({taskId:t.id,stage:'decisions',pass:true,assisted:false,at:days[i%3]+'T10:00:00.000Z',confidence:'sure',mode:'practice'}));
   saveProgress(localStorage,track,s);
   const old=track.tasks.filter(t=>!t.added),st=statsFor('decisions',s,old),now=statsFor('decisions',s,track.tasks);
   return {was:{level:st.level,solved:st.solved,total:st.total},is:{level:now.level,solved:now.solved,total:now.total},next:recommendedStage(s,track.stages,track.tasks)};});
  assert.deepEqual(before.is,before.was,'progress, totals and Retained are what they were before the Check step existed');
  assert.equal(before.is.level,'retained');
  assert.notEqual(before.next,'decisions','the recommendation still moves on from Chapter 2');
  await p.reload();await go(p,'chapter/decisions/read');
  const check=p.locator('.chapter-steps li').last();
  assert.equal((await check.innerText()).replace(/\d/g,'').replace(/\s+/g,' ').trim(),'Check New');
  await go(p,'chapter/decisions/check');
  assert((await p.locator('.step-intro').innerText()).includes('These are new since you finished this chapter, so it stays finished while you try them.'));
  assert.equal(await p.locator('.exercise-card').count(),3);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await shot(p,'chapter-2-check-new-'+width);
 },width);
 for(const width of [1440,390])await check('Chapter 3 has six Read screens, two Try screens and a Check step, at '+width,async p=>{
  await go(p,'chapter/loops');assert.equal(new URL(p.url()).hash,'#chapter/loops/read');
  assert.deepEqual((await p.locator('.chapter-steps li').allInnerTexts()).map(t=>t.replace(/\d/g,'').trim()),['Read','Try','Practise','Check'],'four steps, Check last');
  assert.equal((await p.locator('#read-title').innerText()).trim(),'3.1 Doing something for each value');
  await p.locator('[data-action="snippet-run"]').click();await p.locator('.snippet-output .console-output').waitFor({timeout:120000});
  assert.equal((await p.locator('.snippet-output .console-output').innerText()).trim(),'14\n19\n11\nDone');
  await go(p,'chapter/loops/read/6');assert.equal((await p.locator('#read-title').innerText()).trim(),'3.6 Skipping a value');
  await p.locator('[data-action="snippet-run"]').click();await p.locator('.snippet-output .console-output').waitFor({timeout:120000});
  assert.equal((await p.locator('.snippet-output .console-output').innerText()).trim(),'3','0 is a real reading, so only None is skipped');
  await go(p,'chapter/loops/try');await p.fill('#snippet-try-1','for day in range(1, 6):\n    print("Day", day)');
  await p.locator('[data-snippet="try-1"] [data-action="snippet-run"]').click();
  await p.waitForFunction(()=>document.querySelector('#try-response-1').innerText.includes('stop at 6'),null,{timeout:120000});
  await go(p,'chapter/loops/practise');const next=p.locator('.step-nav a');
  assert.equal((await next.innerText()).trim(),'Continue to Check','Practise leads on to Check');
  assert.equal(await next.getAttribute('href'),'#chapter/loops/check');
  await go(p,'chapter/loops/check');assert.equal(await p.locator('.exercise-card').count(),3);
  assert(!(await p.locator('.chapter-steps').innerText()).includes('New'),'a new learner sees no New marker');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await nothingSaved(p),null,'Read and Try save nothing');
  await shot(p,'chapter-3-check-'+width);
 },width);
 await check('the Help dialog describes the logo in the agreed words',async p=>{
  await go(p,'home');await p.locator('[data-action="guide"]').first().click();await p.locator('#guide-dialog .brand-story summary').click();
  assert((await p.locator('#guide-dialog .brand-story').innerText()).includes('The logo is a winding f for Fieldwork, drawn as a path. Its green dot is a stepping stone: the next small step along it.'));
 });
}finally{await writeFile(out+'/results.json',JSON.stringify({candidate_sha256:candidate,browser:name,version:browser.version(),scope:'Synthetic profiles; mobile viewport and keyboard events, not hardware/spoken-reader acceptance.',results},null,2)+'\n');await browser.close();}if(results.some(r=>r.status!=='passed'))process.exitCode=1;
