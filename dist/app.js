import {createRunner} from './runner.js';
import {TRACKS,getTrack} from './tracks.js';
import {loadProgress,saveProgress,makeBackup,parseBackup,LEGACY_PYTHON_KEY} from './progress.js';
import {SQL_FIXTURE,SQL_TABLES} from './sql-content.js';

import {mascot,homePlan} from './guide.js';
import {activityView} from './activity.js';
import {freshState,dayKey,dayDiff,statsFor,recommendedStage,buildSession} from './engine.js';
const $=s=>document.querySelector(s);
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
import {ICONS as icons} from './icons.js';
const ic=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.spark}</svg>`;
let state,storageOK=true,readBlocked=false,rawRecovery=null,migrationNotice=false;
// Unlisted tracks (SQL for the first release) stay hidden from learners; their progress is never read or changed.
// QA can show them with this separate flag, which holds no progress.
let previewTracks=[];try{previewTracks=(localStorage.getItem('fieldwork-preview-tracks')||'').split(',');}catch{}
const isListed=t=>t.status==='implemented'&&(t.listed!==false||previewTracks.includes(t.id));
const LISTED=TRACKS.filter(isListed),multiLanguage=LISTED.length>1;
const FEEDBACK_EMAIL='fieldworklearn@gmail.com';
const mailto=subject=>`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}`;
let track=getTrack('python');
try{const selected=localStorage.getItem('fieldwork-active-track');if(selected && isListed(getTrack(selected)))track=getTrack(selected);}catch{}
let STAGES=track.stages,TASKS=track.tasks,DIAGNOSTIC=track.diagnostic;
function readProgress(){
 storageOK=true;readBlocked=false;rawRecovery=null;
 try{const loaded=loadProgress(localStorage,track);state=loaded.state;migrationNotice=loaded.migrated;}
 catch{state=freshState();storageOK=false;readBlocked=true;try{rawRecovery=localStorage.getItem(track.progressNamespace)??(track.id==='python'?localStorage.getItem(LEGACY_PYTHON_KEY):null);}catch{}}
}
readProgress();
let active=null,session=null,worker=null,runId=0,runTimer=null,loadTimer=null,busy=false,runTrace=false,navOpen=false;
let feedback=null,traceResult=null,traceIndex=0,submittedCode='',traceCode='',traceError=null,runFollow=false;
let homeInline=false,beginnerSupport=false,resetDraft=null,activityOrigin=null;
function save(){
 if(readBlocked){toast('Existing saved data is kept. Import a valid backup in Settings & backups before saving new progress.');return false;}
 try{saveProgress(localStorage,track,state);storageOK=true;return true;}
 catch{storageOK=false;toast('Progress could not be saved. Export a backup before leaving.');return false;}
}
function activateTrack(id){
 const next=getTrack(id);if(next.status!=='implemented')return toast('This track is still planned.');if(!isListed(next))return;
 if(busy)stopRun(false);
 track=next;STAGES=track.stages;TASKS=track.tasks;DIAGNOSTIC=track.diagnostic;
 active=null;session=null;feedback=null;traceResult=null;readProgress();
 try{localStorage.setItem('fieldwork-active-track',track.id);}catch{}
}
function switchTrack(id){activateTrack(id);if(routeName(location.hash.slice(1))==='learning')learning();else go('learning');}

let toastTimer;
function toast(text){clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4200);}
const routeAliases={today:'learning','my-learning':'learning','get-started':'start',journey:'chapters',lab:'playground',project:'projects',research:'about'};
function routeName(value){return routeAliases[value]||value||'home';}
function go(route){if(busy)stopRun(false);navOpen=false;location.hash=routeName(route);}
function stageOf(id){return STAGES.find(s=>s.id===id);}
function taskOf(id){return TASKS.find(t=>t.id===id);}
const prettyLevel={new:'Not started',practising:'Practising',recalling:'Recalling',retained:'Retained'};
const typeName={code:'Write code',debug:'Debug it',predict:'Predict the output',parsons:'Arrange the code'};
const nav=[
 ['home','home','Home','About Fieldwork'],
 ['learning','book','My learning','Your next practice and reviews'],
 ['chapters','map','Chapters','Browse topics and exercises'],
 ['projects','leaf','Projects','Apply what you learn'],
 ['playground','code','Playground','Experiment with your own code'],
 ['notes','book','Notes','Your explanations and reminders']
];
const utilityNav=[
 ['about','flask','How Fieldwork works','The learning approach'],
 ['settings','settings','Settings & backups','Text size and saved progress']
];
function checkState(){return !state.diagnostic?'new':state.diagnostic.finished?'done':'started';}
function checkAction(){return {new:'Take the starting check',started:'Continue the starting check',done:'Retake the starting check'}[checkState()];}
function checkProgress(){return `You’re on question ${Math.min((state.diagnostic?.results?.length||0)+1,DIAGNOSTIC.length)} of ${DIAGNOSTIC.length}.`;}
function isNewLearner(){return !state.diagnostic?.finished&&!state.records.some(r=>r.mode!=='diagnostic');}
function guideDialog(){return `<dialog id="guide-dialog" aria-labelledby="guide-title"><div class="dialog-heading"><div>${mascot('wave','pip-small')}</div><button class="icon-button" data-action="close-guide" aria-label="Close learning guide">${ic('close')}</button></div><h2 id="guide-title">Find your way around</h2><p class="guide-intro">Home explains what Fieldwork is. Get started shows you how to begin. My learning shows your next practice, saved work and reviews.</p><div class="guide-nav-list">${nav.map(([id,icon,label,description])=>`<a href="#${id}" data-action="guide-link">${ic(icon)}<span><strong>${label}</strong><small>${description}</small></span>${ic('chevron')}</a>`).join('')}</div><p class="guide-intro">Projects help you apply the building blocks. Playground experiments are separate from checked exercise progress. Notes you add after an exercise appear in Notes too.</p><p class="guide-links"><a href="#about" data-action="guide-link">How Fieldwork works</a><a href="#settings" data-action="guide-link">${track.title} settings & backups</a></p><details class="brand-story"><summary>Why Fieldwork, Pip and the logo?</summary><p>Fieldwork means learning by doing: investigating real questions and using your skills in projects. Notes are the things you work out along the way.</p><p>Pip nods to Python’s pip package installer, and to a small seed growing into something bigger. His leaf antenna carries that idea. The logo is a winding f for Fieldwork, drawn as a path. Its green dot is a stepping stone: the next small step along it.</p></details><p class="guide-disclosure">Pip’s hints and messages are written in advance. No AI model is connected to Fieldwork.</p><button class="button primary full" data-action="close-guide">Got it ${ic('check')}</button></dialog>`;}
function setReadingSize(value){
 state.settings.textSize=value==='large'?'large':'comfortable';save();
 document.documentElement.dataset.textSize=state.settings.textSize;
 document.querySelectorAll('[data-action="text-size"]').forEach(b=>b.setAttribute('aria-pressed',state.settings.textSize==='large'));
 document.querySelectorAll('[data-action="reading-size"]').forEach(b=>{const selected=b.dataset.value===state.settings.textSize;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',selected);});
}
function shell(content,route,crumbs=null){
 route=routeName(route);
 const entry=route==='home'||route==='start';
 document.body.classList.remove('is-focused');
 const navLink=([id,icon,label,description])=>`<a class="nav-item ${route===id?'active':''}" href="#${id}" ${route===id?'aria-current="page"':''}>${ic(icon)}<span><strong>${label}</strong><small>${description}</small></span></a>`;
 const platformLinks=[['home','Home'],['start','Get started'],['learning','My learning']].map(([id,title])=>`<a class="nav-item ${route===id?'active':''}" href="#${id}" ${route===id?'aria-current="page"':''}><strong>${title}</strong></a>`).join('');
 const tools=`<details class="platform-tools"><summary>Learning tools${ic('chevron','menu-chevron')}</summary><div>${nav.filter(n=>!['home','learning'].includes(n[0])).map(navLink).join('')}${utilityNav.map(navLink).join('')}${multiLanguage?'<a class="nav-item" href="#tracks">Change language</a>':''}<a class="nav-item" href="${mailto('Fieldwork feedback')}"><span><strong>Send feedback</strong></span></a></div></details>`;
 const pageTitle=[...nav,...utilityNav].find(n=>n[0]===route)?.[2]||(route==='tracks'?'Languages':route==='start'?'Get started':'Home');
 $('#app').innerHTML=`<aside id="main-navigation" class="sidebar platform-navigation ${navOpen?'open':''}">
 <a class="brand" href="#home" aria-label="Fieldwork Home"><img src="./brand-mark.svg" alt="" width="42" height="42"><span>Fieldwork</span></a>
 ${entry||!multiLanguage?'':`<a class="language-pill" href="#tracks" aria-label="${track.title}: change language"><div><strong>${track.title}</strong><span>Change language</span></div></a>`}
 <nav aria-label="Main navigation">${platformLinks}</nav>
 <div class="sidebar-bottom"><button class="pip-help" data-action="guide">${mascot('wave','pip-tiny')}<span><strong>Help</strong><small>Find your way around</small></span></button>${tools}</div></aside>
 <div class="mobile-top"><a href="#home" class="mobile-brand"><img src="./brand-mark.svg" width="32" height="32" alt=""> Fieldwork</a><button class="icon-button" data-action="nav" aria-label="Toggle navigation" aria-controls="main-navigation" aria-expanded="${navOpen}">${ic(navOpen?'close':'menu')}</button></div>
 <div class="page"><header class="topbar">${crumbs?`<nav class="breadcrumb" aria-label="Breadcrumb"><a href="${crumbs[0][0]}">${crumbs[0][1]}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(crumbs[1])}</span></nav>`:'<div></div>'}<div class="topbar-actions"><button class="text-button reading-toggle" aria-label="Larger text" data-action="text-size" aria-pressed="${state.settings.textSize==='large'}"><span aria-hidden="true" class="aa-icon">Aa</span><span>Larger text</span></button></div></header>
 <main id="main" tabindex="-1">${!storageOK?'<div class="notice">Progress can’t be read or saved in this browser. Nothing already saved has been changed. Go to Settings & backups to download your saved data or import a backup.</div>':''}${content}</main><footer><span>Fieldwork</span><span class="footer-links"><a href="./privacy.html">Privacy</a><a href="./licenses.html">Licences</a><a href="mailto:fieldworklearn@gmail.com">Feedback</a></span></footer></div>${guideDialog()}`;
 setPageTitle(route==='home'?null:$('main h1')?.textContent);
 syncNavigation();
 document.documentElement.dataset.textSize=state.settings.textSize||'comfortable';
}
// The mobile drawer overlays the page: keep covered controls out of its focus path.
const mobileNavigation=matchMedia('(max-width:760px)');
function syncNavigation(){
 const mobile=mobileNavigation.matches,open=mobile&&navOpen;
 const sidebar=$('.sidebar'),toggle=$('[data-action="nav"]');
 if(sidebar){sidebar.inert=mobile&&!open;sidebar.classList.toggle('open',open);}
 if($('.page'))$('.page').inert=open;
 if($('.mobile-brand'))$('.mobile-brand').inert=open;
 document.body.classList.toggle('menu-open',open);
 toggle?.setAttribute('aria-expanded',String(open));
 if(toggle)toggle.innerHTML=ic(open?'close':'menu');
}
function setNavigation(open){
 navOpen=open;syncNavigation();
 if(open)($('.sidebar .language-pill')||$('.sidebar nav a'))?.focus();
 else $('[data-action="nav"]')?.focus();
}
// CSS may blur a now-hidden navigation control before matchMedia's event runs.
// Remember navigation focus, clearing it when focus or pointer intent moves away.
let navigationFocus=null;
const navigationTarget=el=>el?.closest('.sidebar')?'sidebar':el?.closest('[data-action="nav"]')?'toggle':null;
document.addEventListener('focusin',e=>{if(e.target!==document.body&&e.target!==document.documentElement)navigationFocus=navigationTarget(e.target);});
document.addEventListener('pointerdown',e=>{navigationFocus=navigationTarget(e.target);});
mobileNavigation.addEventListener('change',()=>{
 const inSidebar=!!document.activeElement?.closest('.sidebar')||navigationFocus==='sidebar';
 const onToggle=document.activeElement?.dataset.action==='nav'||navigationFocus==='toggle';
 navOpen=false;syncNavigation();
 if(mobileNavigation.matches&&inSidebar)$('[data-action="nav"]')?.focus();
 else if(!mobileNavigation.matches&&onToggle)($('.sidebar .language-pill')||$('.sidebar nav a'))?.focus();
});
document.addEventListener('keydown',e=>{
 const tools=$('.platform-tools[open]');if(e.key==='Escape'&&tools&&!navOpen){e.preventDefault();tools.open=false;tools.querySelector('summary').focus();return;}
 if(!navOpen||!mobileNavigation.matches)return;
 if(e.key==='Escape'){e.preventDefault();setNavigation(false);return;}
 if(e.key!=='Tab')return;
 const controls=[...document.querySelectorAll('.sidebar a,.sidebar button,.sidebar summary,[data-action="nav"]')].filter(el=>!el.disabled&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
 const index=controls.indexOf(document.activeElement);
 e.preventDefault();controls[(index+(e.shiftKey?-1:1)+controls.length)%controls.length]?.focus();
});
function statBox(value,label,icon){return `<div class="stat">${ic(icon)}<div><strong>${esc(value)}</strong><span>${label}</span></div></div>`;}
function hasSavedLearning(value){return !!value.diagnostic||value.records.length>0||Object.keys(value.drafts).length>0||Object.keys(value.sessions).length>0||value.journal.length>0||Object.values(value.project).some(Boolean);}
function returningTrack(){
 if(hasSavedLearning(state))return track;
 for(const candidate of LISTED.filter(t=>t.id!==track.id)){
  try{const raw=localStorage.getItem(candidate.progressNamespace);if(raw&&hasSavedLearning(parseBackup(JSON.parse(raw),candidate).state))return candidate;}catch{}
 }
 return null;
}
function welcome(){
 homeInline=false;active=null;session=null;
 const returning=returningTrack();
 shell(`<div class="welcome-page"><section class="welcome-intro" aria-labelledby="welcome-title"><div><h1 id="welcome-title">Practise writing Python<sup class="reg">®</sup> yourself.</h1><p class="welcome-definition">Fieldwork gives you short explanations, small exercises and checks that run your code in the browser. It’s free and needs no account.</p><p>Start from the basics, or take the starting check to find the right chapter.</p><div class="welcome-actions"><a class="button primary" href="#start">Get started</a>${returning?`<button class="button secondary" data-action="continue-learning" data-id="${returning.id}">Continue learning</button><span class="returning-caption">You have saved ${returning.title} work in this browser.</span>`:''}</div></div><div class="welcome-aside"><figure class="welcome-sample"><figcaption>Your first Python exercise: what does this print?</figcaption><pre class="welcome-code"><code>${esc(getTrack('python').tasks.find(t=>t.id==='v-trace').source)}</code></pre></figure><div class="welcome-pip">${mascot('wave','pip-sample')}<p>I’m Pip. Ask me for a hint when you’re stuck.</p></div></div></section><section class="welcome-method" aria-labelledby="method-title"><h2 id="method-title">How practice works</h2><p>Chapters you’ve worked on come back for review after a gap, so you practise recalling ideas as well as writing them.</p><a class="text-link" href="#about">How Fieldwork works</a></section><section class="welcome-languages"><h2>What you can learn</h2><p><strong>Python:</strong> ${getTrack('python').scope}, from variables and loops to data work with pandas.</p>${isListed(getTrack('sql'))?`<p><strong>SQL:</strong> ${getTrack('sql').scope}, from selecting rows to summaries and simple joins.</p>`:''}</section></div>`,'home');
}
function getStarted(id){
 let selected=LISTED.find(t=>t.id===id);
 if(id&&!selected){history.replaceState(null,'','#start');}
 // First-time visitors start with Python; SQL is offered as a second choice.
 if(!selected&&(!multiLanguage||!returningTrack()))selected=getTrack('python');
 if(selected&&track.id!==selected.id)activateTrack(selected.id);
 if(selected?.id==='python')return pythonFirstStart(selected);
 homeInline=false;active=null;session=null;
 shell(`<div class="start-page ${selected?'has-selection':''}"><div class="page-heading"><h1>Get started</h1><p>Choose a language, then choose how to start.</p></div><div class="start-languages" aria-label="Choose a language">${LISTED.map(t=>`<a href="#start/${t.id}" class="start-language ${selected?.id===t.id?'selected':''}" ${selected?.id===t.id?'aria-current="page"':''}><h2>${t.title}${selected?.id===t.id?`<span>${ic('check')}Selected</span>`:''}</h2><p>${t.id==='python'?'Write programs, solve small problems and work with data.':'Ask questions of tables: select, filter, summarise and join data.'}</p><small>${t.scope}</small></a>`).join('')}</div>${selected?startRoutesHTML(selected):'<p class="start-prompt">Choose Python or SQL to see how to start.</p>'}${multiLanguage?'<p class="start-footnote">You can switch language later. Python and SQL keep separate progress.</p>':''}<a href="#learning" class="text-link">Already started? Open My learning</a></div>`,'start');
}
function continueLearning(){
 const plan=homePlan(state,STAGES,TASKS);
 if(plan.phase==='assessment-resume')return startDiagnostic();
 if(plan.phase==='resume')return startDaily();
 const draft=TASKS.find(t=>typeof state.drafts[t.id]==='string');
 if(draft){session=null;activityOrigin='#learning';openTask(draft.id);activityOrigin='#learning';return;}
 if(typeof state.drafts.sandbox==='string'&&!state.records.length&&!state.diagnostic)return go('playground');
 if(plan.phase==='done'||plan.phase==='assessment')return go('learning');
 return startDaily();
}

// Where a returning learner left off, named by chapter, step and exercise, for My learning.
function exercisePlace(t){const s=stageOf(t.stage),list=TASKS.filter(x=>x.stage===s.id&&(!s.steps||!!x.check===!!t.check));return `Chapter ${chapterNumber(STAGES.indexOf(s))}: ${s.title}${s.steps?`, ${t.check?'Check':'Practise'}`:''}, exercise ${list.indexOf(t)+1} of ${list.length}`;}
function pickUpPlace(){
 const plan=homePlan(state,STAGES,TASKS);
 if(plan.phase==='assessment-resume')return {place:'Starting check',detail:checkProgress()};
 const today=state.sessions[dayKey()];
 if(plan.phase==='resume'){const next=taskOf(plan.queue[0]?.id);return next&&{place:exercisePlace(next),detail:`Today’s practice, exercise ${(today?.completed?.length||0)+1} of ${today?.queue?.length||plan.queue.length}.`};}
 const draft=TASKS.find(t=>typeof state.drafts[t.id]==='string');
 if(draft)return {place:exercisePlace(draft),detail:'Your draft is saved.'};
 if(typeof state.drafts.sandbox==='string'&&!state.records.length&&!state.diagnostic)return {place:'Playground',detail:'Your Playground code is saved.'};
 if(plan.phase==='done'||plan.phase==='assessment'||!state.records.some(r=>r.mode!=='diagnostic'))return null;
 const next=taskOf(buildSession(state,STAGES,TASKS)[0]?.id);return next&&{place:exercisePlace(next),detail:'Today’s practice starts here.'};
}
function pickUpHTML(){const at=hasSavedLearning(state)&&pickUpPlace();return at?`<section class="pick-up" aria-labelledby="pick-up-title"><div><h2 id="pick-up-title">Pick up where you left off</h2><p class="pick-up-place">${esc(at.place)}</p>${at.detail?`<p class="pick-up-detail">${esc(at.detail)}</p>`:''}</div><button class="button primary" data-action="pick-up">Continue</button></section>`:'';}
function getStats(){const r=state.records.filter(r=>r.mode!=='diagnostic');return {solved:new Set(r.filter(r=>r.pass).map(r=>r.taskId)).size,independent:r.filter(r=>r.pass&&!r.assisted&&['code','debug'].includes(taskOf(r.taskId)?.type)).length,days:new Set(r.map(r=>dayKey(r.at))).size,retained:STAGES.filter(s=>statsFor(s.id,state,TASKS).level==='retained').length};}
function learning(){
 homeInline=false;active=null;session=null;
 const due=STAGES.filter(stage=>statsFor(stage.id,state,TASKS).isDue);
 const totals=getStats(),home=homePlan(state,STAGES,TASKS),current=stageOf(home.currentStage);
 const draft=TASKS.find(t=>typeof state.drafts[t.id]==='string');
 const draftResume=!!draft&&!['assessment-resume','resume','done'].includes(home.phase);
 const assessment=!draftResume&&(home.phase==='assessment'||home.phase==='assessment-resume');
 const resuming=home.phase==='resume',finished=home.phase==='done';
 const pickUp=pickUpHTML();
 const nextTitle=draftResume?draft.title:taskOf(home.queue[0]?.id)?.title||current.title;
 const title=draftResume?'Continue your saved exercise':assessment?'Starting check':finished?'Today’s practice is done':resuming?'Continue today’s practice':'Your next practice session';
 const body=draftResume?`Your draft of “${draft.title}” is saved. Open it to carry on.`:assessment?(home.phase==='assessment-resume'?`${checkProgress()} Carry on from where you stopped.`:`Answer ${DIAGNOSTIC.length} questions and you’ll get a chapter to start with. Skip anything you haven’t seen.`):finished?'Come back tomorrow for the next session, or open any chapter now.':resuming?`${home.queue.length} exercise${home.queue.length===1?'':'s'} left in today’s session.`:`Today’s session starts with ${current.title} and includes any chapters due for review.`;
 const cta=draftResume?'Continue your draft':assessment?checkAction():finished?'Browse chapters':resuming?'Continue today’s practice':'Start today’s practice';
 const action=draftResume?'resume-draft':assessment?'diagnostic':finished?'journey':'daily';
 const projectCopy=track.id==='python'?'Apply your Python skills in a small analysis, built through six guided missions.':'Use what you’ve learned in one library-report mission.';
 shell(`<div class="home-page learning-page"><section class="home-intro" aria-labelledby="home-title"><div><h1 id="home-title">My learning</h1><p>Your saved ${track.title} progress, what to practise next and what’s due for review.</p><p class="track-summary"><span>${track.scope}</span></p></div><div class="pip-welcome ${assessment||finished?'no-caption':''}">${assessment||finished?'':`<div class="pip-introduction"><strong>Up next:</strong> <span>${esc(nextTitle)}</span></div>`}${mascot(finished?'celebrate':'wave','pip-hero')}</div></section>
 ${pickUp}${!(pickUp&&(draftResume||resuming))?`<section class="focus-card home-next ${finished?'is-finished':''}" aria-labelledby="next-step-title"><div class="focus-copy"><h2 id="next-step-title">${title}</h2><p>${body}</p><div class="focus-meta">${assessment?`<span>${ic('clock')}About ${track.id==='python'?'10 to 15':'5 to 10'} minutes</span>${home.phase==='assessment-resume'?'':`<span>${ic('code')}${DIAGNOSTIC.length} questions</span>`}`:finished?`<span>${ic('check')}Next session tomorrow</span>`:resuming?'':`<span>${ic('clock')}About ${state.settings.minutes} minutes</span><span>${ic('code')}${home.queue.length} exercise${home.queue.length===1?'':'s'}</span>`}</div><div class="focus-actions"><button class="button ${pickUp?'secondary':'primary'} main-cta" data-action="${action}">${cta}</button>${assessment?'<button class="link-button quiet-link" data-action="basics">New to coding? Start with the basics</button>':finished?'<button class="link-button quiet-link" data-action="daily">Practise a little more</button>':''}</div>${assessment||finished?'':'<p class="focus-reassurance">Your code saves as you type.</p>'}</div>
 <div class="home-context">${assessment?`<strong>After the check</strong><p>You’ll get a recommended chapter, and My learning will suggest a short session each day.</p><a class="text-link" href="#chapters">Preview ${track.title} chapters</a>`:finished?`<strong>Your notes</strong><p>Notes you add after exercises are kept in Notes.</p><a class="text-link" href="#notes">Read your notes</a>`:`<strong>Your current topic</strong><p>${current.title}</p><a class="text-link" href="#chapter/${current.id}">Read the chapter</a>${!resuming?`<details class="home-session-length"><summary>Session length: ${state.settings.minutes} minutes</summary><p>5, 15 or 25 minutes gives you 2, 4 or 6 exercises. There’s no timer.</p><div class="time-options" aria-label="Daily session length">${[5,15,25].map(n=>`<button data-action="minutes" data-value="${n}" aria-pressed="${state.settings.minutes===n}" class="${state.settings.minutes===n?'selected':''}">${n} min</button>`).join('')}</div></details>`:''}`}</div></section>`:''}
 <p class="home-trust"><span>Your progress is saved in this browser.</span><a href="#settings">Back up ${track.title} progress</a></p>
 ${!assessment&&!finished?`<details class="session-preview"><summary>What’s in this session?</summary><ol>${home.queue.map(item=>`<li><span>${esc(taskOf(item.id).title)}</span><small>${item.reason==='Spaced recall'?'Review':esc(stageOf(taskOf(item.id).stage).title)}</small></li>`).join('')}</ol></details>`:''}
 <section class="learning-reviews"><h2>Due for review</h2>${due.length?`<p>Today’s session includes these chapters.</p><ul>${due.map(stage=>`<li><a href="#chapter/${stage.id}">${esc(stage.title)}</a></li>`).join('')}</ul>`:'<p>Nothing is due yet. Chapters you’ve practised appear here when it’s time to review them.</p>'}</section>
 <section class="home-map" aria-labelledby="home-map-title"><h2 id="home-map-title">More ways to practise</h2><ul class="home-flow"><li>${ic('map')}<div><h3><a href="#chapters">Chapters</a></h3><p>Browse ${track.title} chapters and pick any exercise.</p></div></li><li>${ic('leaf')}<div><h3><a href="#projects">Projects</a></h3><p>${projectCopy}</p></div></li></ul><p class="home-tools">For your own experiments, open the <a href="#playground">Playground</a>. Keep explanations and useful mistakes in <a href="#notes">Notes</a>.</p></section>
 ${totals.days?`<p class="progress-line">${totals.solved} exercise${totals.solved===1?'':'s'} done in ${totals.days} day${totals.days===1?'':'s'} of practice${totals.retained?`, and ${totals.retained} topic${totals.retained===1?'':'s'} retained`:''}.</p>`:''}${pipNextHTML()}</div>`,'learning');

}

function startRoutesHTML(selected){return `<section class="start-routes" aria-labelledby="start-route-title"><h2 id="start-route-title">Two ways to start ${selected.title}</h2><div><article><h3>Start from the basics</h3><p>${STAGES[0]?.steps?'Start with Chapter 0: what a program is, how to run one and how to read an error message.':'Open the first exercise with its chapter explanation and example already showing.'}</p><button class="button ${checkState()==='done'?'secondary':'primary'}" data-action="basics">Start ${selected.title} basics</button></article>${selected.diagnostic.length?`<article><h3>Starting check</h3><p>The ${selected.diagnostic.length}-question starting check takes about ${selected.id==='python'?'10 to 15':'5 to 10'} minutes. ${checkState()==='done'?'You’ve taken it, so today’s practice starts from your recommended chapter.':`Skip anything you haven’t seen, and you’ll get a chapter to start with.${checkState()==='started'?' '+checkProgress():''}`}</p>${checkState()==='done'?'<div class="start-route-actions"><button class="button primary" data-action="daily">Start today’s practice</button><button class="link-button" data-action="diagnostic">Retake the starting check</button></div>':`<button class="button secondary" data-action="diagnostic">${checkAction()}</button>`}</article>`:''}</div></section>`;}
function pythonFirstStart(python){
 const sql=getTrack('sql');
 shell(`<div class="start-page has-selection python-first"><div class="page-heading"><h1>Get started</h1><p>${multiLanguage?'Fieldwork starts with Python. SQL is here too if you need it.':'Choose how to start learning Python.'}</p></div><div class="start-languages"><a href="#start/python" class="start-language selected" aria-current="page"><h2>${python.title}<span>${ic('check')}Selected</span></h2><p>Write programs, solve small problems and work with data.</p><small>${python.scope}</small></a></div>${startRoutesHTML(python)}${isListed(sql)?`<section class="start-other" aria-labelledby="start-other-title"><h2 id="start-other-title">Prefer SQL?</h2><p>Ask questions of tables: select, filter, summarise and join data. ${sql.scope}.</p><a class="button secondary" href="#start/sql">Start with SQL</a></section>`:''}${pipNextHTML()}${multiLanguage?'<p class="start-footnote">You can switch language later. Python and SQL keep separate progress.</p>':''}<a href="#learning" class="text-link">Already started? Open My learning</a></div>`,'start');
}
function journey(){
 const current=recommendedStage(state,STAGES,TASKS);
 const done=homePlan(state,STAGES,TASKS).phase==='done';
 shell(`<div class="page-heading"><h1>Chapters</h1><p>Browse ${track.title} chapters and pick any exercise. For a session chosen for you, go to <a href="#learning">My learning</a>.</p></div><section class="journey-recommendation">${mascot('calm','pip-small')}<div><strong>${done?'Today’s practice is done':isNewLearner()?(checkState()==='started'?'Your starting check is saved':'Not sure where to begin?'):'You don’t have to choose your own exercises'}</strong><p>${done?'Open any chapter below, or come back tomorrow for the next session.':isNewLearner()?(checkState()==='started'?checkProgress():'The starting check recommends a chapter to start with.'):'My learning puts your next exercises and reviews together.'}</p></div><button class="button primary" data-action="${done?'today':isNewLearner()?'diagnostic':'daily'}">${done?'Back to My learning':isNewLearner()?checkAction():'Start today’s practice'}</button></section><div class="journey-legend"><span><i class="legend-dot new"></i>Not started</span><span><i class="legend-dot practising"></i>Practising</span><span><i class="legend-dot recalling"></i>Recalling</span><span><i class="legend-dot retained"></i>Retained</span></div><details class="progress-explainer"><summary>How completion and recall differ</summary><p>Completed means the exercise checks passed, with or without help. Recalling means two different coding exercises passed without help, on two different days. Retained needs three exercises on three days, at least seven days apart.</p></details><div class="chapter-list">${STAGES.map((s,i)=>{const st=statsFor(s.id,state,TASKS),first=i===0||STAGES[i-1].tag!==s.tag,last=i===STAGES.length-1||STAGES[i+1].tag!==s.tag;return `${first?`<section class="chapter-group"><h2 class="chapter-group-title">${s.tag}</h2><ol class="chapter-rows">`:''}<li class="chapter-row ${current===s.id?'recommended':''}"><span class="chapter-row-number" aria-hidden="true">${chapterNumber(i)}</span><div class="chapter-row-copy"><a class="chapter-row-link" href="#chapter/${s.id}">${s.title}</a>${current===s.id?'<span class="chapter-row-next">Your next chapter</span>':''}<p>${s.description}</p></div><div class="chapter-row-meta"><span>${st.solved} of ${st.total} completed</span><span class="status-tag ${st.level}">${prettyLevel[st.level]}</span>${st.due?`<span>${st.isDue?'Due for review':'Next review: '+formatDay(st.due)}</span>`:''}</div></li>${last?'</ol></section>':''}`}).join('')}</div>${multiLanguage?`<div class="future-card"><div>${ic('flag')}<h2>Practise another language</h2><p>Python and SQL keep separate progress, so you can switch at any time.</p><a class="button secondary" href="#tracks">Choose a language</a></div></div>`:''}`,'journey');
}
function formatDay(d){return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'Europe/London'}).format(new Date(d+'T12:00:00Z'));}
function chapter(id,step,screen){const s=stageOf(id);if(!s){history.replaceState(null,'','#chapters');return journey();}if(s.steps)return stepsChapter(s,step,screen);const st=statsFor(id,state,TASKS);
 const chapterTasks=TASKS.filter(t=>t.stage===id);const passed=new Set(state.records.filter(r=>r.pass&&r.mode!=='diagnostic').map(r=>r.taskId));const next=chapterTasks.find(t=>!passed.has(t.id))||chapterTasks.find(t=>['code','debug'].includes(t.type))||chapterTasks[0];
 shell(`<div class="back-row"><button class="text-button" data-action="pin" data-id="${id}">${state.pin===id?'Use automatic recommendations':'Focus daily practice on this chapter'}</button></div><div class="page-heading compact"><h1>${s.title}</h1><p>${s.description}</p></div><section class="lesson-grid"><div class="lesson-copy"><span class="small-label">The idea</span><p>${s.lesson}</p><div class="goal-box">${ic('flag')}<div><strong>You’re working toward</strong><p>${s.goal}</p></div></div></div><div class="worked-example"><div class="editor-title"><span>A small worked example</span><button class="text-button" data-action="example" data-id="${id}">Try in Playground</button></div><pre><code>${esc(s.example)}</code></pre></div></section><section class="chapter-start">${mascot('calm','pip-small')}<div><h2>${esc(next.title)}</h2><p>The idea and worked example above stay here while you work.</p></div><button class="button primary" data-action="exercise" data-id="${next.id}">Start this exercise</button></section><div class="section-heading"><h2>Learn it by doing it</h2><span class="muted">${st.solved} of ${st.total} completed</span></div><div class="exercise-grid">${TASKS.filter(t=>t.stage===id).map((t,i)=>{const rows=state.records.filter(r=>r.taskId===t.id&&r.mode!=='diagnostic'),last=rows.at(-1);return `<button class="exercise-card" data-action="exercise" data-id="${t.id}"><div class="exercise-top"><span class="type-tag">${typeName[t.type]}</span><span class="exercise-status ${last?.pass?'done':''}">${last?.pass?ic('check'):i+1}</span></div><h3>${t.title}</h3><p>${esc(t.prompt.slice(0,125))}${t.prompt.length>125?'…':''}</p><div class="exercise-bottom">${t.project?'<span class="green">Project bridge</span>':`<span>${last?last.pass?(last.assisted?'Completed with support':'Independent attempt passed'):'Ready for another try':'Ready when you are'}</span>`}</div></button>`}).join('')}</div><p class="chapter-connections">Apply this topic in <a href="#projects">Projects</a>, or experiment in the <a href="#playground">Playground</a>.</p><div class="notice subtle">Completed counts exercises whose checks passed, with or without help. Retained needs three different coding exercises passed without help, on three days, at least seven days apart.</div>`,'journey',[['#chapters','Chapters'],s.title]);}
function startDiagnostic(){if(!state.diagnostic||state.diagnostic.finished)state.diagnostic={finished:false,results:[],at:new Date().toISOString()};save();const index=Math.min(state.diagnostic.results.length,DIAGNOSTIC.length-1);session={kind:'diagnostic',queue:DIAGNOSTIC.map(id=>({id,reason:'Starting check'})),index,results:state.records.filter(r=>r.mode==='diagnostic'&&r.at>=state.diagnostic.at)};openTask(session.queue[index].id);}
// A new learner whose chapter is Chapter 0 (no saved practice yet) gets its Read step from daily practice,
// not its Check exercises. Reading itself isn't saved, so the storage schema is unchanged.
function needsChapterZero(){const first=STAGES[0];return !!first?.steps&&recommendedStage(state,STAGES,TASKS)===first.id&&!state.records.some(r=>r.mode!=='diagnostic');}
function startDaily(){if(needsChapterZero()){session=null;return go(`chapter/${STAGES[0].id}/read`);}const today=dayKey();const previous=state.sessions[today];let queue=previous?.queue?.filter(x=>taskOf(x.id)&&!previous.completed?.includes(x.id));
 if(queue?.length&&!previous.finished){session={kind:'daily',queue,index:0,results:[]};return openTask(queue[0].id);}
 if(!queue?.length||previous.finished)queue=buildSession(state,STAGES,TASKS);
 if(!queue.length){toast('There’s nothing new to practise today. Open any chapter to try an exercise again.');return go('journey');}
 state.sessions[today]={queue,finished:false,completed:[]};save();session={kind:'daily',queue,index:0,results:[]};openTask(queue[0].id);
}
function createAttempt(t){const id=t.id;return {id,attempts:0,assisted:!!state.draftSupport[id],hintCount:0,confidence:null,passed:false,choice:null,order:t.type==='parsons'?t.lines.map((_,i)=>i).sort((a,b)=>((a*13+7)%t.lines.length)-((b*13+7)%t.lines.length)):null,startedAt:Date.now(),solutionShown:false,firstOutcome:null};}
function openTask(id){if(location.hash!=='#practice')activityOrigin=location.hash.startsWith('#start')?location.hash:location.hash==='#learning'?'#learning':null;homeInline=false;const t=taskOf(id);if(!t)return;if(busy)stopRun(false);feedback=null;traceResult=null;active=createAttempt(t);
 if(t.type==='parsons'&&active.order.every((v,i)=>v===i))active.order.reverse();
 if(location.hash==='#practice'){renderPractice();$('#main')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}else location.hash='practice';}
function runControls(){const resettable=active&&['code','debug'].includes(taskOf(active.id)?.type);return `<button class="button run-button" data-action="run" ${busy?'disabled':''}>${ic('play')}<span data-run-label>${busy?'Preparing…':'Run & check'}</span><kbd>⌘ ↵</kbd></button>${busy?`<button class="button secondary" data-action="stop">${ic('stop')}Stop</button>`:resettable?`<button class="button secondary reset-button" data-action="reset-code">${ic('refresh')}Reset code</button>`:''}`;}
// After a reset the starter code is back; the previous code stays one click away.
function showResetNote(undone){$('#reset-note')?.remove();const anchor=$('#run-controls');if(!anchor)return;anchor.insertAdjacentHTML('afterend',undone?'<p class="reset-note" id="reset-note" role="status">Your code is back.</p>':'<p class="reset-note" id="reset-note" role="status">Code reset. <button class="text-button" data-action="undo-reset">Undo</button></p>');}
function completionLabel(){
 const last=session&&session.index===session.queue.length-1;
 return homeInline&&!session?'Save attempt & return Home':session?.kind==='diagnostic'?(last?'See your recommended chapter':'Next question'):session?(last?'Finish today’s session':'Next exercise'):'Save & return to chapter';
}
function activityShell(content){
 if(homeInline){$('#home-workspace').innerHTML='<p class="home-practice-label">'+(session?'Continue your saved daily practice':'Try a '+track.title+' exercise. It’s saved as chapter practice.')+'</p>'+content.replaceAll('<h1>','<h2>').replaceAll('</h1>','</h2>');return;}
 const t=taskOf(active.id);
 const back=session?'#learning':activityOrigin||chapterReturn(t);
 const exitLabel=session?'Exit to My learning':activityOrigin?.startsWith('#start')?'Back to Get started':activityOrigin==='#learning'?'Back to My learning':'Back to chapter';
 const label=session?`${session.kind==='diagnostic'?'starting check':'daily practice'}, ${session.index+1} of ${session.queue.length}`:'exercise';
 const percent=session?session.index/session.queue.length*100:0;
 $('#app').innerHTML=`<div class="activity-page"><header class="activity-header"><a href="${back}" class="activity-exit" aria-label="${exitLabel}">${ic('close')}<span>${exitLabel}</span></a><div class="activity-position"><span>${track.title} ${label}</span>${session?`<div class="activity-progress" role="progressbar" aria-label="Questions completed" aria-valuemin="0" aria-valuemax="${session.queue.length}" aria-valuenow="${session.index}"><span style="width:${percent}%"></span></div>`:''}</div><button class="text-button reading-toggle" data-action="text-size" aria-label="Larger text" aria-pressed="${state.settings.textSize==='large'}"><span class="aa-icon" aria-hidden="true">Aa</span><span>Larger text</span></button></header><main id="main" tabindex="-1">${!storageOK?'<div class="notice">Progress can’t be read or saved in this browser. Nothing already saved has been changed. Go to Settings & backups to download your saved data or import a backup.</div>':''}${content}</main></div>`;
 setPageTitle($('#question-stage h1')?.textContent);
 document.body.classList.remove('menu-open');
 document.body.classList.add('is-focused');
 document.documentElement.dataset.textSize=state.settings.textSize||'comfortable';
}
function activityToolsHTML(t,s){
 // Check exercises have no help, and quizzes have no tools: never show an empty panel.
 if(t.check||!['code','debug'].includes(t.type))return '';
 return `<details class="activity-tools" id="activity-tools" ${active.attempts||active.solutionShown?'':'hidden'} ${active.solutionShown?'open':''}><summary>More help & tools</summary><div class="activity-tool-buttons">${track.supportsTrace?`<button class="text-button" data-action="trace">${ic('map')}Follow the code step by step</button>`:''}${active.solutionShown||session?.kind==='diagnostic'?'':`<button class="text-button" data-action="solution">${t.workedExample?'See a worked example':'Study an example solution'}</button>`}</div>${active.solutionShown?(t.workedExample?workedExampleHTML(t.workedExample,t):`<div class="solution-box" id="solution-box" tabindex="-1"><strong>An example to study</strong><pre>${esc(t.solution)}</pre><p>Try writing it again on another day, without looking.</p></div>`):''}</details>`;
}
// A worked example: a similar problem, never the exercise's own answer. Code and debug
// exercises get numbered steps, predictions a line-by-line trace, ordering questions the
// lines in order with why. Shapes and rules: the fieldwork-lesson skill.
// Chapter 2's "How the exercises are set up" screen explains functions and return first.
const WORKED_BRIDGE='In the exercise, hand the answer back with `return` instead of printing it.';
function pyValue(v,top=true){
 if(v===null)return 'None';if(v===true)return 'True';if(v===false)return 'False';
 if(typeof v==='string')return top?`"${v}"`:`'${v}'`;
 if(Array.isArray(v))return '['+v.map(x=>pyValue(x,false)).join(', ')+']';
 if(typeof v==='object')return '{'+Object.entries(v).map(([k,x])=>`'${k}': ${pyValue(x,false)}`).join(', ')+'}';
 return String(v);
}
function listWords(items){return items.length<2?items.join(''):items.slice(0,-1).join(', ')+' and '+items.at(-1);}
// fix is the step where the problem stops (1-based); the curriculum check confirms it.
function brokenLabel(steps,i){
 const fix=steps[i].fix||i+2;
 return 'This version has the problem. '+(fix===i+2?'The next step fixes it.':`Step ${fix} fixes it.`);
}
function workedExampleHTML(w,t){
 let body;
 if(t.type==='predict')body=`<pre class="numbered-code">${w.source.split('\n').map(line=>`<span>${esc(line)}</span>`).join('')}</pre><ol class="trace-rows">${w.steps.map(s=>{
   const values=Object.entries(s.values||{}).map(([k,v])=>`<code>${esc(k)}</code> is <code>${esc(s.shown?.[k]??pyValue(v))}</code>`);
   const after=[values.length?`Now ${listWords(values)}.`:'',s.prints!=null?`Prints <code>${esc(s.prints)}</code>.`:'',s.error?`Stops with <code>${esc(s.error)}</code>.`:''].filter(Boolean).join(' ');
   return `<li><strong>Line ${s.line}</strong><span>${inline(s.text)}</span>${after?`<span class="trace-after">${after}</span>`:''}</li>`;}).join('')}</ol>`;
 else if(t.type==='parsons')body=`<ol class="order-rows">${w.lines.map(([line,why])=>`<li><pre>${esc(line)}</pre><p>${inline(why)}</p></li>`).join('')}</ol>${(w.swappable||[]).map(([a,b])=>`<p>Lines ${a+1} and ${b+1} could swap: neither uses the other.</p>`).join('')}`;
 else body=`<ol>${w.steps.map((s,i)=>`<li><p>${inline(s.text)}</p>${s.broken?`<p class="broken-label">${brokenLabel(w.steps,i)}</p>`:''}${s.code?`<pre>${esc(s.code)}</pre>`:''}</li>`).join('')}</ol>`;
 return `<div class="solution-box worked-example-box" id="solution-box" tabindex="-1"><strong>A worked example</strong><p>${inline(w.problem)}</p>${body}<p>${inline(w.close)}</p>${w.bridge?`<p>${inline(WORKED_BRIDGE)}</p>`:''}</div>`;
}
// Predictions and ordering questions offer theirs after a wrong answer, beside the hint. Never in the starting check.
function quizExampleOffered(t){return !!t.workedExample&&session?.kind!=='diagnostic';}
function quizExampleHTML(){const t=taskOf(active.id);return active.exampleShown&&!active.passed&&quizExampleOffered(t)?workedExampleHTML(t.workedExample,t):'';}
function activityResultHTML(){
 const t=taskOf(active.id),diagnostic=session?.kind==='diagnostic';
 const explanation=t.explanation||feedback?.message||'Your code passed every check.';
 const review=t.type==='predict'?`<pre>${esc(t.source)}</pre>`:t.type==='parsons'?`<pre>${esc(active.order.map(i=>t.lines[i]).join('\n'))}</pre>`:`<pre>${esc(state.drafts[t.id]??t.starter)}</pre>`;
 return `<div class="activity-result-intro">${mascot('celebrate','pip-result')}<div><${homeInline?'h2':'h1'} id="result-title" tabindex="-1">${diagnostic&&session.index===session.queue.length-1?'That was the last question':t.type==='predict'?'Your prediction is right':t.type==='parsons'?'The order is right':'Your code passes'}</${homeInline?'h2':'h1'}>${['code','debug'].includes(t.type)?`<p class="result-status">${ic('check')}${feedback.checks.length} check${feedback.checks.length===1?'':'s'} passed</p>`:''}</div></div><div class="activity-explanation"><p>${esc(explanation)}</p></div>${active.assisted?'<p class="activity-support-note">This attempt counts as supported, so this chapter comes back for review tomorrow.</p>':''}<div id="result-trace-panel"></div><button class="button primary activity-continue" data-action="complete">${completionLabel()}</button><details class="activity-review"><summary>Look back at this question</summary>${review}${feedback?.output?`<h3>Your printed output</h3><pre>${esc(feedback.output)}</pre>`:''}${feedback?.checks?.length?`<div class="checks">${feedback.checks.map(c=>`<div class="check pass"><span>✓</span><strong>${esc(c.label)}</strong></div>`).join('')}</div>`:''}</details>${!diagnostic?`<details class="activity-reflection"><summary>Add a note (optional)</summary><label for="reflection-text">What made the idea click?</label><textarea name="reflection" autocomplete="off" id="reflection-text" rows="2" placeholder="I noticed that…"></textarea><div class="confidence-options" aria-label="Optional confidence check">${[['unsure','A bit unsure'],['getting-there','Getting there'],['confident','I’ve got this']].map(([value,label])=>`<button data-action="confidence" data-value="${value}" aria-pressed="${active.confidence===value}" class="${active.confidence===value?'selected':''}">${label}</button>`).join('')}</div><small>Your note goes into ${track.title} Notes when you continue.</small></details>`:''}`;
}
function runSummaryHTML(){
 if(!feedback||busy||active?.passed)return '';
 if(feedback.error||feedback.outdated||feedback.checks?.some(c=>!c.pass)){const failed=feedback.checks?.filter(c=>!c.pass).length||0;const what=feedback.error?'Your code stopped with an error.':feedback.outdated?'You changed the code during the run.':`${failed} check${failed===1?'':'s'} failed.`;return `${what} <button class="text-button" data-action="read-feedback">Read the feedback</button>`;}
 return '';
}
// Python errors: the line Python stopped on, the last line of its message, and the full message on request.
function errorLine(error){const found=[...String(error).matchAll(/File "your_code\.py", line (\d+)/g)];return found.length?Number(found.at(-1)[1]):null;}
function errorBlockHTML(error){const last=String(error).trim().split('\n').at(-1),line=errorLine(error);return `<div class="activity-error"><strong>${line?`Error on line ${line}`:'Error'}</strong><p class="error-last">${esc(last)}</p><details><summary>Show full error</summary><pre>${esc(error)}</pre></details></div>`;}
function errorGuidance(error){
 if(track.id==='sql')return 'Compare the table and column names with the fixture above. Change one part of your query, then run it again.';
 if(error.includes('NameError'))return 'Python could not find a name used on this line. Check its spelling and whether it has been assigned a value before this line runs.';
 if(error.includes('SyntaxError'))return 'Python could not read this line. Check the marked position, matching brackets, quotes and any missing colon.';
 if(error.includes('IndentationError'))return 'Check which lines belong inside the same block. Their indentation needs to agree.';
 return 'Read the last line of the error, then compare the indicated line with your code. Your draft is kept; change one thing and try again.';
}
function activityFeedbackHTML(){
 if(homeInline&&!feedback)return '<p class="activity-feedback-note">Run your code to see the checks here. Your draft saves as you type; passing the checks records the exercise.</p>';
 if(feedback?.quiz)return feedback.pass?'':`<div id="quiz-feedback" class="quiz-feedback" tabindex="-1" role="group" aria-labelledby="quiz-feedback-title" aria-describedby="quiz-feedback-hint">${mascot('think','pip-feedback')}<div><strong id="quiz-feedback-title">Not quite</strong><p id="quiz-feedback-hint">${inline(feedback.hint)}</p>${quizExampleOffered(taskOf(active.id))&&!active.exampleShown?'<button class="text-button quiz-example-link" data-action="quiz-example">See a worked example</button>':''}</div></div>`;
 if(!feedback||feedback.loading||active.passed||feedback.message)return '';
 if(feedback.outdated)return '<p class="activity-feedback-note">Select Run & check again to test the code now in your editor.</p>';
 if(feedback.error){if(track.id==='python')return errorBlockHTML(feedback.error);const short=feedback.error.trim().split('\n').at(-1);return `<div class="activity-error"><strong>${esc(short)}</strong><p class="error-guidance">${esc(errorGuidance(short))}</p><details><summary>Show the full error</summary><pre>${esc(feedback.error)}</pre></details></div>`;}
 const failed=feedback.checks?.filter(c=>!c.pass)||[];
 if(!failed.length)return '';
 const first=failed[0],index=feedback.checks.indexOf(first);
 return `<div class="activity-failed-check"><strong>${esc(first.label)}</strong><p>${esc(first.detail)}</p><details><summary>See what this check expects</summary><code>${esc(taskOf(active.id).checks[index]?.expr||JSON.stringify(taskOf(active.id).checks[index]))}</code></details>${feedback?.output?`<details><summary>See your printed output</summary><pre>${esc(feedback.output)}</pre></details>`:''}${failed.length>1?`<small>${failed.length-1} other check${failed.length>2?'s':''} to revisit after this one.</small>`:''}</div>`;
}
function renderPractice(){
 if(!active){history.replaceState(null,'','#learning');return learning();}
 const t=taskOf(active.id),s=stageOf(t.stage),view=activityView(t,active,feedback,busy,track.title);
 const code=state.drafts[t.id]??t.starter??'';
 const title=t.id==='v-trace'?'What will this code print?':t.title;
 const prompt=t.id==='v-trace'?'':t.prompt;
 const fixture=track.id==='sql'?sqlFixtureHTML():'';
 const autoSupport=beginnerSupport;beginnerSupport=false;if(autoSupport)markSupport();
 const concept=`<details class="activity-concept concept-details" ${autoSupport?'open':''}><summary data-action="concept">New to this idea?</summary><p>${esc(s.lesson)}</p><h2>A chapter example</h2><pre class="activity-example"><code>${esc(s.example)}</code></pre><small>${autoSupport?'This attempt counts as supported because the help is open. Try without it another day.':'Opening this help counts this attempt as supported. Try without it another day.'}</small></details>`;
 const answer=t.type==='predict'?`<div class="activity-answer-card"><pre class="activity-example"><code>${esc(t.source)}</code></pre><div class="choice-list" role="group" aria-label="Choose your answer">${t.choices.map((choice,i)=>`<button class="choice ${active.choice===i?'selected':''}" data-action="choice" data-value="${i}" aria-pressed="${active.choice===i}"><span class="choice-letter">${String.fromCharCode(65+i)}</span><span class="choice-text">${esc(choice)}</span><small class="choice-selection" ${active.choice===i?'':'hidden'}>Selected</small></button>`).join('')}</div><button id="check-answer" class="button primary activity-check" data-action="check-choice" ${view.canCheck?'':'disabled'}>Check your answer</button></div>`:t.type==='parsons'?`<div class="activity-answer-card"><p id="order-status" class="sr-only" role="status" aria-live="polite"></p><div class="parsons-list">${active.order.map((n,i)=>`<div class="parsons-row"><span class="line-index">${i+1}</span><code>${esc(t.lines[n])}</code><div><button class="icon-button" data-action="move" data-index="${i}" data-direction="-1" aria-label="Move line ${i+1} up" ${i===0?'disabled':''}>${ic('chevron')}</button><button class="icon-button" data-action="move" data-index="${i}" data-direction="1" aria-label="Move line ${i+1} down" ${i===active.order.length-1?'disabled':''}>${ic('chevron')}</button></div></div>`).join('')}</div><button class="button primary activity-check" data-action="check-order">Check the order</button></div>`:`<div class="activity-code-card" style="--editor-lines:${Math.min(14,Math.max(6,code.split('\n').length))}"><div class="editor-card"><div class="editor-title dark"><span id="exercise-editor-label">${ic('code')}Your ${track.title} ${track.id==='sql'?'query':'code'}</span><button class="text-button" data-action="editor-size" aria-expanded="false" aria-controls="exercise-editor-body">Expand editor</button></div><div class="editor-body" id="exercise-editor-body"><div class="line-numbers" aria-hidden="true">${code.split('\n').map((_,i)=>i+1).join('\n')}</div><textarea name="code" id="code-editor" aria-describedby="editor-shortcuts" maxlength="50000" aria-labelledby="exercise-editor-label" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">${esc(code)}</textarea></div></div><small id="editor-shortcuts" class="editor-shortcuts">Tab indents. Press Escape, then Tab to move forward; Shift+Tab moves back. Ctrl/⌘+Enter runs your code.</small><div class="activity-run-row" id="run-controls">${runControls()}</div><div id="run-summary" class="activity-run-summary" role="status" aria-live="polite">${runSummaryHTML()}</div></div>`;
 activityShell(`<section id="question-stage" data-type="${t.type}" ${view.phase==='result'&&!isQuiz(t)?'hidden':''}><div class="activity-intro"><div id="activity-mascot">${mascot(view.mood,'pip-activity')}</div><div class="activity-heading"><h1>${esc(title)}</h1>${prompt?`<p class="activity-question">${esc(prompt)}</p>`:''}<p id="pip-coach" role="status" aria-live="polite" aria-atomic="true" class="activity-instruction">${esc(view.guide)}</p></div></div>${t.check?'':concept}${fixture}${answer}<div id="feedback" class="activity-feedback" ${isQuiz(t)?'':'aria-live="polite"'}>${activityFeedbackHTML()}</div>${isQuiz(t)?`<div id="quiz-example">${quizExampleHTML()}</div>`:''}<div class="activity-quiet-actions">${t.check?'':`<button class="text-button" data-action="hint" ${active.hintCount>=t.hints.length?'disabled':''}>${ic('spark')}<span>${active.hintCount>=t.hints.length?'All nudges opened':active.hintCount?'Another nudge from Pip':'A nudge from Pip'}</span></button>`}<button class="text-button" data-action="skip">${session?.kind==='diagnostic'||t.type==='predict'?'Skip this question':'Skip this exercise'}</button></div><div id="hints" class="activity-hints" aria-live="polite">${t.hints.slice(0,active.hintCount).map((hint,i)=>`<div class="hint"><strong>Pip’s nudge ${i+1}</strong><p>${esc(hint)}</p></div>`).join('')}</div>${activityToolsHTML(t,s)}<div id="trace-panel">${traceResult?traceHTML():''}</div></section><section id="result-stage" class="activity-result" ${view.phase==='result'?'':'hidden'}>${view.phase==='result'?activityResultHTML():''}</section>`);
 // Keep editor, feedback and trace in one independent column: opening a long
 // fixture or explanation must not push results away from the submitted code.
 if(isQuiz(t)){$('#feedback').after($('#result-stage'));if(view.phase==='result')lockQuiz();}
 if(!homeInline&&['code','debug'].includes(t.type)){
  const card=$('#question-stage .activity-code-card'),workbench=document.createElement('div');
  workbench.className='activity-workbench';card.before(workbench);
  workbench.append(card,$('#feedback'),$('#trace-panel'));
 }
 bindEditor();
}
function feedbackHTML(){if(feedback?.outdated)return `<div class="notice subtle">You changed the code during the run. Select Run & check again to test this version.</div>`;if(!feedback)return `<div class="empty-feedback">${ic('terminal')}<div><strong>Output and checks appear here</strong><p>${['predict','parsons'].includes(taskOf(active?.id)?.type)?'Choose an answer, then check it.':'Run your code to see what it prints and which checks pass.'}</p></div></div>`;
 if(feedback.loading)return `<div class="loading-feedback"><span class="spinner"></span><div><strong>${esc(feedback.loading)}</strong><p>${track.title} is loading in this browser. Each run starts in a fresh sandbox. You can select Stop while it loads.</p></div></div>`;
 if(feedback.message)return `<div class="feedback-message ${feedback.pass?'success':'needs-work'}">${ic(feedback.pass?'check':'spark')}<div><strong>${esc(feedback.title)}</strong><p>${esc(feedback.message)}</p></div></div>`;
 const output=feedback.output?`<div class="output-label">YOUR OUTPUT</div><pre class="console-output">${esc(feedback.output)}</pre>`:'';
 return `${feedback.error&&track.id==='python'?output+errorBlockHTML(feedback.error):`${feedback.error?`<div class="feedback-message needs-work">${ic('spark')}<div><strong>${track.title} found something to investigate</strong><p>Compare the query with the table names and requested columns.</p></div></div><pre class="error-output">${esc(feedback.error)}</pre>`:''}${output}`}${feedback.checks?.length?`<div class="check-heading"><strong>${feedback.checks.filter(c=>c.pass).length} / ${feedback.checks.length} checks passed</strong><span>${feedback.checks.every(c=>c.pass)?'Ready to save this attempt.':'A clue for your next attempt.'}</span></div><div class="checks">${feedback.checks.map((c,i)=>`<div class="check ${c.pass?'pass':'fail'}"><span>${c.pass?'✓':'○'}</span><div><strong>${esc(c.label)}</strong>${c.detail?`<p>${esc(c.detail)}</p>`:''}${!c.pass?`<details><summary>Inspect this check</summary><code>${esc(taskOf(active?.id)?.checks?.[i]?.expr||JSON.stringify(taskOf(active?.id)?.checks?.[i]))}</code></details>`:''}</div></div>`).join('')}</div>`:!feedback.error?`<div class="notice subtle">${feedback.output?.trim()?'Code finished. Inspect the output above.':'Code ran. There was no printed output.'}</div>`:''}`;
}
function bindEditor(){let releaseTab=false;const el=$('#code-editor');if(!el)return;el.addEventListener('input',()=>{state.drafts[active?.id||'sandbox']=el.value;save();active&&(active.passed=false);$('#reset-note')?.remove();if(!busy&&traceResult&&!feedback){traceResult=null;if($('#trace-panel'))$('#trace-panel').innerHTML='';}if(!busy&&feedback){feedback=null;traceResult=null;if($('#trace-panel'))$('#trace-panel').innerHTML='';updateFeedback();}if($('#reflection'))$('#reflection').classList.remove('visible');updateNumbers();});
 el.addEventListener('scroll',()=>{$('.line-numbers').scrollTop=el.scrollTop;});
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){releaseTab=true;return;}if(e.key==='Tab'){if(e.shiftKey){releaseTab=false;return;}if(releaseTab){releaseTab=false;const next=$('#run-controls button:not(:disabled)');if(next){e.preventDefault();next.focus();}return;}e.preventDefault();const start=el.selectionStart,end=el.selectionEnd;el.setRangeText('    ',start,end,'end');el.dispatchEvent(new Event('input'));}if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();runCode(false);}});
}
function updateNumbers(){const el=$('#code-editor');if(el&&$('.line-numbers'))$('.line-numbers').textContent=el.value.split('\n').map((_,i)=>i+1).join('\n');}
function updateFeedback(){
 if(active&&$('#question-stage')){
   const t=taskOf(active.id),quiz=isQuiz(t),view=activityView(t,active,feedback,busy,track.title);
   const wasResult=!$('#result-stage').hidden;
   $('#question-stage').hidden=view.phase==='result'&&!quiz;$('#result-stage').hidden=view.phase!=='result';
   if(view.phase==='result'){
     $('#result-stage').innerHTML=activityResultHTML();
     // Quiz results appear below the answers; the check handler moves focus there.
     if(quiz){$('#feedback').innerHTML='';if($('#quiz-example'))$('#quiz-example').innerHTML='';lockQuiz();}
     else if(!wasResult){$('#result-title')?.focus({preventScroll:true});if(homeInline)$('#result-stage').scrollIntoView({block:'nearest'});else window.scrollTo({top:0,behavior:'instant'});}
   }else{
     $('#pip-coach').textContent=view.guide;$('#activity-mascot').innerHTML=mascot(view.mood,'pip-activity');
     $('#feedback').innerHTML=activityFeedbackHTML();
     if($('#run-summary'))$('#run-summary').innerHTML=runSummaryHTML();
     if($('#check-answer'))$('#check-answer').disabled=!view.canCheck;
     if($('#activity-tools'))$('#activity-tools').hidden=active.attempts===0&&!active.solutionShown;
   }
   return;
 }
 if($('#feedback'))$('#feedback').innerHTML=feedbackHTML();
}
function markSupport(){if(active&&!active.assisted){active.assisted=true;state.draftSupport[active.id]=true;save();const e=$('.support-note');if(e){e.classList.add('supported');e.innerHTML=ic('book')+'<span>Supported attempt. It still counts as practice.</span>';}}}
// Each page gets its own title, so tabs, history and screen readers can tell pages apart.
function setPageTitle(heading){const name=heading?.replace(/\s+/g,' ').trim();document.title=name?`${name} – Fieldwork`:'Fieldwork: practise Python';}
// Replacing the run controls removes the focused button; focus has then fallen back to the page.
function focusLost(){const a=document.activeElement;return !a||a===document.body||a===document.documentElement||!a.isConnected;}
function stopRun(show=true){clearTimeout(runTimer);clearTimeout(loadTimer);worker?.terminate();worker=null;busy=false;runId++;if(runFollow){runFollow=false;if($('#trace-panel'))$('#trace-panel').innerHTML='';}if($('#run-controls')){const lost=focusLost()||document.activeElement?.closest?.('#run-controls');$('#run-controls').innerHTML=active?runControls():sandboxRunControls();if(lost)$('#run-controls [data-action="run"]')?.focus();}if(show){feedback={message:'Your code was stopped. If a loop never ends, check which value should change on each pass.',title:'Stopped safely',pass:false};active&&(active.passed=false);updateFeedback();}}
// follow: step through the code without running the checks or counting an attempt.
function runCode(trace=false,follow=false){if(busy)return;const code=$('#code-editor')?.value;if(trace&&!track.supportsTrace)return;if(!code?.trim())return toast('Write some code first, then select Run & check.');const t=active?taskOf(active.id):null;if(active){if(!follow){active.attempts++;active.passed=false;}if(trace)markSupport();}$('#reset-note')?.remove();traceResult=null;runTrace=trace;runFollow=follow;submittedCode=code;busy=true;
 if(follow){if($('#trace-panel'))$('#trace-panel').innerHTML='<p class="stepper-loading" role="status">Getting the steps ready…</p>';}
 else{feedback={loading:track.id==='sql'?'Opening SQLite…':'Warming up Python…'};updateFeedback();if($('#trace-panel'))$('#trace-panel').innerHTML='';}if($('#run-controls')){const fromControls=focusLost()||document.activeElement?.closest?.('#run-controls');$('#run-controls').innerHTML=active?runControls():sandboxRunControls();if(fromControls)$('#run-controls [data-action="stop"]')?.focus();}
 worker?.terminate();worker=null;runTimer=null;
 const thisRun=++runId;
 if(!worker){worker=createRunner(track.id);worker.onmessage=({data})=>{
   if(data.type==='status'){if(!runFollow){feedback={loading:data.message};}const label=$('#run-controls [data-run-label]');if(label)label.textContent=data.stage==='running'?'Running…':'Preparing…';if(!runFollow)updateFeedback();if(data.stage==='running'&&!runTimer){clearTimeout(loadTimer);runTimer=setTimeout(()=>{stopRun();toast('Your code ran for 8 seconds and was stopped. Check for a loop that never ends.');},8000);}return;}
   if(data.type==='error'){clearTimeout(runTimer);clearTimeout(loadTimer);busy=false;feedback={message:track.title+' could not start. Check your connection, then try again. Your draft is kept in the editor. '+data.message.slice(0,200),title:'Runtime unavailable',pass:false};worker?.terminate();worker=null;updateFeedback();if($('#run-controls')){const lost=focusLost()||document.activeElement?.closest?.('#run-controls');$('#run-controls').innerHTML=active?runControls():sandboxRunControls();if(lost&&$('#feedback')){$('#feedback').tabIndex=-1;revealFeedback($('#feedback'));}}return;}
   if(data.type==='result'&&data.id===runId&&runFollow){clearTimeout(runTimer);clearTimeout(loadTimer);busy=false;runFollow=false;worker?.terminate();worker=null;traceResult=data.trace||[];traceIndex=0;traceCode=submittedCode;traceError=data.error;if($('#run-controls'))$('#run-controls').innerHTML=runControls();const panel=$('#trace-panel');if(panel){panel.innerHTML=traceHTML();panel.querySelector('.stepper')?.focus();}return;}
   if(data.type==='result'&&data.id===runId){clearTimeout(runTimer);clearTimeout(loadTimer);busy=false;worker?.terminate();worker=null;feedback=data;feedback.outdated=$('#code-editor')?.value!==submittedCode;if(active){active.passed=!feedback.outdated&&!data.error&&data.checks.length>0&&data.checks.every(c=>c.pass);if(active.firstOutcome===null)active.firstOutcome=active.passed;}updateFeedback();if($('#run-controls')){const lost=focusLost()||document.activeElement?.closest?.('#run-controls');$('#run-controls').innerHTML=active?runControls():sandboxRunControls();if(lost&&!active?.passed&&$('#feedback')){$('#feedback').tabIndex=-1;revealFeedback($('#feedback'));}}if(runTrace&&data.trace?.length){traceResult=data.trace;traceIndex=0;traceCode=submittedCode;traceError=data.error;const target=active?.passed&&$('#result-trace-panel')?$('#result-trace-panel'):$('#trace-panel');if($('#trace-panel')&&target!==$('#trace-panel'))$('#trace-panel').innerHTML='';if(target)target.innerHTML=traceHTML();}if(active?.passed)$('#reflection')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});}
 };worker.onerror=()=>{stopRun(false);feedback={message:track.title+' could not load. Check your connection and try again; your draft is kept in the editor.',title:'Runtime unavailable',pass:false};updateFeedback();};}
 loadTimer=setTimeout(()=>{stopRun(false);feedback={message:track.title+' took too long to load. Check your connection, then select Run & check again. Your code is still in the editor.',title:track.title+' is taking a while',pass:false};updateFeedback();},120000);
 worker.postMessage({id:thisRun,code,setup:t?.setup||(track.id==='sql'?SQL_FIXTURE:''),checks:follow?[]:t?.checks||[],packages:track.id==='python'?(t?.packages||(code.includes('pandas')?['pandas']:[])):[],trace});
}
function hasCodeToStep(code){return code.split('\n').some(line=>line.trim()&&!line.trim().startsWith('#'));}
function followCode(){
 if(busy)return;const t=taskOf(active.id),code=$('#code-editor')?.value||'',panel=$('#trace-panel');if(!panel)return;
 if(!hasCodeToStep(code)||(t.type==='code'&&code.trim()===(t.starter||'').trim())){traceResult=null;panel.innerHTML='<section class="stepper" tabindex="-1" aria-labelledby="stepper-title"><h3 id="stepper-title">Follow the code</h3><p>There’s nothing to step through yet. Write some code in the editor, then select Follow the code step by step.</p></section>';panel.querySelector('.stepper').focus();return;}
 runCode(true,true);
}
// Each "line" event comes before its line runs; the next event in the same frame shows the values after it.
function traceSteps(){return (traceResult||[]).map((step,index)=>({...step,index})).filter(step=>step.event!=='return');}
function valuesAfter(step){for(let i=step.index+1;i<traceResult.length;i++){const next=traceResult[i];if(!step.frame||next.frame===step.frame)return next.locals;}return null;}
// Code that only defines functions stops after the definitions; say how to follow one.
function uncalledNote(steps,last){
 if(!last||steps.some(step=>step.function&&step.function!=='<module>'))return '';
 const names=[...traceCode.matchAll(/^def\s+([A-Za-z_]\w*)\s*\(/gm)].map(m=>m[1]);
 if(!names.length)return '';
 return `<p class="stepper-context">This code defines <code>${esc(names[0])}</code> but doesn’t call it, so there’s nothing more to follow. Add a line that calls it, for example <code>print(${esc(names[0])}(…))</code> with a value of your own, then follow the code again.</p>`;
}
function traceHTML(){
 const steps=traceSteps();
 if(!steps.length)return `<section class="stepper" tabindex="-1" aria-labelledby="stepper-title"><h3 id="stepper-title">Follow the code</h3><p>${traceError?`Python stopped before the first line ran: ${esc(String(traceError).trim().split('\n').at(-1))}`:'There’s nothing to step through yet.'}</p><button class="text-button" data-action="trace-close">Close</button></section>`;
 traceIndex=Math.max(0,Math.min(traceIndex,steps.length-1));
 const step=steps[traceIndex],after=valuesAfter(step),last=traceIndex===steps.length-1;
 const lines=traceCode.replace(/\s+$/,'').split('\n'),inside=step.function&&step.function!=='<module>'?` inside <code>${esc(step.function)}()</code>`:'';
 const values=after===null?`<p>${traceError&&last?`The code stopped with an error on this line: ${esc(String(traceError).trim().split('\n').at(-1))}`:'Fieldwork follows the first 120 steps, so the rest isn’t shown.'}</p>`:Object.keys(after).length?`<div class="variable-table">${Object.entries(after).map(([name,value])=>`<div><code>${esc(name)}</code><code>${esc(value)}${!(name in step.locals)?' <span class="stepper-changed">new</span>':step.locals[name]!==value?' <span class="stepper-changed">changed</span>':''}</code></div>`).join('')}</div>`:'<p class="muted">No values yet.</p>';
 return `<section class="stepper" tabindex="-1" aria-labelledby="stepper-title"><div class="stepper-head"><h3 id="stepper-title">Follow the code</h3><span id="stepper-count">Step ${traceIndex+1} of ${steps.length}</span></div><ol class="stepper-code" aria-label="Your code">${lines.map((line,i)=>`<li class="${i+1===step.line?'current':''}" ${i+1===step.line?'aria-current="step"':''}><span aria-hidden="true">${i+1}</span><code>${esc(line)||' '}</code></li>`).join('')}</ol><p class="stepper-context" aria-live="polite">Line ${step.line} ran${inside}. ${after===null?'':'Values after it:'}</p>${values}<div class="stepper-buttons"><button class="button secondary" data-action="trace-back" ${traceIndex===0?'disabled':''}>Back</button><button class="button secondary" data-action="trace-next" ${last?'disabled':''}>Next</button><button class="text-button" data-action="trace-close">Close</button></div>${uncalledNote(steps,last)}${active?'<p class="stepper-note">Following the code doesn’t run the checks.</p>':''}</section>`;
}
function checkChoice(){const t=taskOf(active.id);if(active.choice===null)return toast('Choose an answer first.');active.attempts++;active.passed=active.choice===t.answer;if(active.firstOutcome===null)active.firstOutcome=active.passed;feedback=active.passed?{pass:true,quiz:true}:{pass:false,quiz:true,hint:t.choiceHints?.[active.choice]||t.hints[0]};if(!active.passed)markSupport();updateFeedback();revealFeedback(active.passed?$('#result-title'):$('#quiz-feedback'),active.passed?$('#result-stage'):undefined);}
function checkOrder(){const t=taskOf(active.id),orders=t.acceptedOrders||[t.lines.map((_,i)=>i)];active.attempts++;active.passed=orders.some(order=>active.order.every((n,i)=>n===order[i]));if(active.firstOutcome===null)active.firstOutcome=active.passed;
 // Name the first line out of place, measured against the closest accepted order.
 const line=active.passed?0:Math.max(...orders.map(order=>active.order.findIndex((n,i)=>n!==order[i])))+1;
 feedback=active.passed?{pass:true,quiz:true}:{pass:false,quiz:true,hint:`Line ${line} is in the wrong place. Think about what has to exist before it runs.`};if(!active.passed)markSupport();updateFeedback();revealFeedback(active.passed?$('#result-title'):$('#quiz-feedback'),active.passed?$('#result-stage'):undefined);}
function isQuiz(t){return t?.type==='predict'||t?.type==='parsons';}
// Focus feedback next to the answers. Scroll only when it isn't fully on screen, and without animation if reduced motion is set.
function revealFeedback(target,box){if(!target)return;box=box||target;target.focus({preventScroll:true});const r=box.getBoundingClientRect();if(r.top>=0&&r.bottom<=innerHeight)return;box.scrollIntoView({block:r.height>innerHeight?'start':'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
// A right answer keeps the question on screen: lock the answers and hide the actions that no longer apply.
function lockQuiz(){document.querySelectorAll('#question-stage [data-action="choice"],#question-stage [data-action="move"]').forEach(b=>{b.disabled=true;b.setAttribute('aria-disabled','true');});['#check-answer','#question-stage [data-action="check-order"]','#question-stage .activity-quiet-actions','#hints','#activity-tools'].forEach(s=>{const e=$(s);if(e)e.hidden=true;});}
function complete(passOverride){if(!active)return;const skipped=passOverride===false;
 if(!skipped&&!active.passed)return toast('Pass all the checks before saving.');
 if(busy)stopRun(false);
 
 const note=$('#reflection-text')?.value.trim()||'';
 
 const t=taskOf(active.id),at=new Date().toISOString(),record={taskId:t.id,stage:t.stage,pass:!skipped,assisted:active.assisted,at,confidence:active.confidence||'unsure',note,mode:session?.kind==='diagnostic'?'diagnostic':'practice'};
 state.records.push(record);if(note)state.journal.unshift({id:uid(),at,text:note,taskId:t.id});delete state.drafts[t.id];delete state.draftSupport[t.id];
 if(session){session.results.push(record);if(session.kind==='diagnostic'){state.diagnostic.results.push({id:t.id,pass:!skipped&&active.firstOutcome!==false,assisted:active.assisted});}else{state.sessions[dayKey()]?.completed?.push(t.id);}session.index++;save();if(session.index<session.queue.length){openTask(session.queue[session.index].id);return;}
 if(session.kind==='diagnostic')state.diagnostic.finished=true;else state.sessions[dayKey()].finished=true;
 save();location.hash='session-complete';renderSummary();return;}
 const stored=save();active=null;toast(stored?(skipped?'Saved for another day.':'Attempt saved. A fresh attempt later will check what stayed with you.'):'Could not save in this browser. Export your work before leaving.');if(homeInline){homeInline=false;history.replaceState(null,'','#home');learning();$('#home-title')?.focus({preventScroll:true});return;}go(chapterReturn(t).slice(1));}
// Chapters with steps: Read, Try, Practise and Check (Check only where a chapter has Check exercises). Read and Try record nothing.
function chapterNumber(index){return STAGES[0]?.id==='basics'?index:index+1;}
function chapterReturn(t){return stageOf(t.stage)?.steps?`#chapter/${t.stage}/${t.check?'check':'practise'}`:'#chapter/'+t.stage;}
function inline(text){return esc(text).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`(.+?)`/g,'<code>$1</code>');}
function blocksHTML(blocks){return blocks.map(b=>Array.isArray(b)?`<ul>${b.map(item=>`<li>${inline(item)}</li>`).join('')}</ul>`:`<p>${inline(b)}</p>`).join('');}
function exerciseCardsHTML(list){return `<div class="exercise-grid">${list.map((t,i)=>{const last=state.records.filter(r=>r.taskId===t.id&&r.mode!=='diagnostic').at(-1);return `<button class="exercise-card" data-action="exercise" data-id="${t.id}"><div class="exercise-top"><span class="type-tag">${typeName[t.type]}</span><span class="exercise-status ${last?.pass?'done':''}">${last?.pass?ic('check'):i+1}</span></div><h3>${esc(t.title)}</h3><p>${esc(t.prompt.slice(0,125))}${t.prompt.length>125?'…':''}</p><div class="exercise-bottom"><span>${last?last.pass?(last.assisted?'Completed with support':'Independent attempt passed'):'Ready for another try':'Ready when you are'}</span></div></button>`}).join('')}</div>`;}
function stepsChapter(s,step,screen){
 const id=s.id,num=chapterNumber(STAGES.indexOf(s)),own=TASKS.filter(t=>t.stage===id),checks=own.filter(t=>t.check),practise=own.filter(t=>!t.check);
 // Check exercises added after this learner finished the chapter: the step is marked New, and the chapter stays finished.
 const added=statsFor(id,state,TASKS).later,checkIsNew=checks.some(t=>added.has(t.id));
 // A chapter without Check exercises has no Check step, rather than an empty one.
 const steps=[['read','Read'],['try','Try'],...(practise.length?[['practise','Practise']]:[]),...(checks.length?[['check','Check']]:[])];
 if(!steps.some(([k])=>k===step)){step='read';history.replaceState(null,'','#chapter/'+id+'/read');}
 const after=steps[steps.findIndex(([k])=>k===step)+1],nextStage=STAGES[STAGES.indexOf(s)+1];
 const nextLink=after?`<a class="button primary" href="#chapter/${id}/${after[0]}">Continue to ${after[1]}</a>`:nextStage?`<a class="button primary" href="#chapter/${nextStage.id}${nextStage.steps?'/read':''}">Start Chapter ${chapterNumber(STAGES.indexOf(s)+1)}: ${esc(nextStage.title)}</a>`:'';
 for(const key of Object.keys(snippetSources))delete snippetSources[key];
 let body;
 if(step==='read'){
  const screens=s.steps.read,i=Math.min(Math.max(1,Number(screen)||1),screens.length),sc=screens[i-1];snippetSources['read-'+i]={code:sc.code};
  body=`<section class="read-screen" aria-labelledby="read-title"><p class="read-count">Read, ${i} of ${screens.length}</p><h2 id="read-title">${num}.${i} ${esc(sc.title)}</h2>${blocksHTML(sc.blocks)}${snippetHTML('read-'+i,sc.code,!!sc.editable)}${sc.after?blocksHTML(sc.after):''}<div class="step-nav">${i>1?`<a class="button secondary" href="#chapter/${id}/read/${i-1}">Previous</a>`:''}${i<screens.length?`<a class="button primary" href="#chapter/${id}/read/${i+1}">Next</a>`:nextLink}</div></section>`;
 }else if(step==='try'){
  body=`<p class="step-intro">Nothing you do in Try is marked or counted. Change anything you like.</p>${s.steps.try.map((item,i)=>{snippetSources['try-'+i]={code:item.code,item};return `<section class="try-card" aria-labelledby="try-title-${i}"><h2 id="try-title-${i}">Try ${num}.${'ABCD'[i]}: ${esc(item.title)}</h2><div class="try-pip">${mascot('calm','pip-feedback')}<p>${inline(item.pip)}</p></div>${snippetHTML('try-'+i,item.code,true)}<p class="try-response" id="try-response-${i}" aria-live="polite"></p></section>`;}).join('')}<div class="step-nav">${nextLink}</div>`;
 }else if(step==='practise'){
  body=`<p class="step-intro">Practise uses the chapter’s exercises. Hints are there if you need them.</p>${exerciseCardsHTML(practise)}<div class="step-nav">${nextLink}</div>`;
 }else{
  const passed=new Set(state.records.filter(r=>r.pass&&r.mode!=='diagnostic').map(r=>r.taskId)),done=checks.length&&checks.every(t=>passed.has(t.id));
  body=`<p class="step-intro">${checks.length===3?'Three':checks.length} exercises, done without hints. Run your code as many times as you like. You can skip one and come back from Today.${checkIsNew?' These are new since you finished this chapter, so it stays finished while you try them.':''}</p>${exerciseCardsHTML(checks)}${done&&s.steps.done?(()=>{const index=STAGES.indexOf(s),next=STAGES[index+1];return `<section class="chapter-done">${mascot('celebrate','pip-small')}<div><h2>Chapter ${num} done</h2><p>${esc(s.steps.done)}</p><div class="chapter-next">${next?`<a class="button primary" href="#chapter/${next.id}${next.steps?'/read':''}">Start Chapter ${chapterNumber(index+1)}: ${esc(next.title)}</a>`:''}<a class="text-link" href="#chapters">Back to chapters</a></div><p class="chapter-feedback">How was this chapter? <a href="${mailto(`Feedback on Chapter ${num}: ${s.title}`)}">Send feedback</a></p></div></section>`;})():''}`;
 }
 shell(`<div class="page-heading compact"><h1>Chapter ${num}: ${esc(s.title)}</h1><p>${esc(s.description)}</p></div><nav class="chapter-steps" aria-label="Chapter steps"><ol>${steps.map(([k,label],i)=>`<li><a href="#chapter/${id}/${k}" ${k===step?'aria-current="step"':''}><span aria-hidden="true">${i+1}</span>${label}${k==='check'&&checkIsNew?'<span class="step-new">New</span>':''}</a></li>`).join('')}</ol></nav>${body}`,'journey',[['#chapters','Chapters'],s.title]);
}
// One-click examples (Read) and editable examples (Try): each run uses a fresh isolated runner, the
// same 8-second limit and Stop, and records nothing.
const snippetSources={};let snippet=null,snippetId=0;
function snippetControls(key,running){return `<button class="button run-button" data-action="snippet-run" data-snippet="${key}" ${running?'disabled':''}>${ic('play')}<span>${running?'Running…':'Run'}</span></button>${running?`<button class="button secondary" data-action="snippet-stop">${ic('stop')}Stop</button>`:''}`;}
function snippetHTML(key,code,editable){return `<div class="snippet" data-snippet="${key}">${editable?`<label class="sr-only" for="snippet-${key}">Code you can change</label><textarea id="snippet-${key}" class="snippet-editor" rows="${code.split('\n').length+1}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">${esc(code)}</textarea>`:`<pre class="snippet-code"><code>${esc(code)}</code></pre>`}<div class="snippet-actions">${snippetControls(key,false)}</div><div class="snippet-output" aria-live="polite"></div></div>`;}
function snippetResultHTML(data){return `<div class="output-label">Output</div>${data.output?`<pre class="console-output">${esc(data.output)}</pre>`:data.error?'':'<p class="snippet-note">The code ran. It didn’t print anything.</p>'}${data.error?errorBlockHTML(data.error):''}`;}
function stopSnippet(note){
 if(!snippet)return;const {key,runner}=snippet;clearTimeout(snippet.timer);snippet=null;runner.terminate();
 const box=$(`[data-snippet="${key}"]`);if(!box)return;
 const refocus=focusLost()||document.activeElement?.closest?.('.snippet-actions');
 box.querySelector('.snippet-actions').innerHTML=snippetControls(key,false);if(refocus)box.querySelector('[data-action="snippet-run"]')?.focus();
 if(note)box.querySelector('.snippet-output').innerHTML=`<p class="snippet-note">${esc(note)}</p>`;
}
function runSnippet(key){
 if(snippet)stopSnippet();
 const box=$(`[data-snippet="${key}"]`);if(!box)return;
 const code=box.querySelector('textarea')?.value??snippetSources[key]?.code;if(!code?.trim())return toast('Write some code first, then select Run.');
 const id=++snippetId,runner=createRunner(track.id),out=box.querySelector('.snippet-output');snippet={key,runner,timer:null};
 const fromControls=focusLost()||document.activeElement?.closest?.('.snippet-actions');
 box.querySelector('.snippet-actions').innerHTML=snippetControls(key,true);if(fromControls)box.querySelector('[data-action="snippet-stop"]')?.focus();
 out.innerHTML=`<p class="snippet-note">${track.title} is getting ready…</p>`;
 runner.onerror=()=>{if(snippet?.runner===runner)stopSnippet(track.title+' could not start. Check your connection, then try again.');};
 runner.onmessage=({data})=>{
  if(snippet?.runner!==runner)return;
  if(data.type==='status'){if(data.stage==='running'&&!snippet.timer){out.innerHTML='<p class="snippet-note">Running…</p>';snippet.timer=setTimeout(()=>stopSnippet('Your code ran for 8 seconds and was stopped. Check for a loop that never ends.'),8000);}return;}
  if(data.type==='error'){stopSnippet(track.title+' could not start. Check your connection, then try again.');return;}
  if(data.type==='result'){stopSnippet();out.innerHTML=snippetResultHTML(data);snippetDone(key,data);}
 };
 runner.postMessage({id,code,setup:'',checks:[],packages:[],trace:false});
}
// Try: Pip responds to what the change did. Nothing is saved.
function snippetDone(key,data){
 const item=snippetSources[key]?.item,reply=$(`#try-response-${key.slice(4)}`);if(!item||!reply)return;
 const line=data.error?'There’s a clue in the error. Change one thing, then select Run again.':(item.expect?data.output===item.expect:data.output!==item.original)?item.done:data.output!==item.original&&item.changed?item.changed:item.same;
 reply.innerHTML=`<strong>Pip:</strong> ${inline(line)}`;
}
function renderSummary(){homeInline=false;
 const results=session?.results||[],isDiag=session?.kind==='diagnostic',independent=results.filter(r=>r.pass&&!r.assisted).length;
 const recommended=stageOf(recommendedStage(state,STAGES,TASKS));
 shell(`<section class="session-summary">${mascot('celebrate','pip-summary')}<h1>${isDiag?'Your recommended chapter':'Today’s session is done'}</h1><p>${isDiag?`Start with <strong>${recommended.title}</strong>. Today’s practice starts there, and chapters come back for review after a gap.`:'Your next session is ready tomorrow.'}</p><div class="summary-actions"><button class="button primary" data-action="${isDiag?'daily':'today'}">${isDiag?'Start today’s practice':'Back to My learning'}</button></div><p class="summary-explainer">${isDiag?'You can open any chapter at any time.':'Exercises you pass without help on later days count towards Recalling and Retained.'}</p><details class="summary-details"><summary>What you practised</summary><div class="summary-counts">${statBox(results.filter(r=>r.pass).length,'completed','check')}${statBox(independent,'without hints','leaf')}${statBox(results.filter(r=>!r.pass).length,'to revisit','refresh')}</div><div class="summary-results">${results.map(r=>`<div><span>${r.pass?'✓':'↗'}</span><strong>${esc(taskOf(r.taskId).title)}</strong><span>${r.pass?(r.assisted?'With support':'Without hints'):'Revisit'}</span></div>`).join('')}</div></details><a class="text-link" href="#chapters">Browse all chapters</a></section>`,'today');active=null;
}
function sandboxRunControls(){return `<button class="button run-button" data-action="run" ${busy?'disabled':''}>${ic('play')}<span data-run-label>${busy?'Preparing…':'Run '+track.title}</span><kbd>⌘ ↵</kbd></button>${busy?`<button class="button secondary" data-action="stop">Stop</button>`:''}`;}
function lab(){if(track.id==='sql')return sqlLab();active=null;session=null;const starter='# Your thinking space. Try a small idea.\nwaits = [5, 12, 21, 34]\n\nfor weeks in waits:\n    print(weeks)\n';const code=state.drafts.sandbox??starter;
 shell(`<div class="page-heading compact"><h1>Playground</h1><p>Try a small idea and see what changes. Experiments are saved as drafts, separate from your checked exercise progress.</p></div><section class="lab-pip-guide">${mascot('calm','pip-small')}<div><strong>Pip’s suggestion</strong><p>Try one small idea. Predict what will happen, then run your code and compare.</p></div></section><div class="lab-grid"><section><div class="editor-card"><div class="editor-title dark"><span>${ic('code')}playground.py</span><span class="runtime-status">Python 3.13, running in your browser</span></div><div class="editor-body tall"><div class="line-numbers" aria-hidden="true">${code.split('\n').map((_,i)=>i+1).join('\n')}</div><textarea name="code" id="code-editor" aria-describedby="editor-shortcuts" maxlength="50000" aria-label="Python code editor" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(code)}</textarea></div><small id="editor-shortcuts" class="editor-shortcuts">Tab indents. Press Escape, then Tab to move forward; Shift+Tab moves back. Ctrl/⌘+Enter runs your code.</small><div class="editor-toolbar"><div id="run-controls">${sandboxRunControls()}</div><button class="text-button" data-action="trace">${ic('map')}Trace execution</button><button class="icon-button" data-action="download-code" aria-label="Download Python file">${ic('download')}</button></div></div><section class="feedback-panel" id="feedback" aria-live="polite">${feedbackHTML()}</section><div id="trace-panel">${traceResult?traceHTML():''}</div></section><aside class="lab-notes"><h2>Predict.<br>Change one thing.<br>See what moved.</h2><p>Before you run a snippet, write down what you expect. When it surprises you, follow the variables with the tracer.</p><div class="notice subtle">Basics, the standard library and pandas run here. Files you write exist only while your code runs.</div><h3>Take it to your own editor</h3><p>Download your .py file and run it in VS Code or Codespaces. That transfer is part of learning.</p><a class="text-link" href="https://pythontutor.com/visualize.html" target="_blank" rel="noreferrer">Explore Python Tutor ${ic('external')}</a><p class="muted">For a more detailed execution visualiser. Opens an external tool.</p><a class="button secondary full" href="#chapters">Choose a guided exercise</a></aside></div>`,'lab');bindEditor();}
const missions=[
 {id:'p1',title:'Explain one small function',stage:'functions',task:'f-bands',text:'Write a function that selects waiting-band labels above a configurable threshold. Explain every line, close your first attempt, then rewrite it. Check labels below, at and above the threshold.',evidence:'A fresh function plus three tests using invented labels.'},
 {id:'p2',title:'Trace the denominator',stage:'reliability',task:'r-average',text:'Create two invented groups with very different sizes. Calculate a pooled rate by hand, then in Python. Explain why averaging the two percentages answers a different question.',evidence:'A two-row example and a sentence defining the numerator and denominator.'},
 {id:'p3',title:'Build a filter and a grouped summary',stage:'data',task:'pd-group',text:'Create a tiny DataFrame with specialty, total and late columns. Filter the rows and produce a grouped summary. Add an aggregate Total row and explain when it should be excluded.',evidence:'An independently written pipeline tested on invented rows.'},
 {id:'p4',title:'Make a project reproducible',stage:'files',task:'io-csv',text:'Create a small local project. Document the input format, whether the data is invented, required packages and the command to run it. Put script execution behind a main guard.',evidence:'A README and an import-safe entry point. Use version control if available.'},
 {id:'p5',title:'Answer one precise question',stage:'data',task:'pd-rate',text:'Choose a comparison using invented groups. Write the expected output and a small test fixture first. Handle missing values and check whether any rows are aggregates before summing.',evidence:'One analysis with a clear question and validation of aggregation and missing values.'},
 {id:'p6',title:'Explain the limits',stage:'models',task:'ml-baseline',text:'Write a limitations note covering invented data, missing values, aggregation and what the analysis cannot explain. If exploring prediction, define a held-out set and a baseline first.',evidence:'A short explanation distinguishing a working program from a justified real-world conclusion.'}
];
function project(){if(track.id==='sql')return sqlProject();shell(`<div class="page-heading project-heading"><h1>Projects</h1><p>Build a small Python analysis through six guided missions. Use invented data and explain the result in your own words.</p><a class="text-link" href="./sample-waits.csv" download>Download an invented starter dataset ${ic('download')}</a></div><div class="repo-insight"><div>${ic('folder')}<strong>Start with a small, local project</strong><p>The example contains invented specialty totals and waiting counts. None of it is real NHS or patient data.</p></div><div><span class="small-label">Make the question explicit</span><p>Choose your numerator, denominator and comparison before calculating a result. A successful code check does not validate a real-world interpretation.</p></div></div><div class="section-heading"><h2>Six field missions</h2><span class="muted">${Object.values(state.project).filter(Boolean).length} of 6 self-recorded</span></div><div class="mission-list">${missions.map((m,i)=>`<article class="mission ${state.project[m.id]?'complete':''}"><span class="mission-number">${state.project[m.id]?'✓':i+1}</span><div><h2>${m.title}</h2><p>${m.text}</p><div class="evidence-box"><strong>Keep this evidence</strong><p>${m.evidence}</p></div><div class="mission-actions"><button class="button secondary" data-action="exercise" data-id="${m.task}">Practise the building block</button><label class="mission-check"><input type="checkbox" data-mission="${m.id}" ${state.project[m.id]?'checked':''}> Done in your own project</label></div></div></article>`).join('')}</div><div class="notice subtle">These checkboxes are your own record. Fieldwork does not access a GitHub account or verify external work. The examples contain no real patient records.</div>`,'project');}
function notes(){const records=state.records.filter(r=>r.mode!=='diagnostic');const recent=records.slice(-12).reverse();
 shell(`<div class="page-heading compact"><h1>Notes</h1><p>Keep your ${track.title} explanations, useful mistakes and reminders. Notes you add after an exercise appear here too.</p></div><div class="notes-grid"><div><form id="note-form" class="new-note"><label for="new-note">What do you want future-you to remember?</label><textarea name="note" autocomplete="off" id="new-note" rows="3" placeholder="A bug I found, a rule I can now explain, a question for next time…" required maxlength="10000"></textarea><button class="button primary" type="submit">Save a note ${ic('check')}</button></form><div class="notes-list">${state.journal.length?state.journal.map(n=>`<article class="note"><div class="note-meta"><span>${new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'Europe/London'}).format(new Date(n.at))}${n.taskId?', '+esc(taskOf(n.taskId)?.title):''}</span><button class="icon-button" data-action="delete-note" data-id="${esc(n.id)}" aria-label="Delete this note">${ic('close')}</button></div><p>${esc(n.text).replace(/\n/g,'<br>')}</p>${n.taskId?`<button class="text-link" data-action="exercise" data-id="${n.taskId}">Try a fresh attempt</button>`:''}</article>`).join(''):`<div class="empty-state">${ic('book')}<h3>No notes yet</h3><p>Write one above, or add one after you finish an exercise.</p></div>`}</div></div><aside class="history-card"><div class="section-heading"><h3>Recent practice</h3>${ic('clock')}</div>${recent.length?recent.map(r=>`<div class="history-row"><span class="history-mark ${r.pass?'pass':''}">${r.pass?'✓':'↗'}</span><div><strong>${esc(taskOf(r.taskId).title)}</strong><small>${r.pass?(r.assisted?'Supported':'No hints'):'Revisit'}, ${formatDay(dayKey(r.at))}</small></div></div>`).join(''):'<p class="muted">Exercises you attempt appear here.</p>'}<button class="button secondary full" data-action="export">${ic('download')}Export ${track.title} backup</button></aside></div>`,'notes');
 $('#note-form').addEventListener('submit',e=>{e.preventDefault();const text=$('#new-note').value.trim();if(!text)return;state.journal.unshift({id:uid(),at:new Date().toISOString(),text,taskId:null});save();notes();toast('Note saved.');});}
function settings(){shell(`<div class="page-heading compact"><h1>Settings & backups</h1><p>Text size, session length and ${track.title} backups.</p></div><section class="reading-card"><div><h2>Text size</h2><p>Larger makes text and code bigger on every page.</p></div><div class="reading-options" role="group" aria-label="Reading size">${[['comfortable','Standard'],['large','Larger']].map(([value,label])=>`<button class="${state.settings.textSize===value||!state.settings.textSize&&value==='comfortable'?'selected':''}" data-action="reading-size" data-value="${value}" aria-pressed="${state.settings.textSize===value}"><span class="aa-icon">Aa</span>${label}</button>`).join('')}</div></section><div class="settings-grid"><section class="settings-card"><h2>Session length</h2><p>5, 15 or 25 minutes gives you 2, 4 or 6 exercises a day. There’s no timer.</p><div class="time-options large">${[5,15,25].map(n=>`<button data-action="minutes" data-value="${n}" aria-pressed="${state.settings.minutes===n}" class="${state.settings.minutes===n?'selected':''}">${n} minutes</button>`).join('')}</div><h3>Practice focus</h3><p>${state.pin?'Pinned to '+esc(stageOf(state.pin)?.title)+'.':'Automatic: chapters due for review, then your next chapter.'}</p>${state.pin?'<button class="button secondary" data-action="unpin">Use automatic recommendations</button>':''}<hr><h3>Starting check</h3><p>${checkState()==='new'?`${DIAGNOSTIC.length} questions that recommend a chapter to start with.`:checkState()==='started'?checkProgress():'Retake it for a new recommendation. Your practice history and notes stay as they are.'}</p><button class="${checkState()==='done'?'link-button':'button secondary'}" data-action="diagnostic">${checkAction()}</button><hr><h3>How progress is counted</h3><p>A chapter is Recalling once you’ve passed two different coding exercises in it without help, on two different days. It’s Retained after three exercises on three days, with at least seven days between the first and last.</p><p>Chapters come back for review after 1, 3, 7, 14 and 30 days. A failed or supported attempt brings the chapter back the next day. Extra attempts on the same day count once.</p></section><section class="settings-card"><h2>${track.title} backups</h2><p>Your ${track.title} progress and drafts are saved in this browser only. Clearing site data removes them, and other browsers can’t see them. Export a backup to keep a copy.</p><p>A backup holds your ${track.title} progress, drafts, notes and project records. Import replaces only ${track.title} data in this browser, so export first if you want to keep what’s here.</p><p class="backup-version">Backup format version 2.${track.id==='python'?' Older Python backups can be imported too.':' Import Python backups from the Python track.'}</p><div class="backup-actions"><button class="button primary" data-action="export">${ic('download')}Export ${track.title} backup</button><label class="button secondary upload-label">Import ${track.title} backup<input type="file" name="progress-backup" id="import-file" accept="application/json,.json"></label></div><section class="access-explainer"><h3>Privacy and licences</h3><p><a href="./privacy.html">Read how browser storage and hosting requests work</a>, or view the <a href="./licenses.html">software licences and source links</a>.</p></section></section></div>`,'settings');}
function research(){shell(`<div class="page-heading"><h1>How Fieldwork works</h1><p>Fieldwork combines small attempts, graduated help and later independent practice.</p><a href="./Learning_Approach.md" download class="text-link">Download the public learning notes ${ic('download')}</a></div><div class="research-lead"><span class="big-quote">“</span><div><h2>Practise producing and checking code.</h2><p>Reading an example and writing a fresh solution are different activities. The exercises make room for prediction, arranging code, debugging and writing, then returning after a gap.</p></div></div><div class="research-grid">${[
 ['Attempt before revealing','Make a small prediction or write an initial solution. Hints and examples are available when needed.','Record whether help was used, then try a fresh attempt later.'],
 ['Return after a gap','Chapters come back for review after 1, 3, 7, 14 and 30 days.','Bring earlier topics back alongside new work.'],
 ['Inspect behaviour','Each check runs your code and tests one specific requirement.','Explain failures, inspect edge cases and follow values through a trace.'],
 ['Apply the building blocks','Project missions use invented data and open-ended explanations. They are self-assessed.','Build a small program you can explain beyond a single exercise.']
 ].map(([title,text,design])=>`<article class="research-card"><h2>${title}</h2><p>${text}</p><div class="design-choice"><strong>What that changes here</strong><p>${design}</p></div></article>`).join('')}</div><section class="section-block"><h2>Research references</h2><p>These are links to research about learning. Fieldwork does not redistribute the papers, course lessons or exercise banks, and their authors do not endorse this app.</p><ul><li><a href="https://journals.sagepub.com/doi/10.1177/1529100612453266" target="_blank" rel="noreferrer">Dunlosky et al. (2013): learning techniques</a></li><li><a href="https://doi.org/10.1080/08993408.2019.1608781" target="_blank" rel="noreferrer">Sentance, Waite and Kallia (2019): PRIMM</a></li><li><a href="https://doi.org/10.1145/3571785.3574127" target="_blank" rel="noreferrer">Ericson et al. (2022): Parsons problems review</a></li></ul></section>`,'research');}
function download(name,text,type){const blob=new Blob([text],{type}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function exportState(){
 if(readBlocked){if(rawRecovery!==null)download('Fieldwork_'+track.id+'_saved_data.json',rawRecovery,'application/json');else toast('Browser storage is unavailable; no saved file could be read.');return;}
 download('Fieldwork_'+track.id+'_v2_'+dayKey()+'.json',JSON.stringify(makeBackup(track,state),null,2),'application/json');toast('Backup exported for '+track.title+'.');
}
function route(){
 const requested=location.hash.slice(1),hash=routeName(requested);
 if(hash==='main'){if(document.querySelector('main'))document.querySelector('main').focus();else{history.replaceState(null,'','#home');welcome();$('#main')?.focus({preventScroll:true});}return;}
 if(hash!=='practice')homeInline=false;
 if(requested!==hash)history.replaceState(null,'','#'+hash);
 if(busy)stopRun(false);stopSnippet();feedback=null;traceResult=null;
 if(hash==='start'||hash.startsWith('start/'))getStarted(hash.split('/')[1]);
 else if(hash.startsWith('chapter/')){const [,id,step,screen]=hash.split('/');chapter(id,step,screen);}
 else{const view={home:welcome,learning,chapters:journey,playground:lab,projects:project,notes,about:research,settings,tracks:trackPicker,practice:renderPractice,'session-complete':renderSummary}[hash];if(view)view();else{history.replaceState(null,'','#home');welcome();}}
 window.scrollTo({top:0,behavior:'instant'});$('#main')?.focus({preventScroll:true});
}
window.addEventListener('hashchange',()=>{navOpen=false;route();});
document.addEventListener('click',e=>{if(!e.target.closest('.platform-tools')){$('.platform-tools[open]')?.removeAttribute('open');}if(e.target.closest('.sidebar a'))setNavigation(false);const el=e.target.closest('[data-action]');if(!el||el.disabled)return;const a=el.dataset.action,id=el.dataset.id;
 if(a==='select-track')return switchTrack(id);
 if(a==='nav')return setNavigation(!navOpen);
 if(a==='guide'){if(navOpen)setNavigation(false);return $('#guide-dialog').showModal();}
 if(a==='close-guide'){return $('#guide-dialog').close();}
 if(a==='guide-link'){$('#guide-dialog').close();navOpen=false;$('.sidebar')?.classList.remove('open');$('[data-action="nav"]')?.setAttribute('aria-expanded','false');return;}
 if(a==='text-size'){return setReadingSize(state.settings.textSize==='large'?'comfortable':'large');}
 if(a==='reading-size'){return setReadingSize(el.dataset.value);}
 if(a==='today')return go('today');
 if(a==='journey')return go('journey');
 if(a==='basics'){session=null;if(STAGES[0]?.steps)return go(`chapter/${STAGES[0].id}/read`);beginnerSupport=true;return openTask(TASKS.find(t=>t.stage===STAGES[0].id).id);}
 if(a==='snippet-run')return runSnippet(el.dataset.snippet);
 if(a==='snippet-stop')return stopSnippet('Stopped.');
 if(a==='continue-learning'){activateTrack(id);return go('learning');}
 if(a==='pick-up')return continueLearning();
 if(a==='resume-draft'){const draft=TASKS.find(t=>typeof state.drafts[t.id]==='string');session=null;if(draft)return openTask(draft.id);return learning();}
 if(a==='daily'){session=null;return startDaily();}
 if(a==='diagnostic')return startDiagnostic();
 if(a==='stage')return go('chapter/'+id);
 if(a==='exercise'){session=null;return openTask(id);}
 if(a==='minutes'){state.settings.minutes=Number(el.dataset.value);save();return location.hash==='#settings'?settings():learning();}
 if(a==='confidence'){active.confidence=el.dataset.value;document.querySelectorAll('[data-action="confidence"]').forEach(b=>{b.classList.toggle('selected',b===el);b.setAttribute('aria-pressed',b===el);});return;}
 if(a==='editor-size'){
  const expanded=el.getAttribute('aria-expanded')!=='true';
  $('#exercise-editor-body').classList.toggle('expanded',expanded);
  el.setAttribute('aria-expanded',String(expanded));el.textContent=expanded?'Compact editor':'Expand editor';return;
 }
 if(a==='read-feedback'){const target=$('#feedback');target.tabIndex=-1;target.focus();target.scrollIntoView({block:'nearest'});return;}
 if(a==='run')return runCode(false);
 if(a==='trace')return active?followCode():runCode(true);
  if(a==='trace-next'||a==='trace-back'){traceIndex+=a==='trace-next'?1:-1;const box=el.closest('#trace-panel,#result-trace-panel');if(box){box.innerHTML=traceHTML();(box.querySelector(`[data-action="${a}"]:not(:disabled)`)||box.querySelector('[data-action="trace-next"]:not(:disabled),[data-action="trace-back"]:not(:disabled)'))?.focus();}return;}
  if(a==='trace-close'){const box=el.closest('#trace-panel,#result-trace-panel');traceResult=null;if(box)box.innerHTML='';$('[data-action="trace"]')?.focus();return;}
 if(a==='stop')return stopRun();
 if(a==='choice'){active.choice=Number(el.dataset.value);active.passed=false;feedback=null;updateFeedback();document.querySelectorAll('.choice').forEach(b=>{b.classList.toggle('selected',b===el);b.setAttribute('aria-pressed',b===el);b.querySelector('.choice-selection').hidden=b!==el;});return;}
 if(a==='quiz-example'){markSupport();active.exampleShown=true;$('#quiz-example').innerHTML=quizExampleHTML();el.remove();$('#solution-box')?.focus();return;}
 if(a==='check-choice')return checkChoice();
 if(a==='check-order')return checkOrder();
 if(a==='move'){
  const i=Number(el.dataset.index),direction=Number(el.dataset.direction),j=i+direction;
  [active.order[i],active.order[j]]=[active.order[j],active.order[i]];active.passed=false;feedback=null;
  const rows=[...$('.parsons-list').children],row=rows[i];
  if(j>i)rows[j].after(row);else rows[j].before(row);
  [...$('.parsons-list').children].forEach((item,index)=>{
   item.querySelector('.line-index').textContent=index+1;
   item.querySelectorAll('[data-action="move"]').forEach(button=>{
    const step=Number(button.dataset.direction);button.dataset.index=index;
    button.setAttribute('aria-label',`Move line ${index+1} ${step<0?'up':'down'}`);
    button.disabled=index+step<0||index+step>=active.order.length;
   });
  });
  updateFeedback();
  const moved=$(`[data-action="move"][data-index="${j}"][data-direction="${direction}"]`);
  (moved.disabled?$(`[data-action="move"][data-index="${j}"]:not(:disabled)`):moved)?.focus();
  $('#order-status').textContent=`Line moved to position ${j+1} of ${active.order.length}.`;
  return;
 }
 if(a==='hint'){const t=taskOf(active.id);if(active.hintCount<t.hints.length){markSupport();active.hintCount++;$('#hints').innerHTML=t.hints.slice(0,active.hintCount).map((h,i)=>`<div class="hint"><strong>Pip’s nudge ${i+1}</strong><p>${esc(h)}</p></div>`).join('');el.textContent=active.hintCount>=t.hints.length?'All nudges opened':'Another nudge from Pip';el.disabled=active.hintCount>=t.hints.length;}return;}
 if(a==='concept'){if(!el.parentElement.open)markSupport();return;}
 if(a==='solution'){if(active.attempts<2&&active.hintCount<taskOf(active.id).hints.length)return toast(taskOf(active.id).workedExample?'Try twice, or work through the nudges, before opening a worked example.':'Try twice, or work through the nudges, before opening an example solution.');markSupport();active.solutionShown=true;renderPractice();$('#solution-box')?.focus();return;}
 if(a==='reset-code'){if(busy)return;resetDraft={track:track.id,id:active.id,code:$('#code-editor')?.value??state.drafts[active.id]??taskOf(active.id).starter};state.drafts[active.id]=taskOf(active.id).starter;active.passed=false;feedback=null;traceResult=null;save();renderPractice();showResetNote(false);$('#reset-note [data-action="undo-reset"]')?.focus();return;}
 if(a==='undo-reset'&&resetDraft?.track===track.id&&resetDraft?.id===active?.id){state.drafts[active.id]=resetDraft.code;resetDraft=null;feedback=null;traceResult=null;save();renderPractice();showResetNote(true);$('#code-editor')?.focus();return;}
 if(a==='complete')return complete();
 if(a==='skip')return complete(false);
 if(a==='pin'){state.pin=state.pin===id?null:id;save();chapter(id);return toast(state.pin?'Daily focus updated.':'Automatic recommendations restored.');}
 if(a==='unpin'){state.pin=null;save();settings();return toast('Automatic recommendations restored.');}
 if(a==='example'){state.drafts.sandbox=stageOf(id).example;save();return go('lab');}
 if(a==='export')return exportState();
 if(a==='download-code')return download('fieldwork.'+track.extension,$('#code-editor').value,'text/plain');
 if(a==='delete-note'){const ownerTrack=track;const note=state.journal.find(n=>n.id===id);if(!note)return;state.journal=state.journal.filter(n=>n.id!==id);save();notes();clearTimeout(toastTimer);$('#toast').textContent='Note deleted. ';const undo=document.createElement('button');undo.className='text-button';undo.textContent='Undo';undo.addEventListener('click',()=>{try{const target=ownerTrack.id===track.id?state:loadProgress(localStorage,ownerTrack).state;if(!target.journal.some(n=>n.id===note.id))target.journal.unshift(note);if(ownerTrack.id===track.id){if(!save())return;notes();}else saveProgress(localStorage,ownerTrack,target);toast(ownerTrack.title+' note restored.');}catch{toast('Could not restore the note in this browser.');}},{once:true});$('#toast').append(undo);$('#toast').classList.add('show');return;}
});
document.addEventListener('change',async e=>{
 if(e.target.matches('[data-mission]')){state.project[e.target.dataset.mission]=e.target.checked;save();return project();}
 if(e.target.id==='import-file'){const file=e.target.files?.[0];if(!file)return;if(file.size>5_000_000)return toast('This file is too large to be a progress backup.');try{const imported=parseBackup(JSON.parse(await file.text()),track,{allowLegacyPython:track.id==='python'});if(!window.confirm((imported.legacy?'Migrate this legacy version 1 Python backup? ':'Import this version 2 '+track.title+' backup? ')+'This replaces only '+track.title+' progress in this browser. Export your current progress first if you want to keep it.'))return;state=imported.state;readBlocked=false;rawRecovery=null;const saved=save();settings();toast(saved?'Your '+track.title+' progress backup is restored.':'Backup loaded for this session. Browser storage is unavailable; export before leaving.');}catch(err){toast('Could not import: '+err.message);}}
});

route();
if(migrationNotice)toast('Existing Python progress migrated to version 2. The original browser data is kept.');

// In SQL's place for the first release: Pip asks which language to learn next.
function pipNextHTML(){return `<section class="pip-next" aria-labelledby="pip-next-title">${mascot('wave','pip-small')}<div><h2 id="pip-next-title">What should Pip learn next?</h2><p>I only speak Python so far. Which language should I learn next?</p><a class="button secondary" href="${mailto('Language suggestion')}">Suggest a language</a></div></section>`;}
function trackPicker(){
 // With one language there is nothing to switch to.
 if(!multiLanguage){history.replaceState(null,'','#start');return getStarted();}
 shell(`<div class="page-heading compact"><h1>Choose your language.</h1><p>The selected language applies to Home, Chapters, Projects, Playground, Notes and backups. Switching keeps each language’s starting check, drafts, reviews and project records separate. Pip is your shared guide.</p></div><div class="exercise-grid">${TRACKS.filter(t=>t.status==='implemented').map(t=>`<article class="settings-card"><span class="small-label">${t.badge}</span><h2>${t.title}</h2><p>${t.scope}</p>${t.status==='implemented'?`<button class="button ${t.id===track.id?'secondary':'primary'}" data-action="select-track" data-id="${t.id}">${t.id===track.id?'Continue':'Start'} ${t.title}</button>`:'<p class="muted">Planned. It doesn’t run in the browser yet.</p>'}</article>`).join('')}</div>`,'tracks');
}
function sqlFixtureHTML(){
 const tables=[...SQL_TABLES].reverse().map(table=>`<div class="fixture-table-scroll" role="region" tabindex="0" aria-label="${esc(table.name)} fixture table, scroll horizontally if needed"><table class="fixture-table"><caption>${esc(table.name)}: ${table.rows.length} invented rows</caption><thead><tr>${table.columns.map(name=>`<th scope="col">${esc(name)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(row=>`<tr>${row.map(value=>`<td>${value===null?'<abbr title="Missing or unknown value">NULL</abbr>':esc(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
 return `<details class="concept-details sql-fixtures"><summary>View the invented library tables</summary><p>These are entirely synthetic books and members. Every run starts from the same fresh tables. A book’s borrower_id matches a member’s id; NULL means there is no borrower recorded.</p>${tables}<details class="fixture-setup"><summary>Advanced: full database setup SQL</summary><pre class="activity-example">${esc(SQL_FIXTURE.trim())}</pre></details></details>`;
}
function sqlLab(){
 active=null;session=null;
 const code=state.drafts.sandbox??'SELECT title, genre FROM books;';
 shell(`<div class="page-heading compact"><h1>Playground</h1><p>Try a query in the invented library. Experiments are separate from your checked exercise progress. The database resets on every run. This foundation accepts one read-only query.</p></div>${sqlFixtureHTML()}<section class="editor-card"><div class="editor-title dark"><span>${ic('code')}playground.sql</span><span>SQLite 3.54.1, running in your browser</span></div><div class="editor-body"><div class="line-numbers" aria-hidden="true">${code.split('\n').map((_,i)=>i+1).join('\n')}</div><textarea name="code" id="code-editor" aria-describedby="editor-shortcuts" maxlength="50000" aria-label="SQL query editor" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(code)}</textarea></div><small id="editor-shortcuts" class="editor-shortcuts">Tab indents. Press Escape, then Tab to move forward; Shift+Tab moves back. Ctrl/⌘+Enter runs your code.</small><div class="editor-toolbar"><div id="run-controls">${sandboxRunControls()}</div><button class="text-button" data-action="download-code">${ic('download')}Download SQL</button></div></section><section class="feedback-panel" id="feedback" aria-live="polite">${feedbackHTML()}</section>`,'lab');bindEditor();
}
function sqlProject(){
 shell(`<div class="page-heading compact"><h1>Projects</h1><p>One SQL foundation mission: a library report you can explain. Use the invented tables to report how many books each member has borrowed, including members with none. Add a second query showing available books by genre. Explain duplicates, NULL and the join key in your field notes.</p></div>${sqlFixtureHTML()}<section class="settings-card"><h2>Build it independently</h2><p>Predict the totals, write the queries, then change the fixture in your own editor and check your explanation still holds. Ticking the box records your own work; Fieldwork doesn’t check it.</p><button class="button secondary" data-action="exercise" data-id="sql-left-join">Practise the building block</button><label class="mission-check"><input type="checkbox" data-mission="p1" ${state.project.p1?'checked':''}> Report written and explained</label></section>`,'project');
}
