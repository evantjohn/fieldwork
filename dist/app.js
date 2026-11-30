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
let track=getTrack('python');
try{const selected=localStorage.getItem('fieldwork-active-track');if(selected && getTrack(selected).status==='implemented')track=getTrack(selected);}catch{}
let STAGES=track.stages,TASKS=track.tasks,DIAGNOSTIC=track.diagnostic;
function readProgress(){
 storageOK=true;readBlocked=false;rawRecovery=null;
 try{const loaded=loadProgress(localStorage,track);state=loaded.state;migrationNotice=loaded.migrated;}
 catch{state=freshState();storageOK=false;readBlocked=true;try{rawRecovery=localStorage.getItem(track.progressNamespace)??(track.id==='python'?localStorage.getItem(LEGACY_PYTHON_KEY):null);}catch{}}
}
readProgress();
let active=null,session=null,worker=null,runId=0,runTimer=null,loadTimer=null,busy=false,runTrace=false,navOpen=false;
let feedback=null,traceResult=null,traceIndex=0,submittedCode='';
let homeInline=false,beginnerSupport=false,resetDraft=null,activityOrigin=null;
function save(){
 if(readBlocked){toast('Existing saved data is kept. Import a valid backup in Settings & backups before saving new progress.');return false;}
 try{saveProgress(localStorage,track,state);storageOK=true;return true;}
 catch{storageOK=false;toast('Progress could not be saved. Export a backup before leaving.');return false;}
}
function activateTrack(id){
 const next=getTrack(id);if(next.status!=='implemented')return toast('This track is still planned.');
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
 ['home','home','Home','About FieldWork'],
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
function isNewLearner(){return !state.diagnostic?.finished&&!state.records.some(r=>r.mode!=='diagnostic');}
function guideDialog(){return `<dialog id="guide-dialog" aria-labelledby="guide-title"><div class="dialog-heading"><div>${mascot('wave','pip-small')}<span class="eyebrow">HELP FROM PIP</span></div><button class="icon-button" data-action="close-guide" aria-label="Close learning guide">${ic('close')}</button></div><h2 id="guide-title">Find your way around Fieldwork.</h2><p class="guide-intro">Home introduces FieldWork. Get started helps you choose Python or SQL and a starting route. My learning keeps your next practice, saved work and reviews together.</p><div class="guide-nav-list">${nav.map(([id,icon,label,description])=>`<a href="#${id}" data-action="guide-link">${ic(icon)}<span><strong>${label}</strong><small>${description}</small></span>${ic('chevron')}</a>`).join('')}</div><p class="guide-intro">Projects help you apply the building blocks. Playground experiments are separate from checked exercise progress. Reflections you save after an exercise appear in Notes.</p><p class="guide-links"><a href="#about" data-action="guide-link">How Fieldwork works</a><a href="#settings" data-action="guide-link">${track.title} settings & backups</a></p><details class="brand-story"><summary>Why Fieldwork, Pip and the logo?</summary><p>Fieldwork means learning by doing: investigating real questions and using your skills in projects. Notes are the things you work out along the way.</p><p>Pip nods to Python’s pip package installer, and to a small seed growing into something bigger. His leaf antenna carries that idea. The logo is a playful, winding f for Fieldwork. Its green stepping stone represents your next small step in the learning journey.</p></details><p class="guide-disclosure">Pip is a scripted learning companion. The exercises and tips are written in advance; there is no AI chat connected.</p><button class="button primary full" data-action="close-guide">Got it ${ic('check')}</button></dialog>`;}
function setReadingSize(value){
 state.settings.textSize=value==='large'?'large':'comfortable';save();
 document.documentElement.dataset.textSize=state.settings.textSize;
 document.querySelectorAll('[data-action="text-size"]').forEach(b=>b.setAttribute('aria-pressed',state.settings.textSize==='large'));
 document.querySelectorAll('[data-action="reading-size"]').forEach(b=>{const selected=b.dataset.value===state.settings.textSize;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',selected);});
}
function shell(content,route){
 route=routeName(route);
 const entry=route==='home'||route==='start',platform=entry||route==='learning';
 document.body.classList.remove('is-focused');
 const navLink=([id,icon,label,description])=>`<a class="nav-item ${route===id?'active':''}" href="#${id}" ${route===id?'aria-current="page"':''}>${ic(icon)}<span><strong>${label}</strong><small>${description}</small></span></a>`;
 const navMarkup=nav.map((item,index)=>`${index===0?'<div class="nav-group-label">LEARNING</div>':index===3?'<div class="nav-group-label nav-group-secondary">TOOLS</div>':''}${navLink(item)}`).join('');
 const platformLinks=[['home','Home'],['start','Get started'],['learning','My learning']].map(([id,title])=>`<a class="nav-item ${route===id?'active':''}" href="#${id}" ${route===id?'aria-current="page"':''}><strong>${title}</strong></a>`).join('');
 const tools=`<details class="platform-tools"><summary>Learning tools</summary><div>${nav.filter(n=>!['home','learning'].includes(n[0])).map(navLink).join('')}${utilityNav.map(navLink).join('')}<a class="nav-item" href="#tracks">Change language</a></div></details>`;
 const pageTitle=[...nav,...utilityNav].find(n=>n[0]===route)?.[2]||(route==='tracks'?'Languages':route==='start'?'Get started':'Home');
 $('#app').innerHTML=`<aside id="main-navigation" class="sidebar ${platform?'platform-navigation':''} ${navOpen?'open':''}">
 <a class="brand" href="#home" aria-label="FieldWork Home"><img src="./brand-mark.svg" alt="" width="42" height="42"><span>FieldWork<span class="brand-sub">A LITTLE PRACTICE. A LASTING SKILL.</span></span></a>
 ${entry?'':`<a class="language-pill" href="#tracks" aria-label="Change language"><span class="python-dot">${track.badge}</span><div><strong>${track.title}</strong><span>Change language</span></div></a>`}
 <nav aria-label="Main navigation">${platform?platformLinks:navMarkup}</nav>
 <div class="sidebar-bottom"><button class="pip-help" data-action="guide" aria-label="Help from Pip">${mascot('wave','pip-tiny')}<span><strong>Help from Pip</strong><small>Find your way around</small></span>${ic('chevron')}</button>${platform?tools:`<nav aria-label="Help and settings">${utilityNav.map(navLink).join('')}</nav>`}</div></aside>
 <div class="mobile-top"><a href="#home" class="mobile-brand"><img src="./brand-mark.svg" width="32" height="32" alt=""> FieldWork</a><button class="icon-button" data-action="nav" aria-label="Toggle navigation" aria-controls="main-navigation" aria-expanded="${navOpen}">${ic(navOpen?'close':'menu')}</button></div>
 <div class="page"><header class="topbar"><div class="breadcrumb"><a href="#${entry?'home':'learning'}">${entry?'FieldWork':track.title}</a><span>/</span>${pageTitle}</div><div class="topbar-actions"><button class="text-button reading-toggle" aria-label="Larger text" data-action="text-size" aria-pressed="${state.settings.textSize==='large'}"><span aria-hidden="true" class="aa-icon">Aa</span><span>Larger text</span></button></div></header>
 <main id="main" tabindex="-1">${!storageOK?'<div class="notice">Progress could not be read or saved. Existing saved data is kept. Use Settings & backups to download saved data or import a valid backup.</div>':''}${content}</main><footer><span>Made for small starts & big possibilities.</span><span>Fieldwork · <a href="./privacy.html">Privacy</a> · <a href="./licenses.html">Licences</a></span></footer></div>${guideDialog()}`;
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
 for(const candidate of TRACKS.filter(t=>t.status==='implemented'&&t.id!==track.id)){
  try{const raw=localStorage.getItem(candidate.progressNamespace);if(raw&&hasSavedLearning(parseBackup(JSON.parse(raw),candidate).state))return candidate;}catch{}
 }
 return null;
}
function welcome(){
 homeInline=false;active=null;session=null;
 const returning=returningTrack();
 shell(`<div class="welcome-page"><section class="welcome-intro" aria-labelledby="welcome-title"><div><h1 id="welcome-title">Learn to write code.<br>Build understanding that stays.</h1><p class="welcome-definition">FieldWork is a free place to learn Python and SQL through explanations, small exercises and useful feedback.</p><p>Start from the beginning, or strengthen ideas you’ve met before. Practise writing, reading and debugging code at your own pace.</p><div class="welcome-actions"><a class="button primary" href="#start">Get started ${ic('arrow')}</a>${returning?`<button class="button secondary" data-action="continue-learning" data-id="${returning.id}">Continue learning ${ic('arrow')}</button><span class="returning-caption">Your ${returning.title} learning is saved on this device.</span>`:''}</div><p class="welcome-access">Free to learn · No login required</p></div><div class="welcome-pip">${mascot('wave','pip-welcome-guide')}<p>I’m Pip. A little help<br>when you need it.</p></div></section><section class="welcome-method" aria-labelledby="method-title"><h2 id="method-title">Small steps. More independent practice.</h2><ol><li><h3>Understand an idea</h3><p>Read an explanation and an example. Start with the basics or find a comfortable starting point.</p></li><li><h3>Try it for yourself</h3><p>Predict, write and debug code. Run checks, use a hint and learn from the feedback.</p></li><li><h3>Return and apply it</h3><p>Revisit earlier concepts, keep notes and bring skills together in small project missions.</p></li></ol><a class="text-link" href="#about">More about the learning approach ${ic('arrow')}</a></section><section class="welcome-languages"><h2>Two ways to begin</h2><p><strong>Python</strong> — learn programming with values, decisions, loops and practical data tasks.</p><p><strong>SQL</strong> — learn to ask questions of data, from selecting rows to summaries and simple joins.</p><p class="muted">Python has 75 exercises. SQL is a small, nine-query foundation. Java is planned.</p></section></div>`,'home');
}
function getStarted(id){
 const selected=TRACKS.find(t=>t.id===id&&t.status==='implemented');
 if(id&&!selected){history.replaceState(null,'','#start');}
 if(selected&&track.id!==selected.id)activateTrack(selected.id);
 homeInline=false;active=null;session=null;
 shell(`<div class="start-page ${selected?'has-selection':''}"><div class="page-heading"><h1>Get started</h1><p>Choose what you’d like to learn. Then pick the starting route that suits you.</p></div><div class="start-languages" aria-label="Choose a language">${TRACKS.filter(t=>t.status==='implemented').map(t=>`<a href="#start/${t.id}" class="start-language ${selected?.id===t.id?'selected':''}" ${selected?.id===t.id?'aria-current="page"':''}><h2>${t.title}${selected?.id===t.id?`<span>${ic('check')}Selected</span>`:''}</h2><p>${t.id==='python'?'Write programs, solve small problems and work with data.':'Ask questions of tables: select, filter, summarise and join data.'}</p><small>${t.scope}</small></a>`).join('')}</div>${selected?`<section class="start-routes" aria-labelledby="start-route-title"><h2 id="start-route-title">How would you like to begin ${selected.title}?</h2><div><article><h3>Start from the basics</h3><p>Open the first ${selected.title} exercise with a chapter explanation and example ready to read before you attempt it.</p><button class="button primary" data-action="basics">Start ${selected.title} basics ${ic('arrow')}</button></article>${selected.diagnostic.length?`<article><h3>Find my starting point</h3><p>Try the ${selected.diagnostic.length}-${selected.id==='sql'?'query':'question'} starting check · about ${selected.id==='python'?'10–15':'5–10'} minutes. It’s not a grade: skip anything unfamiliar and get a recommended chapter. ${state.diagnostic&&!state.diagnostic.finished?'Your unfinished check will resume.':''}</p><button class="button secondary" data-action="diagnostic">${state.diagnostic&&!state.diagnostic.finished?'Continue':'Start'} ${selected.title} starting check ${ic('arrow')}</button></article>`:''}</div></section>`:'<p class="start-prompt">Select Python or SQL above to see your starting options.</p>'}<p class="start-footnote">No account needed. You can change language later; each track keeps its own saved work.</p><a href="#learning" class="text-link">Already learning? Open My learning ${ic('arrow')}</a></div>`,'start');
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

function getStats(){const r=state.records.filter(r=>r.mode!=='diagnostic');return {solved:new Set(r.filter(r=>r.pass).map(r=>r.taskId)).size,independent:r.filter(r=>r.pass&&!r.assisted&&['code','debug'].includes(taskOf(r.taskId)?.type)).length,days:new Set(r.map(r=>dayKey(r.at))).size,retained:STAGES.filter(s=>statsFor(s.id,state,TASKS).level==='retained').length};}
function learning(){
 homeInline=false;active=null;session=null;
 const due=STAGES.filter(stage=>statsFor(stage.id,state,TASKS).isDue);
 const totals=getStats(),home=homePlan(state,STAGES,TASKS),current=stageOf(home.currentStage);
 const draft=TASKS.find(t=>typeof state.drafts[t.id]==='string');
 const draftResume=!!draft&&!['assessment-resume','resume','done'].includes(home.phase);
 const assessment=!draftResume&&(home.phase==='assessment'||home.phase==='assessment-resume');
 const resuming=home.phase==='resume',finished=home.phase==='done';
 const title=draftResume?'Continue your saved exercise':assessment?(home.phase==='assessment-resume'?'Continue your starting check':'Find your starting point'):finished?'Today’s practice is complete.':resuming?'Continue your daily practice':'Your next practice session';
 const body=draftResume?`Your draft for ${draft.title} is saved. Pick up the same exercise and run your next attempt.`:assessment?`${DIAGNOSTIC.length} short challenges help choose a comfortable starting chapter. Try what you can and skip anything unfamiliar.`:finished?'Your work is saved. Come back tomorrow for another short session, or browse a chapter at your own pace.':resuming?`${home.queue.length} challenge${home.queue.length===1?'':'s'} left. Continue from the next unfinished question in your saved session.`:`Start with ${current.title.toLowerCase()}. Your session combines new practice with any topics ready for review.`;
 const cta=draftResume?'Continue my draft':assessment?(home.phase==='assessment-resume'?'Continue my starting check':'Find my starting point'):finished?'Browse chapters':resuming?'Continue my practice':'Start today’s practice';
 const action=draftResume?'resume-draft':assessment?'diagnostic':finished?'journey':'daily';
 const projectCopy=track.id==='python'?'Apply your Python skills in a small analysis, built through six guided missions.':'Apply your SQL foundation in one library-report mission.';
 shell(`<div class="home-page learning-page"><section class="home-intro" aria-labelledby="home-title"><div><h1 id="home-title">My learning</h1><p>${track.title} · Your saved progress, next practice and earlier ideas to revisit.</p><p class="track-summary"><strong>${track.title}${track.id==='sql'?' foundation':''}</strong><span>${track.scope}</span></p></div><div class="pip-welcome"><div class="pip-introduction"><strong>${assessment?'Hi, I’m Pip.':finished?'Nice work.':'Ready when you are.'}</strong><span>${assessment?'One small step at a time.':finished?'Let the ideas settle.':'Let’s pick up from here.'}</span></div>${mascot(finished?'celebrate':'wave','pip-hero')}</div></section>
 <section class="focus-card home-next ${finished?'is-finished':''}" aria-labelledby="next-step-title"><div class="focus-copy"><h2 id="next-step-title">${title}</h2><p>${body}</p><div class="focus-meta">${assessment?`<span>${ic('clock')}About ${track.id==='python'?'10–15':'5–10'} minutes</span><span>${ic('code')}${home.phase==='assessment-resume'?`${home.diagnosticDone} of ${DIAGNOSTIC.length} checkpoints saved`:DIAGNOSTIC.length+' short challenges'}</span>`:finished?`<span>${ic('check')}Ready for your next visit</span>`:`<span>${ic('clock')}About ${state.settings.minutes} minutes</span><span>${ic('code')}${home.queue.length} challenge${home.queue.length===1?'':'s'}</span>`}</div><div class="focus-actions"><button class="button primary main-cta" data-action="${action}">${cta}${ic('arrow')}</button>${assessment?'<button class="link-button quiet-link" data-action="basics">New to coding? Start with the basics</button>':finished?'<button class="link-button quiet-link" data-action="daily">Do a little extra practice</button>':''}</div><p class="focus-reassurance">${assessment?'A starting point, not a grade. You can skip a question at any time.':finished?'There’s no streak to protect and no catching-up debt.':'Your draft is saved as you go. Ask Pip for a nudge when you need one.'}</p></div>
 <div class="home-context">${assessment?`<strong>What happens next?</strong><p>Get a recommended starting chapter. My learning then picks a short practice session for you.</p><a class="text-link" href="#chapters">Preview ${track.title} chapters ${ic('arrow')}</a>`:finished?`<strong>Keep what you worked out.</strong><p>Your reflections are in Notes. Projects help you apply the building blocks.</p><a class="text-link" href="#notes">Read your notes ${ic('arrow')}</a>`:`<strong>Your current topic</strong><p>${current.title}</p><a class="text-link" href="#chapter/${current.id}">Read the chapter ${ic('arrow')}</a>${!resuming?`<details class="home-session-length"><summary>Session length · ${state.settings.minutes} minutes</summary><p>Choose 2, 4 or 6 challenges. These are estimates, not countdowns.</p><div class="time-options" aria-label="Daily session length">${[5,15,25].map(n=>`<button data-action="minutes" data-value="${n}" aria-pressed="${state.settings.minutes===n}" class="${state.settings.minutes===n?'selected':''}">${n} min</button>`).join('')}</div></details>`:''}`}</div></section>
 <p class="home-trust"><span>Free to learn</span><span>No learner account</span><span>Saved on this device</span><a href="#settings">Back up ${track.title} progress</a></p>
 ${!assessment&&!finished?`<details class="session-preview"><summary>What’s in this session?</summary><ol>${home.queue.map(item=>`<li><span>${esc(taskOf(item.id).title)}</span><small>${item.reason==='Spaced recall'?'Revisit an earlier idea':esc(stageOf(taskOf(item.id).stage).title)}</small></li>`).join('')}</ol></details>`:''}
 <section class="learning-reviews"><h2>Ready to revisit</h2>${due.length?`<p>These concepts are due for another attempt. Today’s practice includes reviews alongside your next steps.</p><ul>${due.map(stage=>`<li><a href="#chapter/${stage.id}">${esc(stage.title)}</a></li>`).join('')}</ul>`:'<p>No concepts are due for review right now. Earlier ideas will return here after a gap.</p>'}</section>
 <section class="home-map" aria-labelledby="home-map-title"><h2 id="home-map-title">Your learning tools</h2><ul class="home-flow"><li>${ic('map')}<div><h3><a href="#chapters">Chapters</a></h3><p>Browse ${track.title} topics, read an example and choose a challenge.</p></div></li><li>${ic('leaf')}<div><h3><a href="#projects">Projects</a></h3><p>${projectCopy}</p></div></li></ul><p class="home-tools">For your own experiments, open the <a href="#playground">Playground</a>. Keep explanations and useful mistakes in <a href="#notes">Notes</a>.</p></section>
 ${totals.days?`<section class="stats-row" aria-label="Your progress">${statBox(totals.solved,totals.solved===1?'exercise completed':'exercises completed','code')}${statBox(totals.days,totals.days===1?'day of practice':'days of practice','clock')}${statBox(totals.retained,totals.retained===1?'topic retained':'topics retained','leaf')}</section>`:''}</div>`,'learning');

}

function journey(){
 const current=recommendedStage(state,STAGES,TASKS);
 const done=homePlan(state,STAGES,TASKS).phase==='done';
 shell(`<div class="page-heading"><div class="eyebrow">YOUR ${track.title.toUpperCase()} TRAIL</div><h1>Chapters</h1><p>Browse ${track.title} topics and choose a challenge. For a session picked for you, return to <a href="#learning">My learning</a>.</p></div><section class="journey-recommendation">${mascot('calm','pip-small')}<div><strong>${done?'Today’s daily practice is complete.':isNewLearner()?'Not sure where to begin?':'You don’t have to choose your own exercises.'}</strong><p>${done?'Explore any chapter below, or return tomorrow for your next session.':isNewLearner()?'The starting check will recommend your first chapter.':'My learning combines your next steps with topics ready for review.'}</p></div><button class="button primary" data-action="${done?'today':isNewLearner()?'diagnostic':'daily'}">${done?'Back to My learning':isNewLearner()?'Find my starting point':'Start my daily practice'}${ic('arrow')}</button></section><div class="journey-legend"><span><i class="legend-dot new"></i>Not started</span><span><i class="legend-dot practising"></i>Practising</span><span><i class="legend-dot recalling"></i>Recalled on different days</span><span><i class="legend-dot retained"></i>Retained</span></div><details class="progress-explainer"><summary>How completion and recall differ</summary><p>Completed means the exercise checks passed, with or without help. Recalled later means independent coding on two different days and two tasks. Retained needs three days, three tasks and a gap of at least seven days. These are practical signals, not a validated measure of mastery.</p></details><div class="journey-list">${STAGES.map((s,i)=>{const st=statsFor(s.id,state,TASKS);return `${i===0||STAGES[i-1].tag!==s.tag?`<h2 class="chapter-group-title">${s.tag}</h2>`:''}<article class="journey-card ${current===s.id?'recommended':''}"><div class="journey-number">${String(i+1).padStart(2,'0')}</div><div class="journey-copy"><div class="eyebrow">${s.tag}${current===s.id?'<span class="inline-pill">YOUR NEXT CHAPTER</span>':''}</div><h3>${s.title}</h3><p>${s.description}</p><div class="chapter-meta"><span>${st.solved} / ${st.total} completed</span><span class="status-tag ${st.level}">${prettyLevel[st.level]}</span>${st.due?`<span>${st.isDue?'Ready for recall':'Next review: '+formatDay(st.due)}</span>`:''}</div></div><button class="button secondary" data-action="stage" data-id="${s.id}">Explore chapter ${ic('arrow')}</button></article>`}).join('')}</div><div class="future-card"><div>${ic('flag')}<h2>One Fieldwork. More ways to code.</h2><p>Python has 75 exercises. SQL has a small, executable foundation. Java is planned.</p><a class="button secondary" href="#tracks">Choose a language ${ic('arrow')}</a></div></div>`,'journey');
}
function formatDay(d){return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'Europe/London'}).format(new Date(d+'T12:00:00Z'));}
function chapter(id){const s=stageOf(id);if(!s){history.replaceState(null,'','#chapters');return journey();}const st=statsFor(id,state,TASKS);
 const chapterTasks=TASKS.filter(t=>t.stage===id);const passed=new Set(state.records.filter(r=>r.pass&&r.mode!=='diagnostic').map(r=>r.taskId));const next=chapterTasks.find(t=>!passed.has(t.id))||chapterTasks.find(t=>['code','debug'].includes(t.type))||chapterTasks[0];
 shell(`<div class="back-row"><a href="#chapters">← All chapters</a><button class="text-button" data-action="pin" data-id="${id}">${state.pin===id?'Use automatic recommendations':'Focus my daily practice here'}</button></div><div class="page-heading compact"><div class="eyebrow">CHAPTER ${String(STAGES.indexOf(s)+1).padStart(2,'0')} / ${s.tag}</div><h1>${s.title}</h1><p>${s.description}</p></div><section class="lesson-grid"><div class="lesson-copy"><span class="small-label">THE IDEA</span><p>${s.lesson}</p><div class="goal-box">${ic('flag')}<div><strong>You’re working toward</strong><p>${s.goal}</p></div></div></div><div class="worked-example"><div class="editor-title"><span>A small worked example</span><button class="text-button" data-action="example" data-id="${id}">Try in Playground ${ic('arrow')}</button></div><pre><code>${esc(s.example)}</code></pre></div></section><section class="chapter-start">${mascot('calm','pip-small')}<div><span class="eyebrow">YOUR NEXT CHALLENGE</span><h2>${esc(next.title)}</h2><p>Use the idea and worked example above, then have a go. You can return to them whenever you need to.</p></div><button class="button primary" data-action="exercise" data-id="${next.id}">Start this challenge ${ic('arrow')}</button></section><div class="section-heading"><h2>Learn it by doing it</h2><span class="muted">${st.solved} of ${st.total} completed</span></div><div class="exercise-grid">${TASKS.filter(t=>t.stage===id).map((t,i)=>{const rows=state.records.filter(r=>r.taskId===t.id&&r.mode!=='diagnostic'),last=rows.at(-1);return `<button class="exercise-card" data-action="exercise" data-id="${t.id}"><div class="exercise-top"><span class="type-tag">${typeName[t.type]}</span><span class="exercise-status ${last?.pass?'done':''}">${last?.pass?ic('check'):String(i+1).padStart(2,'0')}</span></div><h3>${t.title}</h3><p>${esc(t.prompt.slice(0,125))}${t.prompt.length>125?'…':''}</p><div class="exercise-bottom">${t.project?'<span class="green">Project bridge</span>':`<span>${last?last.pass?(last.assisted?'Completed with support':'Independent attempt passed'):'Ready for another try':'Ready when you are'}</span>`}${ic('arrow')}</div></button>`}).join('')}</div><p class="chapter-connections">Apply this topic in <a href="#projects">Projects</a>, or experiment in the <a href="#playground">Playground</a>.</p><div class="notice subtle">Completed records exercises whose checks passed, with or without help. “Retained” needs independent coding on at least three different days, three distinct exercises and a gap of at least seven days. This is a practical learning signal, not a validated assessment.</div>`,'journey');}
function startDiagnostic(){if(!state.diagnostic||state.diagnostic.finished)state.diagnostic={finished:false,results:[],at:new Date().toISOString()};save();const index=Math.min(state.diagnostic.results.length,DIAGNOSTIC.length-1);session={kind:'diagnostic',queue:DIAGNOSTIC.map(id=>({id,reason:'Starting check'})),index,results:state.records.filter(r=>r.mode==='diagnostic'&&r.at>=state.diagnostic.at)};openTask(session.queue[index].id);}
function startDaily(){const today=dayKey();const previous=state.sessions[today];let queue=previous?.queue?.filter(x=>taskOf(x.id)&&!previous.completed?.includes(x.id));
 if(queue?.length&&!previous.finished){session={kind:'daily',queue,index:0,results:[]};return openTask(queue[0].id);}
 if(!queue?.length||previous.finished)queue=buildSession(state,STAGES,TASKS);
 if(!queue.length){toast('You’ve explored everything available today. Pick any chapter for an extra attempt.');return go('journey');}
 state.sessions[today]={queue,finished:false,completed:[]};save();session={kind:'daily',queue,index:0,results:[]};openTask(queue[0].id);
}
function createAttempt(t){const id=t.id;return {id,attempts:0,assisted:!!state.draftSupport[id],hintCount:0,confidence:null,passed:false,choice:null,order:t.type==='parsons'?t.lines.map((_,i)=>i).sort((a,b)=>((a*13+7)%t.lines.length)-((b*13+7)%t.lines.length)):null,startedAt:Date.now(),solutionShown:false,firstOutcome:null};}
function openTask(id){if(location.hash!=='#practice')activityOrigin=location.hash.startsWith('#start')?location.hash:location.hash==='#learning'?'#learning':null;homeInline=false;const t=taskOf(id);if(!t)return;if(busy)stopRun(false);feedback=null;traceResult=null;active=createAttempt(t);
 if(t.type==='parsons'&&active.order.every((v,i)=>v===i))active.order.reverse();
 if(location.hash==='#practice'){renderPractice();$('#main')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}else location.hash='practice';}
function runControls(){return `<button class="button run-button" data-action="run" ${busy?'disabled':''}>${ic('play')}<span data-run-label>${busy?'Preparing…':'Run & check'}</span><kbd>⌘ ↵</kbd></button>${busy?`<button class="button secondary" data-action="stop">${ic('stop')}Stop</button>`:''}`;}
function completionLabel(){
 const last=session&&session.index===session.queue.length-1;
 return homeInline&&!session?'Save attempt & return Home':session?.kind==='diagnostic'?(last?'See my starting point':'Next checkpoint'):session?(last?'Finish my session':'Next challenge'):'Save & return to chapter';
}
function activityShell(content){
 if(homeInline){$('#home-workspace').innerHTML='<p class="home-practice-label">'+(session?'Continue your saved daily practice':'Try a '+track.title+' challenge · saved as chapter practice')+'</p>'+content.replaceAll('<h1>','<h2>').replaceAll('</h1>','</h2>');return;}
 const t=taskOf(active.id);
 const back=session?'#learning':activityOrigin||'#chapter/'+t.stage;
 const exitLabel=session?'Exit to My learning':activityOrigin?.startsWith('#start')?'Back to Get started':activityOrigin==='#learning'?'Back to My learning':'Back to chapter';
 const label=session?`${session.kind==='diagnostic'?'Starting check':'Daily practice'} · ${session.index+1} of ${session.queue.length}`:'One small challenge';
 const percent=session?session.index/session.queue.length*100:0;
 $('#app').innerHTML=`<div class="activity-page"><header class="activity-header"><a href="${back}" class="activity-exit" aria-label="${exitLabel}">${ic('close')}<span>${exitLabel}</span></a><div class="activity-position"><span>${track.title} · ${label}</span>${session?`<div class="activity-progress" role="progressbar" aria-label="Questions completed" aria-valuemin="0" aria-valuemax="${session.queue.length}" aria-valuenow="${session.index}"><span style="width:${percent}%"></span></div>`:''}</div><button class="text-button reading-toggle" data-action="text-size" aria-label="Larger text" aria-pressed="${state.settings.textSize==='large'}"><span class="aa-icon" aria-hidden="true">Aa</span><span>Larger text</span></button></header><main id="main" tabindex="-1">${!storageOK?'<div class="notice">Progress could not be read or saved. Existing saved data is kept. Use Settings & backups to download saved data or import a valid backup.</div>':''}${content}</main></div>`;
 document.body.classList.remove('menu-open');
 document.body.classList.add('is-focused');
 document.documentElement.dataset.textSize=state.settings.textSize||'comfortable';
}
function activityToolsHTML(t,s){
 return `<details class="activity-tools" id="activity-tools" ${active.attempts||active.solutionShown?'':'hidden'}><summary>More help & tools</summary>${['code','debug'].includes(t.type)?`<div class="activity-tool-buttons">${track.supportsTrace?`<button class="text-button" data-action="trace">${ic('map')}Follow the code step by step</button>`:''}<button class="text-button" data-action="reset-code">${ic('refresh')}Reset to the starter code</button><button class="text-button" data-action="solution">Study an example solution</button></div>${active.solutionShown?`<div class="solution-box"><strong>An example to study</strong><pre>${esc(t.solution)}</pre><p>Try rebuilding the idea on another day to check what you remember.</p></div>`:''}`:''}</details>`;
}
function activityResultHTML(){
 const t=taskOf(active.id),diagnostic=session?.kind==='diagnostic';
 const explanation=t.explanation||feedback?.message||'Your solution passed the checks for this question.';
 const review=t.type==='predict'?`<pre>${esc(t.source)}</pre>`:t.type==='parsons'?`<pre>${esc(active.order.map(i=>t.lines[i]).join('\n'))}</pre>`:`<pre>${esc(state.drafts[t.id]??t.starter)}</pre>`;
 return `<div class="activity-result-intro">${mascot('celebrate','pip-result')}<div><span class="eyebrow">PIP · THAT WORKS!</span><${homeInline?'h2':'h1'} id="result-title" tabindex="-1">${diagnostic&&session.index===session.queue.length-1?'Ready for your starting point?':'One useful idea, worked out.'}</${homeInline?'h2':'h1'}><p class="result-status">${ic('check')}${t.type==='predict'?'Prediction checked':t.type==='parsons'?'Order checked':feedback.checks.length+' check'+(feedback.checks.length===1?'':'s')+' passed'}</p></div></div><div class="activity-explanation"><p>${esc(explanation)}</p></div>${active.assisted?'<p class="activity-support-note">This attempt counts as supported, so this chapter comes back for review tomorrow.</p>':''}<div id="result-trace-panel"></div><button class="button primary activity-continue" data-action="complete">${completionLabel()}${ic('arrow')}</button><details class="activity-review"><summary>Look back at this question</summary>${review}${feedback?.output?`<h3>Your printed output</h3><pre>${esc(feedback.output)}</pre>`:''}${feedback?.checks?.length?`<div class="checks">${feedback.checks.map(c=>`<div class="check pass"><span>✓</span><strong>${esc(c.label)}</strong></div>`).join('')}</div>`:''}</details>${!diagnostic?`<details class="activity-reflection"><summary>Save an insight to Notes (optional)</summary><label for="reflection-text">What made the idea click?</label><textarea name="reflection" autocomplete="off" id="reflection-text" rows="2" aria-label="Reflection in your own words" placeholder="I noticed that…"></textarea><div class="confidence-options" aria-label="Optional confidence check">${[['unsure','A bit unsure'],['getting-there','Getting there'],['confident','I’ve got this']].map(([value,label])=>`<button data-action="confidence" data-value="${value}" aria-pressed="${active.confidence===value}" class="${active.confidence===value?'selected':''}">${label}</button>`).join('')}</div><small>Your note is added to ${track.title} Notes when you continue. It stays on this device and is not graded.</small></details>`:''}`;
}
function runSummaryHTML(){
 if(!feedback||busy||active?.passed)return '';
 if(feedback.error||feedback.outdated||feedback.checks?.some(c=>!c.pass))return `This run needs attention. <button class="text-button" data-action="read-feedback">Read feedback ${ic('arrow')}</button>`;
 return '';
}
function errorGuidance(error){
 if(track.id==='sql')return 'Compare the table and column names with the fixture above. Change one part of your query, then run it again.';
 if(error.includes('NameError'))return 'Python could not find a name used on this line. Check its spelling and whether it has been assigned a value before this line runs.';
 if(error.includes('SyntaxError'))return 'Python could not read this line. Check the marked position, matching brackets, quotes and any missing colon.';
 if(error.includes('IndentationError'))return 'Check which lines belong inside the same block. Their indentation needs to agree.';
 return 'Read the last line of the error, then compare the indicated line with your code. Your draft is kept; change one thing and try again.';
}
function activityFeedbackHTML(){
 if(homeInline&&!feedback)return '<p class="activity-feedback-note">Run your attempt to see checks here. Completing the challenge adds a learning record; typing alone keeps a draft.</p>';
 if(!feedback||feedback.loading||active.passed||feedback.message)return '';
 if(feedback.outdated)return '<p class="activity-feedback-note">Choose Run & check again to check the code currently in your editor.</p>';
 if(feedback.error){const short=feedback.error.trim().split('\n').at(-1);return `<div class="activity-error"><strong>${esc(short)}</strong><p class="error-guidance">${esc(errorGuidance(short))}</p><details><summary>Show the full error</summary><pre>${esc(feedback.error)}</pre></details></div>`;}
 const failed=feedback.checks?.filter(c=>!c.pass)||[];
 if(!failed.length)return '';
 const first=failed[0],index=feedback.checks.indexOf(first);
 return `<div class="activity-failed-check"><span class="eyebrow">ONE CHECK TO LOOK AT</span><strong>${esc(first.label)}</strong><p>${esc(first.detail)}</p><details><summary>See what this check expects</summary><code>${esc(taskOf(active.id).checks[index]?.expr||JSON.stringify(taskOf(active.id).checks[index]))}</code></details>${feedback?.output?`<details><summary>See your printed output</summary><pre>${esc(feedback.output)}</pre></details>`:''}${failed.length>1?`<small>${failed.length-1} other check${failed.length>2?'s':''} to revisit after this one.</small>`:''}</div>`;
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
 const answer=t.type==='predict'?`<div class="activity-answer-card"><pre class="activity-example"><code>${esc(t.source)}</code></pre><div class="choice-list" role="group" aria-label="Choose your answer">${t.choices.map((choice,i)=>`<button class="choice ${active.choice===i?'selected':''}" data-action="choice" data-value="${i}" aria-pressed="${active.choice===i}"><span class="choice-letter">${String.fromCharCode(65+i)}</span><span class="choice-text">${esc(choice)}</span><small class="choice-selection" ${active.choice===i?'':'hidden'}>Selected</small></button>`).join('')}</div><button id="check-answer" class="button primary activity-check" data-action="check-choice" ${view.canCheck?'':'disabled'}>Check my answer ${ic('arrow')}</button></div>`:t.type==='parsons'?`<div class="activity-answer-card"><p id="order-status" class="sr-only" role="status" aria-live="polite"></p><div class="parsons-list">${active.order.map((n,i)=>`<div class="parsons-row"><span class="line-index">${i+1}</span><code>${esc(t.lines[n])}</code><div><button class="icon-button" data-action="move" data-index="${i}" data-direction="-1" aria-label="Move line ${i+1} up" ${i===0?'disabled':''}>${ic('chevron')}</button><button class="icon-button" data-action="move" data-index="${i}" data-direction="1" aria-label="Move line ${i+1} down" ${i===active.order.length-1?'disabled':''}>${ic('chevron')}</button></div></div>`).join('')}</div><button class="button primary activity-check" data-action="check-order">Check the order ${ic('arrow')}</button></div>`:`<div class="activity-code-card" style="--editor-lines:${Math.min(14,Math.max(6,code.split('\n').length))}"><div class="editor-card"><div class="editor-title dark"><span id="exercise-editor-label">${ic('code')}Your ${track.title} ${track.id==='sql'?'query':'code'}</span><button class="text-button" data-action="editor-size" aria-expanded="false" aria-controls="exercise-editor-body">Expand editor</button></div><div class="editor-body" id="exercise-editor-body"><div class="line-numbers" aria-hidden="true">${code.split('\n').map((_,i)=>i+1).join('\n')}</div><textarea name="code" id="code-editor" aria-describedby="editor-shortcuts" maxlength="50000" aria-labelledby="exercise-editor-label" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">${esc(code)}</textarea></div></div><small id="editor-shortcuts" class="editor-shortcuts">Tab indents. Press Escape, then Tab to move forward; Shift+Tab moves back. Ctrl/⌘+Enter runs your code.</small><div class="activity-run-row" id="run-controls">${runControls()}</div><div id="run-summary" class="activity-run-summary" role="status" aria-live="polite">${runSummaryHTML()}</div></div>`;
 activityShell(`<section id="question-stage" data-type="${t.type}" ${view.phase==='result'?'hidden':''}><div class="activity-intro"><div id="activity-mascot">${mascot(view.mood,'pip-activity')}</div><div class="activity-heading"><span class="eyebrow">WITH PIP · ${esc(s.title)}</span><h1>${esc(title)}</h1>${prompt?`<p class="activity-question">${esc(prompt)}</p>`:''}<p id="pip-coach" role="status" aria-live="polite" aria-atomic="true" class="activity-instruction">${esc(view.guide)}</p></div></div>${concept}${fixture}${answer}<div id="feedback" class="activity-feedback" aria-live="polite">${activityFeedbackHTML()}</div><div class="activity-quiet-actions"><button class="text-button" data-action="hint" ${active.hintCount>=t.hints.length?'disabled':''}>${ic('spark')}<span>${active.hintCount>=t.hints.length?'All nudges opened':active.hintCount?'Another nudge from Pip':'A nudge from Pip'}</span></button><button class="text-button" data-action="skip">Skip this question</button></div><div id="hints" class="activity-hints" aria-live="polite">${t.hints.slice(0,active.hintCount).map((hint,i)=>`<div class="hint"><strong>Pip’s nudge ${i+1}</strong><p>${esc(hint)}</p></div>`).join('')}</div>${activityToolsHTML(t,s)}<div id="trace-panel">${traceResult?traceHTML():''}</div></section><section id="result-stage" class="activity-result" ${view.phase==='result'?'':'hidden'}>${view.phase==='result'?activityResultHTML():''}</section>`);
 // Keep editor, feedback and trace in one independent column: opening a long
 // fixture or explanation must not push results away from the submitted code.
 if(!homeInline&&['code','debug'].includes(t.type)){
  const card=$('#question-stage .activity-code-card'),workbench=document.createElement('div');
  workbench.className='activity-workbench';card.before(workbench);
  workbench.append(card,$('#feedback'),$('#trace-panel'));
 }
 bindEditor();
}
function feedbackHTML(){if(feedback?.outdated)return `<div class="notice subtle">Your code changed during the run. Choose Run & check again to test your latest version.</div>`;if(!feedback)return `<div class="empty-feedback">${ic('terminal')}<div><strong>A little thinking space.</strong><p>${['predict','parsons'].includes(taskOf(active?.id)?.type)?'Make your best attempt. It is fine to be unsure.':'Run your code to see output and checks. Errors are useful clues.'}</p></div></div>`;
 if(feedback.loading)return `<div class="loading-feedback"><span class="spinner"></span><div><strong>${esc(feedback.loading)}</strong><p>This browser is preparing ${track.title}. Each attempt starts fresh. You can Stop while it loads.</p></div></div>`;
 if(feedback.message)return `<div class="feedback-message ${feedback.pass?'success':'needs-work'}">${ic(feedback.pass?'check':'spark')}<div><strong>${esc(feedback.title)}</strong><p>${esc(feedback.message)}</p></div></div>`;
 return `${feedback.error?`<div class="feedback-message needs-work">${ic('spark')}<div><strong>${track.title} found something to investigate.</strong><p>${track.id==='python'?'Read the last line, then find the line in solution.py.':'Compare the query with the table names and requested columns.'}</p></div></div><pre class="error-output">${esc(feedback.error)}</pre>`:''}${feedback.output?`<div class="output-label">YOUR OUTPUT</div><pre class="console-output">${esc(feedback.output)}</pre>`:''}${feedback.checks?.length?`<div class="check-heading"><strong>${feedback.checks.filter(c=>c.pass).length} / ${feedback.checks.length} checks passed</strong><span>${feedback.checks.every(c=>c.pass)?'Ready to save this attempt.':'A clue for your next attempt.'}</span></div><div class="checks">${feedback.checks.map((c,i)=>`<div class="check ${c.pass?'pass':'fail'}"><span>${c.pass?'✓':'○'}</span><div><strong>${esc(c.label)}</strong>${c.detail?`<p>${esc(c.detail)}</p>`:''}${!c.pass?`<details><summary>Inspect this check</summary><code>${esc(taskOf(active?.id)?.checks?.[i]?.expr||JSON.stringify(taskOf(active?.id)?.checks?.[i]))}</code></details>`:''}</div></div>`).join('')}</div>`:!feedback.error?`<div class="notice subtle">${feedback.output?.trim()?'Code finished. Inspect the output above.':'Code ran. There was no printed output.'}</div>`:''}`;
}
function bindEditor(){let releaseTab=false;const el=$('#code-editor');if(!el)return;el.addEventListener('input',()=>{state.drafts[active?.id||'sandbox']=el.value;save();active&&(active.passed=false);if(!busy&&feedback){feedback=null;traceResult=null;if($('#trace-panel'))$('#trace-panel').innerHTML='';updateFeedback();}if($('#reflection'))$('#reflection').classList.remove('visible');updateNumbers();});
 el.addEventListener('scroll',()=>{$('.line-numbers').scrollTop=el.scrollTop;});
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){releaseTab=true;return;}if(e.key==='Tab'){if(e.shiftKey){releaseTab=false;return;}if(releaseTab){releaseTab=false;const next=$('#run-controls button:not(:disabled)');if(next){e.preventDefault();next.focus();}return;}e.preventDefault();const start=el.selectionStart,end=el.selectionEnd;el.setRangeText('    ',start,end,'end');el.dispatchEvent(new Event('input'));}if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();runCode(false);}});
}
function updateNumbers(){const el=$('#code-editor');if(el&&$('.line-numbers'))$('.line-numbers').textContent=el.value.split('\n').map((_,i)=>i+1).join('\n');}
function updateFeedback(){
 if(active&&$('#question-stage')){
   const view=activityView(taskOf(active.id),active,feedback,busy,track.title);
   const wasResult=!$('#result-stage').hidden;
   $('#question-stage').hidden=view.phase==='result';$('#result-stage').hidden=view.phase!=='result';
   if(view.phase==='result'){
     $('#result-stage').innerHTML=activityResultHTML();
     if(!wasResult){$('#result-title')?.focus({preventScroll:true});if(homeInline)$('#result-stage').scrollIntoView({block:'nearest'});else window.scrollTo({top:0,behavior:'instant'});}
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
function markSupport(){if(active&&!active.assisted){active.assisted=true;state.draftSupport[active.id]=true;save();const e=$('.support-note');if(e){e.classList.add('supported');e.innerHTML=ic('book')+'<span>Supported attempt · practice still counts</span>';}}}
function stopRun(show=true){clearTimeout(runTimer);clearTimeout(loadTimer);worker?.terminate();worker=null;busy=false;runId++;if($('#run-controls'))$('#run-controls').innerHTML=active?runControls():sandboxRunControls();if(show){feedback={message:'The worker has stopped. If a loop ran forever, check which variable should change or how the loop should finish.',title:'Stopped safely',pass:false};active&&(active.passed=false);updateFeedback();}}
function runCode(trace=false){if(busy)return;const code=$('#code-editor')?.value;if(trace&&!track.supportsTrace)return;if(!code?.trim())return toast('Write a little code first.');const t=active?taskOf(active.id):null;if(active){active.attempts++;active.passed=false;if(trace)markSupport();}traceResult=null;runTrace=trace;submittedCode=code;busy=true;
 feedback={loading:track.id==='sql'?'Opening SQLite…':'Warming up Python…'};updateFeedback();if($('#trace-panel'))$('#trace-panel').innerHTML='';if($('#run-controls'))$('#run-controls').innerHTML=active?runControls():sandboxRunControls();
 worker?.terminate();worker=null;runTimer=null;
 const thisRun=++runId;
 if(!worker){worker=createRunner(track.id);worker.onmessage=({data})=>{
   if(data.type==='status'){feedback={loading:data.message};const label=$('#run-controls [data-run-label]');if(label)label.textContent=data.stage==='running'?'Running…':'Preparing…';updateFeedback();if(data.stage==='running'&&!runTimer){clearTimeout(loadTimer);runTimer=setTimeout(()=>{stopRun();toast('Execution stopped after 8 seconds. Check for an endless loop.');},8000);}return;}
   if(data.type==='error'){clearTimeout(runTimer);clearTimeout(loadTimer);busy=false;feedback={message:track.title+' could not start. Check your connection, then try again. Your draft is kept in the editor. '+data.message.slice(0,200),title:'Runtime unavailable',pass:false};worker?.terminate();worker=null;updateFeedback();if($('#run-controls'))$('#run-controls').innerHTML=active?runControls():sandboxRunControls();return;}
   if(data.type==='result'&&data.id===runId){clearTimeout(runTimer);clearTimeout(loadTimer);busy=false;worker?.terminate();worker=null;feedback=data;feedback.outdated=$('#code-editor')?.value!==submittedCode;if(active){active.passed=!feedback.outdated&&!data.error&&data.checks.length>0&&data.checks.every(c=>c.pass);if(active.firstOutcome===null)active.firstOutcome=active.passed;}updateFeedback();if($('#run-controls'))$('#run-controls').innerHTML=active?runControls():sandboxRunControls();if(runTrace&&data.trace?.length){traceResult=data.trace;traceIndex=0;const target=active?.passed&&$('#result-trace-panel')?$('#result-trace-panel'):$('#trace-panel');if($('#trace-panel')&&target!==$('#trace-panel'))$('#trace-panel').innerHTML='';if(target)target.innerHTML=traceHTML();}if(active?.passed)$('#reflection')?.scrollIntoView({behavior:'smooth',block:'nearest'});}
 };worker.onerror=()=>{stopRun(false);feedback={message:track.title+' could not load. Check your connection and try again; your draft is kept in the editor.',title:'Runtime unavailable',pass:false};updateFeedback();};}
 loadTimer=setTimeout(()=>{stopRun(false);feedback={message:'Loading took too long. Check your connection and run again. Your draft is safe.',title:track.title+' is taking a while',pass:false};updateFeedback();},120000);
 worker.postMessage({id:thisRun,code,setup:t?.setup||(track.id==='sql'?SQL_FIXTURE:''),checks:t?.checks||[],packages:track.id==='python'?(t?.packages||(code.includes('pandas')?['pandas']:[])):[],trace});
}
function traceVars(){const step=traceResult[traceIndex];return Object.entries(step.locals).length?Object.entries(step.locals).map(([k,v])=>`<div><code>${esc(k)}</code><code>${esc(v)}</code></div>`).join(''):'<p class="muted">No simple local values yet at this step.</p>';}
function traceContext(){const step=traceResult[traceIndex];return `Before line <strong>${step.line}</strong> in <code>${esc(step.function||'script')}</code>. ${step.case?esc(step.case)+'. ':''}Up to 120 line events; values are abbreviated.`;}
function traceHTML(){return `<div class="trace-card"><div class="section-heading"><h3>Follow the state</h3><span id="trace-count">Step ${traceIndex+1} / ${traceResult.length}</span></div><p id="trace-context">${traceContext()}</p><input type="range" min="0" max="${traceResult.length-1}" value="${traceIndex}" id="trace-slider" aria-label="Execution step"><div class="variable-table" id="trace-vars">${traceVars()}</div></div>`;}
function checkChoice(){const t=taskOf(active.id);if(active.choice===null)return toast('Choose the prediction you think is most likely.');active.attempts++;active.passed=active.choice===t.answer;if(active.firstOutcome===null)active.firstOutcome=active.passed;feedback={pass:active.passed,title:active.passed?'Your prediction matches.':'A useful place to slow down.',message:active.passed?t.explanation:'Trace each line and keep a note of the values. You can make another attempt or open a nudge.'};updateFeedback();}
function checkOrder(){const t=taskOf(active.id);active.attempts++;active.passed=(t.acceptedOrders||[t.lines.map((_,i)=>i)]).some(order=>active.order.every((n,i)=>n===order[i]));if(active.firstOutcome===null)active.firstOutcome=active.passed;feedback={pass:active.passed,title:active.passed?'The sequence works.':'A few pieces are still out of place.',message:active.passed?t.explanation:'Look at what must exist before the loop, what belongs inside it, and what should happen after it.'};updateFeedback();}
function complete(passOverride){if(!active)return;const skipped=passOverride===false;
 if(!skipped&&!active.passed)return toast('Pass the checks before saving this as complete.');
 if(busy)stopRun(false);
 
 const note=$('#reflection-text')?.value.trim()||'';
 
 const t=taskOf(active.id),at=new Date().toISOString(),record={taskId:t.id,stage:t.stage,pass:!skipped,assisted:active.assisted,at,confidence:active.confidence||'unsure',note,mode:session?.kind==='diagnostic'?'diagnostic':'practice'};
 state.records.push(record);if(note)state.journal.unshift({id:uid(),at,text:note,taskId:t.id});delete state.drafts[t.id];delete state.draftSupport[t.id];
 if(session){session.results.push(record);if(session.kind==='diagnostic'){state.diagnostic.results.push({id:t.id,pass:!skipped&&active.firstOutcome!==false,assisted:active.assisted});}else{state.sessions[dayKey()]?.completed?.push(t.id);}session.index++;save();if(session.index<session.queue.length){openTask(session.queue[session.index].id);return;}
 if(session.kind==='diagnostic')state.diagnostic.finished=true;else state.sessions[dayKey()].finished=true;
 save();location.hash='session-complete';renderSummary();return;}
 const stored=save();active=null;toast(stored?(skipped?'Saved for another day.':'Attempt saved. A fresh attempt later will check what stayed with you.'):'Could not save in this browser. Export your work before leaving.');if(homeInline){homeInline=false;history.replaceState(null,'','#home');learning();$('#home-title')?.focus({preventScroll:true});return;}go('chapter/'+t.stage);}
function renderSummary(){homeInline=false;
 const results=session?.results||[],isDiag=session?.kind==='diagnostic',independent=results.filter(r=>r.pass&&!r.assisted).length;
 const recommended=stageOf(recommendedStage(state,STAGES,TASKS));
 shell(`<section class="session-summary">${mascot('celebrate','pip-summary')}<div class="eyebrow green">${isDiag?'YOUR STARTING CHECK IS SAVED':'YOUR PRACTICE IS SAVED'}</div><h1>${isDiag?'Here’s your starting point.':'A little practice.<br><em>Something to build on.</em>'}</h1><p>${isDiag?`Let’s begin with <strong>${recommended.title}</strong>. Your daily practice will start here, then bring ideas back after a gap.`:'You gave the ideas some time and attention. Come back tomorrow for your next short session.'}</p><div class="summary-actions"><button class="button primary" data-action="${isDiag?'daily':'today'}">${isDiag?'Start my daily practice':'Back to My learning'}${ic('arrow')}</button></div><p class="summary-explainer">${isDiag?'This short check recommends a working starting point. You can explore every chapter whenever you like.':'Hints are part of learning. Independent attempts on later days help check what has stayed with you.'}</p><details class="summary-details"><summary>See what I practised</summary><div class="summary-counts">${statBox(results.filter(r=>r.pass).length,'completed','check')}${statBox(independent,'without hints','leaf')}${statBox(results.filter(r=>!r.pass).length,'to revisit','refresh')}</div><div class="summary-results">${results.map(r=>`<div><span>${r.pass?'✓':'↗'}</span><strong>${esc(taskOf(r.taskId).title)}</strong><span>${r.pass?(r.assisted?'With support':'Without hints'):'Revisit'}</span></div>`).join('')}</div></details><a class="text-link" href="#chapters">Browse all chapters ${ic('arrow')}</a></section>`,'today');active=null;
}
function sandboxRunControls(){return `<button class="button run-button" data-action="run" ${busy?'disabled':''}>${ic('play')}<span data-run-label>${busy?'Preparing…':'Run '+track.title}</span><kbd>⌘ ↵</kbd></button>${busy?`<button class="button secondary" data-action="stop">Stop</button>`:''}`;}
function lab(){if(track.id==='sql')return sqlLab();active=null;session=null;const starter='# Your thinking space. Try a small idea.\nwaits = [5, 12, 21, 34]\n\nfor weeks in waits:\n    print(weeks)\n';const code=state.drafts.sandbox??starter;
 shell(`<div class="page-heading compact"><div class="eyebrow">PYTHON · YOUR OWN EXPERIMENTS</div><h1>Playground</h1><p>Try a small idea and see what changes. Experiments are saved as drafts, separate from your checked exercise progress.</p></div><section class="lab-pip-guide">${mascot('calm','pip-small')}<div><strong>Pip’s suggestion</strong><p>Try one small idea. Predict what will happen, then run your code and compare.</p></div></section><div class="lab-grid"><section><div class="editor-card"><div class="editor-title dark"><span>${ic('code')}playground.py</span><span class="runtime-status">Python 3.13 · local execution</span></div><div class="editor-body tall"><div class="line-numbers" aria-hidden="true">${code.split('\n').map((_,i)=>i+1).join('\n')}</div><textarea name="code" id="code-editor" aria-describedby="editor-shortcuts" maxlength="50000" aria-label="Python code editor" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(code)}</textarea></div><small id="editor-shortcuts" class="editor-shortcuts">Tab indents. Press Escape, then Tab to move forward; Shift+Tab moves back. Ctrl/⌘+Enter runs your code.</small><div class="editor-toolbar"><div id="run-controls">${sandboxRunControls()}</div><button class="text-button" data-action="trace">${ic('map')}Trace execution</button><button class="icon-button" data-action="download-code" aria-label="Download Python file">${ic('download')}</button></div></div><section class="feedback-panel" id="feedback" aria-live="polite">${feedbackHTML()}</section><div id="trace-panel">${traceResult?traceHTML():''}</div></section><aside class="lab-notes"><div class="eyebrow">A BETTER EXPERIMENT</div><h2>Predict.<br>Change one thing.<br>See what moved.</h2><p>Before you run a snippet, write down what you expect. When it surprises you, follow the variables with the tracer.</p><div class="notice subtle">Basics, standard-library exercises and pandas run here. Files live in a temporary virtual filesystem. This is not a full local Python environment.</div><h3>Take it to your own editor</h3><p>Download your .py file and run it in VS Code or Codespaces. That transfer is part of learning.</p><a class="text-link" href="https://pythontutor.com/visualize.html" target="_blank" rel="noreferrer">Explore Python Tutor ${ic('external')}</a><p class="muted">For a more detailed execution visualiser. Opens an external tool.</p><a class="button secondary full" href="#chapters">Choose a guided challenge ${ic('arrow')}</a></aside></div>`,'lab');bindEditor();}
const missions=[
 {id:'p1',title:'Explain one small function',stage:'functions',task:'f-bands',text:'Write a function that selects waiting-band labels above a configurable threshold. Explain every line, close your first attempt, then rewrite it. Check labels below, at and above the threshold.',evidence:'A fresh function plus three tests using invented labels.'},
 {id:'p2',title:'Trace the denominator',stage:'reliability',task:'r-average',text:'Create two invented groups with very different sizes. Calculate a pooled rate by hand, then in Python. Explain why averaging the two percentages answers a different question.',evidence:'A two-row example and a sentence defining the numerator and denominator.'},
 {id:'p3',title:'Build a filter and a grouped summary',stage:'data',task:'pd-group',text:'Create a tiny DataFrame with specialty, total and late columns. Filter the rows and produce a grouped summary. Add an aggregate Total row and explain when it should be excluded.',evidence:'An independently written pipeline tested on invented rows.'},
 {id:'p4',title:'Make a project reproducible',stage:'files',task:'io-csv',text:'Create a small local project. Document the input format, whether the data is invented, required packages and the command to run it. Put script execution behind a main guard.',evidence:'A README and an import-safe entry point. Use version control if available.'},
 {id:'p5',title:'Answer one precise question',stage:'data',task:'pd-rate',text:'Choose a comparison using invented groups. Write the expected output and a small test fixture first. Handle missing values and check whether any rows are aggregates before summing.',evidence:'One analysis with a clear question and validation of aggregation and missing values.'},
 {id:'p6',title:'Explain the limits',stage:'models',task:'ml-baseline',text:'Write a limitations note covering invented data, missing values, aggregation and what the analysis cannot explain. If exploring prediction, define a held-out set and a baseline first.',evidence:'A short explanation distinguishing a working program from a justified real-world conclusion.'}
];
function project(){if(track.id==='sql')return sqlProject();shell(`<div class="page-heading project-heading"><div class="eyebrow green">PUT YOUR SKILLS TO WORK</div><h1>Projects</h1><p>Build a small Python analysis through six guided missions. Use invented data and explain the result in your own words.</p><a class="text-link" href="./sample-waits.csv" download>Download an invented starter dataset ${ic('download')}</a></div><div class="repo-insight"><div>${ic('folder')}<strong>Start with a small, local project</strong><p>The example contains invented specialty totals and waiting counts. It is a programming fixture, not an NHS extract or a clinical dataset.</p></div><div><span class="small-label">MAKE THE QUESTION EXPLICIT</span><p>Choose your numerator, denominator and comparison before calculating a result. A successful code check does not validate a real-world interpretation.</p></div></div><div class="section-heading"><h2>Six field missions</h2><span class="muted">${Object.values(state.project).filter(Boolean).length} of 6 self-recorded</span></div><div class="mission-list">${missions.map((m,i)=>`<article class="mission ${state.project[m.id]?'complete':''}"><span class="mission-number">${state.project[m.id]?'✓':String(i+1).padStart(2,'0')}</span><div><span class="eyebrow">${stageOf(m.stage).title}</span><h2>${m.title}</h2><p>${m.text}</p><div class="evidence-box"><strong>Keep this evidence</strong><p>${m.evidence}</p></div><div class="mission-actions"><button class="button secondary" data-action="exercise" data-id="${m.task}">Practise the building block ${ic('arrow')}</button><label class="mission-check"><input type="checkbox" data-mission="${m.id}" ${state.project[m.id]?'checked':''}> I completed this in my own project</label></div></div></article>`).join('')}</div><div class="notice subtle">These checkboxes are your own record. Fieldwork does not access a GitHub account or verify external work. The examples contain no real patient records.</div>`,'project');}
function notes(){const records=state.records.filter(r=>r.mode!=='diagnostic');const recent=records.slice(-12).reverse();
 shell(`<div class="page-heading compact"><div class="eyebrow">YOUR FIELD NOTES</div><h1>Notes</h1><p>Keep your ${track.title} explanations, useful mistakes and reminders. Reflections saved after a challenge appear here too.</p></div><div class="notes-grid"><div><form id="note-form" class="new-note"><label for="new-note">What do you want future-you to remember?</label><textarea name="note" autocomplete="off" id="new-note" rows="3" placeholder="A bug I found, a rule I can now explain, a question for next time…" required maxlength="10000"></textarea><button class="button primary" type="submit">Save a note ${ic('check')}</button></form><div class="notes-list">${state.journal.length?state.journal.map(n=>`<article class="note"><div class="note-meta"><span>${new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'Europe/London'}).format(new Date(n.at))}${n.taskId?' · '+esc(taskOf(n.taskId)?.title):''}</span><button class="icon-button" data-action="delete-note" data-id="${esc(n.id)}" aria-label="Delete this note">${ic('close')}</button></div><p>${esc(n.text).replace(/\n/g,'<br>')}</p>${n.taskId?`<button class="text-link" data-action="exercise" data-id="${n.taskId}">Try a fresh attempt ${ic('arrow')}</button>`:''}</article>`).join(''):`<div class="empty-state">${ic('book')}<h3>Your first note is waiting.</h3><p>After a challenge, capture the idea that made it click.</p></div>`}</div></div><aside class="history-card"><div class="section-heading"><h3>Recent practice</h3>${ic('clock')}</div>${recent.length?recent.map(r=>`<div class="history-row"><span class="history-mark ${r.pass?'pass':''}">${r.pass?'✓':'↗'}</span><div><strong>${esc(taskOf(r.taskId).title)}</strong><small>${formatDay(dayKey(r.at))} · ${r.pass?(r.assisted?'Supported':'No hints'):'Revisit'}</small></div></div>`).join(''):'<p class="muted">Your completed attempts will appear here. There is no activity to catch up on.</p>'}<button class="button secondary full" data-action="export">${ic('download')}Export ${track.title} backup</button></aside></div>`,'notes');
 $('#note-form').addEventListener('submit',e=>{e.preventDefault();const text=$('#new-note').value.trim();if(!text)return;state.journal.unshift({id:uid(),at:new Date().toISOString(),text,taskId:null});save();notes();toast('Note saved.');});}
function settings(){shell(`<div class="page-heading compact"><div class="eyebrow">MAKE ROOM FOR LEARNING</div><h1>Settings & backups</h1><p>${track.title} · reading comfort, practice preferences and saved progress.</p></div><section class="reading-card"><div><span class="eyebrow">READING COMFORT</span><h2>A little more room to read.</h2><p>Text and code are larger throughout. Choose the size that feels comfortable for you.</p></div><div class="reading-options" role="group" aria-label="Reading size">${[['comfortable','Comfortable'],['large','Larger']].map(([value,label])=>`<button class="${state.settings.textSize===value||!state.settings.textSize&&value==='comfortable'?'selected':''}" data-action="reading-size" data-value="${value}" aria-pressed="${state.settings.textSize===value}"><span class="aa-icon">Aa</span>${label}</button>`).join('')}</div></section><div class="settings-grid"><section class="settings-card"><h2>Make a small daily commitment</h2><p>Time budgets choose 2, 4 or 6 challenges. These are flexible estimates, not countdowns.</p><div class="time-options large">${[5,15,25].map(n=>`<button data-action="minutes" data-value="${n}" aria-pressed="${state.settings.minutes===n}" class="${state.settings.minutes===n?'selected':''}">${n} minutes</button>`).join('')}</div><h3>Practice focus</h3><p>${state.pin?'Pinned to '+esc(stageOf(state.pin)?.title)+'.':'Automatic: due reviews and your next working chapter.'}</p><button class="button secondary" data-action="unpin">Use automatic recommendations</button><hr><h3>Your starting check</h3><p>You can revisit the ${DIAGNOSTIC.length} questions. Your practice history and field notes are kept.</p><button class="button secondary" data-action="diagnostic">${state.diagnostic&&!state.diagnostic.finished?'Continue my starting check':'Recheck my starting point'}</button><hr><h3>Progress that means something</h3><p>First attempts can be supported. Recalling requires independent coding on two days and two different tasks. Retained requires three days, three tasks and at least a seven-day span. These labels are transparent heuristics; they are not calibrated mastery probabilities.</p><p>Reviews use 1, 3, 7, 14 and 30-day gaps. A failed or supported attempt brings that chapter back the following day. An extra attempt today does not count as another day.</p></section><section class="settings-card"><h2>Keep your ${track.title} progress safe</h2><p>${track.title} progress and drafts are saved in this browser on this device. There is no cloud account sync. Clearing site data or switching browsers will not carry progress across.</p><p>This backup contains only ${track.title} progress, drafts, notes and project records. Import replaces only ${track.title} data in this browser. Export first if you want to keep your current version. Other language tracks are kept.</p><p class="backup-version">Version 2 · ${track.title} only.${track.id==='python'?' Legacy Python backups can also be migrated.':' Python backups belong in the Python track.'}</p><div class="backup-actions"><button class="button primary" data-action="export">${ic('download')}Export ${track.title} backup</button><label class="button secondary upload-label">Import ${track.title} backup<input type="file" name="progress-backup" id="import-file" accept="application/json,.json"></label></div><section class="access-explainer"><h3>Does Fieldwork need an account?</h3><p>The public edition is designed to work without sign-in. Progress belongs to this browser and device; it is not uploaded or synced.</p><h3>Is Pip an AI tutor?</h3><p>Pip is a scripted companion. Exercises, hints and explanations are written in advance. ${track.title} runs in your browser, and practice is chosen using progress rules. No AI model or paid API is connected.</p><h3>Privacy and third-party software</h3><p><a href="./privacy.html">Read about browser storage and hosting requests</a>, or view the <a href="./licenses.html">software licences and source links</a>.</p></section><hr><h3>What is ready</h3><p>${TASKS.length} original exercises, ${STAGES.length} ${track.title} chapters, ${[8,11,18].includes(DIAGNOSTIC.length)?'an':'a'} ${DIAGNOSTIC.length}-question starting check, adaptive daily selection, a code runner${track.supportsTrace?' and tracer':''}, notes, and ${track.id==='python'?'six':'one'} self-assessed project mission${track.id==='python'?'s':''}.</p><h3>What comes later</h3><p>A broader SQL curriculum and the planned Java track; richer mathematics, model training and deployment projects. ${track.id==='python'?'The AI chapters here are a starting point, not a complete engineering qualification.':'The SQL track is a small foundation, not a complete database course.'}</p></section></div>`,'settings');}
function research(){shell(`<div class="page-heading"><div class="eyebrow">THE LEARNING APPROACH</div><h1>How Fieldwork works</h1><p>Fieldwork combines small attempts, graduated help and later independent practice.</p><a href="./Learning_Approach.md" download class="text-link">Download the public learning notes ${ic('download')}</a></div><div class="research-lead"><span class="big-quote">“</span><div><h2>Practise producing and checking code.</h2><p>Reading an example and writing a fresh solution are different activities. The exercises make room for prediction, arranging code, debugging and writing, then returning after a gap.</p></div></div><div class="research-grid">${[
 ['01','Attempt before revealing','Make a small prediction or write an initial solution. Hints and examples are available when needed.','Record whether help was used, then try a fresh attempt later.'],
 ['02','Return after a gap','Review scheduling uses simple intervals. The schedule is a product heuristic rather than an optimal timetable established for every learner.','Bring earlier topics back alongside new work.'],
 ['03','Inspect behaviour','Executable checks compare a program with specific requirements. They do not prove every implementation is correct or that a skill has been mastered.','Explain failures, inspect edge cases and follow values through a trace.'],
 ['04','Apply the building blocks','Project missions use invented data and open-ended explanations. They are self-assessed.','Build a small program you can explain beyond a single exercise.']
 ].map(([n,title,text,design])=>`<article class="research-card"><span class="research-number">${n}</span><h2>${title}</h2><p>${text}</p><div class="design-choice"><strong>What that changes here</strong><p>${design}</p></div></article>`).join('')}</div><section class="section-block"><h2>Research references</h2><p>These are links to research about learning. Fieldwork does not redistribute the papers, course lessons or exercise banks, and their authors do not endorse this app.</p><ul><li><a href="https://journals.sagepub.com/doi/10.1177/1529100612453266" target="_blank" rel="noreferrer">Dunlosky et al. (2013): learning techniques</a></li><li><a href="https://doi.org/10.1080/08993408.2019.1608781" target="_blank" rel="noreferrer">Sentance, Waite and Kallia (2019): PRIMM</a></li><li><a href="https://doi.org/10.1145/3571785.3574127" target="_blank" rel="noreferrer">Ericson et al. (2022): Parsons problems review</a></li></ul></section><div class="notice subtle">Fieldwork has not been evaluated as an educational intervention. Session budgets, review intervals and progress labels are adjustable product heuristics. They are not grades, qualifications or calibrated mastery probabilities.</div>`,'research');}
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
 if(busy)stopRun(false);feedback=null;traceResult=null;
 if(hash==='start'||hash.startsWith('start/'))getStarted(hash.split('/')[1]);
 else if(hash.startsWith('chapter/'))chapter(hash.split('/')[1]);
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
 if(a==='basics'){beginnerSupport=true;session=null;return openTask(TASKS.find(t=>t.stage===STAGES[0].id).id);}
 if(a==='continue-learning'){activateTrack(id);return continueLearning();}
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
 if(a==='trace')return runCode(true);
 if(a==='stop')return stopRun();
 if(a==='choice'){active.choice=Number(el.dataset.value);active.passed=false;feedback=null;updateFeedback();document.querySelectorAll('.choice').forEach(b=>{b.classList.toggle('selected',b===el);b.setAttribute('aria-pressed',b===el);b.querySelector('.choice-selection').hidden=b!==el;});return;}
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
 if(a==='solution'){if(active.attempts<2&&active.hintCount<taskOf(active.id).hints.length)return toast('Try twice, or work through the nudges, before opening an example solution.');markSupport();active.solutionShown=true;return renderPractice();}
 if(a==='reset-code'){resetDraft={track:track.id,id:active.id,code:state.drafts[active.id]??taskOf(active.id).starter};state.drafts[active.id]=taskOf(active.id).starter;active.passed=false;feedback=null;traceResult=null;save();renderPractice();$('#activity-tools').hidden=false;$('#activity-tools').open=true;$('#activity-tools>summary').insertAdjacentHTML('afterend','<button class="text-button" data-action="undo-reset">Undo code reset</button>');return;}
 if(a==='undo-reset'&&resetDraft?.track===track.id&&resetDraft?.id===active?.id){state.drafts[active.id]=resetDraft.code;resetDraft=null;save();return renderPractice();}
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
document.addEventListener('input',e=>{if(e.target.id==='trace-slider'){traceIndex=Number(e.target.value);$('#trace-count').textContent=`Step ${traceIndex+1} / ${traceResult.length}`;$('#trace-context').innerHTML=traceContext();$('#trace-vars').innerHTML=traceVars();}});
route();
if(migrationNotice)toast('Existing Python progress migrated to version 2. The original browser data is kept.');

function trackPicker(){
 shell(`<div class="page-heading compact"><div class="eyebrow">ONE FIELDWORK · SHARED PIP</div><h1>Choose your language.</h1><p>The selected language applies to Home, Chapters, Projects, Playground, Notes and backups. Switching keeps each language’s starting check, drafts, reviews and project records separate. Pip is your shared guide.</p></div><div class="exercise-grid">${TRACKS.map(t=>`<article class="settings-card"><span class="small-label">${t.badge}</span><h2>${t.title}</h2><p>${t.scope}</p>${t.status==='implemented'?`<button class="button ${t.id===track.id?'secondary':'primary'}" data-action="select-track" data-id="${t.id}">${t.id===track.id?'Continue':'Start'} ${t.title}${ic('arrow')}</button>`:'<p class="muted">Planned · no browser runner yet</p>'}</article>`).join('')}</div>`,'tracks');
}
function sqlFixtureHTML(){
 const tables=[...SQL_TABLES].reverse().map(table=>`<div class="fixture-table-scroll" role="region" tabindex="0" aria-label="${esc(table.name)} fixture table, scroll horizontally if needed"><table class="fixture-table"><caption>${esc(table.name)} · ${table.rows.length} invented rows</caption><thead><tr>${table.columns.map(name=>`<th scope="col">${esc(name)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(row=>`<tr>${row.map(value=>`<td>${value===null?'<abbr title="Missing or unknown value">NULL</abbr>':esc(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
 return `<details class="concept-details sql-fixtures"><summary>View the invented library tables</summary><p>These are entirely synthetic books and members. Every run starts from the same fresh tables. A book’s borrower_id matches a member’s id; NULL means there is no borrower recorded.</p>${tables}<details class="fixture-setup"><summary>Advanced: full database setup SQL</summary><pre class="activity-example">${esc(SQL_FIXTURE.trim())}</pre></details></details>`;
}
function sqlLab(){
 active=null;session=null;
 const code=state.drafts.sandbox??'SELECT title, genre FROM books;';
 shell(`<div class="page-heading compact"><div class="eyebrow">SQL · YOUR OWN EXPERIMENTS</div><h1>Playground</h1><p>Try a query in the invented library. Experiments are separate from your checked exercise progress. The database resets on every run. This foundation accepts one read-only query.</p></div>${sqlFixtureHTML()}<section class="editor-card"><div class="editor-title dark"><span>${ic('code')}playground.sql</span><span>SQLite 3.54.1 · local execution</span></div><div class="editor-body"><div class="line-numbers" aria-hidden="true">${code.split('\n').map((_,i)=>i+1).join('\n')}</div><textarea name="code" id="code-editor" aria-describedby="editor-shortcuts" maxlength="50000" aria-label="SQL query editor" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(code)}</textarea></div><small id="editor-shortcuts" class="editor-shortcuts">Tab indents. Press Escape, then Tab to move forward; Shift+Tab moves back. Ctrl/⌘+Enter runs your code.</small><div class="editor-toolbar"><div id="run-controls">${sandboxRunControls()}</div><button class="text-button" data-action="download-code">${ic('download')}Download SQL</button></div></section><section class="feedback-panel" id="feedback" aria-live="polite">${feedbackHTML()}</section>`,'lab');bindEditor();
}
function sqlProject(){
 shell(`<div class="page-heading compact"><div class="eyebrow green">SQL · PROJECT MISSION</div><h1>Projects</h1><p>One SQL foundation mission: a library report you can explain. Use the invented tables to report how many books each member has borrowed, including members with none. Add a second query showing available books by genre. Explain duplicates, NULL and the join key in your field notes.</p></div>${sqlFixtureHTML()}<section class="settings-card"><h2>Build it independently</h2><p>Predict the totals, write the queries, then change the fixture in your own editor and check your explanation still holds. The checkbox is your record of external work, rather than an automated grade.</p><button class="button secondary" data-action="exercise" data-id="sql-left-join">Practise the building block ${ic('arrow')}</button><label class="mission-check"><input type="checkbox" data-mission="p1" ${state.project.p1?'checked':''}> I wrote and explained my report</label></section>`,'project');
}
