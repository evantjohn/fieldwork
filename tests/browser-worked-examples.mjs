// Optional development-only QA. Install Playwright separately; never shipped.
// Every worked example, checked in the app's own Python and as learners see it.
// 1. Each program in each example runs through the real worker and prints what it says.
// 2. tests/worked_examples.py runs inside the worker too, so traces, values and comments
//    are confirmed in the app's Python, not only the Python on this machine.
// 3. Each example opens in the app at 390 and 1440 px: no code line wraps or scrolls,
//    and it never shows the exercise's own solution.
// 4. Predictions and ordering offer theirs after a wrong answer; the starting check never does.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
const engines=await import(process.env.FIELDWORK_PLAYWRIGHT_MODULE||'playwright'),name=process.env.FIELDWORK_BROWSER||'chrome';
const browser=await (name==='chrome'?engines.chromium:engines[name]).launch({headless:true,...(name==='chrome'?{channel:'chrome'}:{}),...(process.env.FIELDWORK_BROWSER_PATH?{executablePath:process.env.FIELDWORK_BROWSER_PATH}:{})});
console.log('Browser:',name,'version:',browser.version());
const base=process.env.FIELDWORK_QA_URL||'http://127.0.0.1:8000',out=process.env.FIELDWORK_WORKED_OUTPUT||'/private/tmp/fieldwork-worked-examples';
await mkdir(out,{recursive:true});
const verifier=await readFile(new URL('./worked_examples.py',import.meta.url),'utf8');
const results=[];
async function check(label,work,width=1440){
 const c=await browser.newContext({viewport:{width,height:width===390?844:900}}),p=await c.newPage();p.setDefaultTimeout(15000);
 try{await work(p);results.push({label,status:'passed'});console.log('PASS',label);}
 catch(e){results.push({label,status:'failed',message:e.message});console.log('FAIL',label,e.message.slice(0,800));await p.screenshot({path:out+'/failure-'+results.length+'.png',fullPage:true});}
 finally{await c.close();}
}
async function go(p,route){await p.goto(base+'/#'+route);await p.locator('main h1').waitFor();}
const tasksOf=p=>p.evaluate(()=>import('./content.js').then(m=>({tasks:m.TASKS.filter(t=>t.workedExample),stages:m.STAGES.map(s=>({id:s.id,steps:!!s.steps}))})));
// One run through the real worker, as the app makes it: a fresh isolated runner each time.
const run=(p,code,packages)=>p.evaluate(async ([code,packages])=>{
 const {IsolatedPythonRunner}=await import('./runner.js');
 return new Promise((resolve,reject)=>{
  const runner=new IsolatedPythonRunner(),timer=setTimeout(()=>{runner.terminate();reject(new Error('QA timeout'));},120000);
  runner.onerror=e=>{clearTimeout(timer);runner.terminate();reject(new Error(String(e)));};
  runner.onmessage=async({data})=>{if(data.type==='error'||data.type==='result'){clearTimeout(timer);await runner.terminate();resolve(data);}};
  runner.postMessage({id:1,code,...(packages?.length?{packages}:{})});
 });
},[code,packages]);
const pyString=value=>JSON.stringify(JSON.stringify(value));
// Lines that are only structure, as in STRUCTURE in worked_examples.py: any example of the idea needs them.
const STRUCTURE=/^(try:|else:|finally:|except \w+:|continue|break|pass|return( None| True| False)?|if __name__ == "__main__":|def __init__\(self\):)$/;
const openExercise=async(p,t,stages)=>{
 const steps=stages.find(s=>s.id===t.stage).steps;
 await go(p,'chapter/'+t.stage+(steps?'/practise':''));
 await p.locator(`[data-action="exercise"][data-id="${t.id}"]`).first().click();await p.locator('#question-stage').waitFor();
};
// Shows the example the way a learner reaches it, without running code: every nudge
// opened (which allows the example), or a wrong answer to a question.
async function showExample(p,t){
 if(t.type==='predict'){
  const wrong=t.answer===0?1:0;await p.locator(`.choice[data-value="${wrong}"]`).click();await p.locator('[data-action="check-choice"]').click();
  await p.locator('#quiz-feedback [data-action="quiz-example"]').click();
 }else if(t.type==='parsons'){
  await p.locator('[data-action="check-order"]').click();await p.locator('#quiz-feedback [data-action="quiz-example"]').click();
 }else{
  const hint=p.locator('[data-action="hint"]');while(await hint.isEnabled())await hint.click();
  await p.evaluate(()=>{const tools=document.querySelector('#activity-tools');tools.hidden=false;tools.open=true;});
  await p.locator('[data-action="solution"]').click();
 }
 await p.locator('.worked-example-box').waitFor();
}
try{
 await check('every worked example runs in the app’s own Python, through the real worker',async p=>{
  await go(p,'home');const {tasks}=await tasksOf(p);assert(tasks.length>=21,'batch 1 is in');
  let programs=0,version='';
  for(const t of tasks){
   const harness=`${verifier}\nimport json as _j\n_task=_j.loads(${pyString(t)})\n_ex=_j.loads(${pyString(t.workedExample)})\nprint(_j.dumps({"problems":runtime_problems(_task,_ex),"programs":programs(_task,_ex),"version":sys.version.split()[0]}))`;
   const checked=await run(p,harness,t.packages); // pandas loads only where the exercise needs it
   assert.equal(checked.type,'result',t.id+': '+JSON.stringify(checked));assert.equal(checked.error,null,t.id+': '+checked.error);
   const report=JSON.parse(checked.output.trim().split('\n').at(-1));version=report.version;
   assert.deepEqual(report.problems,[],t.id);
   // Each program a learner could copy, run on its own, as the app would run it.
   for(const program of report.programs){
    if(program.endless)continue; // shown never finishing; the verifier above confirms that with a step limit
    const result=await run(p,program.code,t.packages);programs++;
    assert.equal(result.type,'result',t.id+' '+program.label);
    if(program.error)assert((result.error||'').includes(program.error),`${t.id} ${program.label}: expected ${program.error}, got ${result.error}`);
    else assert.equal(result.error,null,`${t.id} ${program.label}: ${result.error}`);
    if(program.expect!=null)assert.equal(result.output,program.expect,`${t.id} ${program.label}`);
   }
  }
  console.log(`  ${tasks.length} examples and ${programs} programs, in Python ${version}`);
 });
 for(const width of [390,1440])await check('every worked example fits, shows no solution and opens as chosen, at '+width,async p=>{
  await go(p,'home');const {tasks,stages}=await tasksOf(p);
  for(const t of tasks){
   await openExercise(p,t,stages);await showExample(p,t);
   const box=p.locator('.worked-example-box');
   assert.equal(await p.evaluate(()=>document.activeElement?.id),'solution-box',t.id+': focus moves to the example');
   const overflow=await box.evaluate(b=>[...b.querySelectorAll('pre')].filter(pre=>pre.scrollWidth>pre.clientWidth+1).map(pre=>pre.textContent.slice(0,60)));
   assert.deepEqual(overflow,[],t.id+': code lines fit without scrolling');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),t.id+': no sideways page scroll');
   const text=await box.innerText(),own=(t.type==='predict'?t.source:t.type==='parsons'?t.lines.join('\n'):t.solution).split('\n').map(l=>l.trim()).filter(l=>l&&!STRUCTURE.test(l)&&!(t.starter||'').includes(l));
   for(const line of own)assert(!text.includes(line),`${t.id}: shows the exercise’s line "${line}"`);
   const w=t.workedExample,rows=t.type==='predict'?'.trace-rows>li':t.type==='parsons'?'.order-rows>li':'ol>li';
   assert.equal(await box.locator(rows).count(),(w.steps||w.lines).length,t.id+': one row per step');
   await box.screenshot({path:`${out}/${t.id}-${width}.png`});
  }
 },width);
 await check('a wrong prediction offers the worked example beside its hint, and the attempt counts as supported',async p=>{
  await go(p,'home');const {stages}=await tasksOf(p);
  await openExercise(p,{id:'v-trace',stage:'values'},stages);
  await p.locator('.choice[data-value="0"]').click();await p.locator('[data-action="check-choice"]').click();
  const link=p.locator('#quiz-feedback [data-action="quiz-example"]');assert.equal((await link.innerText()).trim(),'See a worked example');
  assert.equal(await p.locator('.worked-example-box').count(),0,'not shown until chosen');
  await link.click();assert.equal(await link.count(),0,'the link goes once the example is shown');
  assert((await p.locator('.trace-rows>li').first().innerText()).startsWith('Line 1'));
  await p.locator('.choice[data-value="2"]').click();assert.equal(await p.locator('.worked-example-box').count(),1,'it stays while you try another answer');
  await p.locator('.choice[data-value="1"]').click();await p.locator('[data-action="check-choice"]').click();await p.locator('#result-stage:not([hidden])').waitFor();
  assert.equal(await p.locator('.worked-example-box').count(),0,'it goes once the answer is right');
  assert((await p.locator('#result-stage').innerText()).includes('This attempt counts as supported'),'the attempt counts as supported');
 });
 await check('a debug example labels the broken version plainly',async p=>{
  await go(p,'home');const {tasks,stages}=await tasksOf(p);const t=tasks.find(x=>x.id==='d-debug');
  await openExercise(p,t,stages);await showExample(p,t);
  assert.equal((await p.locator('.broken-label').innerText()).trim(),'This version has the problem. Step 4 fixes it.');
 });
 await check('the starting check offers no worked examples',async p=>{
  await go(p,'start/python');await p.locator('[data-action="diagnostic"]').click();await p.locator('#question-stage').waitFor();
  assert.equal(await p.locator('#question-stage').getAttribute('data-type'),'predict');
  await p.locator('.choice[data-value="0"]').click();await p.locator('[data-action="check-choice"]').click();await p.locator('#quiz-feedback').waitFor();
  assert.equal(await p.locator('[data-action="quiz-example"]').count(),0,'no link after a wrong answer');
  // Skip to the first code exercise in the starting check: no worked example in its tools either.
  for(let i=0;i<6&&await p.locator('#code-editor').count()===0;i++){await p.locator('[data-action="skip"]').click();await p.locator('#question-stage').waitFor();}
  await p.evaluate(()=>{const tools=document.querySelector('#activity-tools');if(tools){tools.hidden=false;tools.open=true;}});
  assert.equal(await p.locator('[data-action="solution"]').count(),0,'no worked example or solution in its tools');
 });
}finally{
 await browser.close();
 const failed=results.filter(r=>r.status==='failed').length;
 console.log(`worked-examples PASS=${results.length-failed} FAIL=${failed}`);
 if(failed)process.exitCode=1;
}
