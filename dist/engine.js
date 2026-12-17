export const STORAGE_KEY = 'python-fieldwork-v1';
export const INTERVALS = [1, 3, 7, 14, 30];
export function dayKey(at = new Date()) {
  const p = new Intl.DateTimeFormat('en-GB', {timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(at));
  return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');
}
export function dayDiff(first, second) { return Math.round((Date.parse(second+'T12:00:00Z') - Date.parse(first+'T12:00:00Z')) / 86400000); }
export function freshState() {return {version:1,createdAt:new Date().toISOString(),settings:{minutes:15,textSize:'comfortable'},records:[],drafts:{},draftSupport:{},journal:[],project:{},diagnostic:null,sessions:{},pin:null};}
export function validateState(raw, tasks) {
  if (!raw || raw.version!==1 || !Array.isArray(raw.records) || !Array.isArray(raw.journal)) throw new Error('This is not a supported Fieldwork backup.');
  const ids=new Set(tasks.map(t=>t.id));
  if(raw.records.length>50000||raw.journal.length>10000) throw new Error('This backup is too large.');
  for(const r of raw.records) if(!ids.has(r.taskId)||typeof r.pass!=='boolean'||typeof r.assisted!=='boolean'||typeof r.at!=='string'||!Number.isFinite(Date.parse(r.at))) throw new Error('An exercise record in this backup is invalid.');
  const s=freshState();
  s.records=raw.records.map(r=>({taskId:r.taskId,stage:tasks.find(t=>t.id===r.taskId).stage,pass:r.pass,assisted:r.assisted,at:r.at,confidence:['unsure','getting-there','confident'].includes(r.confidence)?r.confidence:'unsure',mode:r.mode==='diagnostic'?'diagnostic':'practice',note:String(r.note||'').slice(0,2000)}));
  s.journal=raw.journal.filter(n=>n&&typeof n.text==='string').map(n=>({id:String(n.id),at:Number.isFinite(Date.parse(n.at))?n.at:new Date().toISOString(),text:n.text.slice(0,10000),taskId:ids.has(n.taskId)?n.taskId:null}));
  s.settings.minutes=[5,15,25].includes(raw.settings?.minutes)?raw.settings.minutes:15;
  s.settings.textSize=raw.settings?.textSize==='large'?'large':'comfortable';
  if(raw.drafts&&typeof raw.drafts==='object') for(const [k,v] of Object.entries(raw.drafts)) if((ids.has(k)||k==='sandbox')&&typeof v==='string')s.drafts[k]=v.slice(0,50000);
  if(raw.draftSupport&&typeof raw.draftSupport==='object')for(const [k,v] of Object.entries(raw.draftSupport))if(ids.has(k)&&v===true)s.draftSupport[k]=true;
  s.project=Object.fromEntries(Object.entries(raw.project||{}).filter(([k,v])=>/^p[1-6]$/.test(k)&&typeof v==='boolean'));
  s.pin=typeof raw.pin==='string'?raw.pin:null;
  if(raw.diagnostic&&Array.isArray(raw.diagnostic.results))s.diagnostic={finished:!!raw.diagnostic.finished,at:raw.diagnostic.at,results:raw.diagnostic.results.filter(r=>ids.has(r.id)).map(r=>({id:r.id,pass:!!r.pass,assisted:!!r.assisted}))};
  if(raw.sessions&&typeof raw.sessions==='object')for(const [key,value] of Object.entries(raw.sessions)){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(key)||!value||!Array.isArray(value.queue))continue;
    s.sessions[key]={queue:value.queue.filter(x=>x&&ids.has(x.id)).slice(0,6).map(x=>({id:x.id,reason:['Spaced recall','Fresh attempt','Next step'].includes(x.reason)?x.reason:'Next step'})),finished:!!value.finished,completed:Array.isArray(value.completed)?value.completed.filter(x=>ids.has(x)):[]};
  }
  s.createdAt=typeof raw.createdAt==='string'?raw.createdAt:s.createdAt;
  return s;
}
// Exercises added to a chapter after a learner had already solved everything else in it (a Check
// step added later, for example). Until the learner passes one, it doesn't count towards that
// chapter for them: the chapter stays finished, and the app marks the exercise New.
export function addedSinceFinished(stage, state, tasks) {
  const own=tasks.filter(t=>t.stage===stage),later=new Set();
  const passedOn=new Map();
  for(const r of state.records)if(r.pass&&r.mode!=='diagnostic'&&r.stage===stage){const day=dayKey(r.at);if(!passedOn.has(r.taskId)||day<passedOn.get(r.taskId))passedOn.set(r.taskId,day);}
  for(const t of own.filter(t=>t.added&&!passedOn.has(t.id))){
    const before=own.filter(o=>!o.added||o.added<t.added);
    if(before.length&&before.every(o=>passedOn.has(o.id)&&passedOn.get(o.id)<t.added))later.add(t.id);
  }
  return later;
}
export function statsFor(stage, state, tasks, now=new Date()) {
  const later=addedSinceFinished(stage,state,tasks);
  const rows=state.records.filter(r=>r.stage===stage&&r.mode!=='diagnostic');
  const independent=rows.filter(r=>r.pass&&!r.assisted&&['code','debug'].includes(tasks.find(t=>t.id===r.taskId)?.type));
  const days=[...new Set(independent.map(r=>dayKey(r.at)))].sort();
  const unique=[...new Set(independent.map(r=>r.taskId))];
  const solved=new Set(rows.filter(r=>r.pass).map(r=>r.taskId));
  const last=rows.at(-1);
  const daySpan=days.length>1?dayDiff(days[0],days.at(-1)):0;
  const level=unique.length>=3&&days.length>=3&&daySpan>=7?'retained':unique.length>=2&&days.length>=2?'recalling':rows.some(r=>r.pass)?'practising':'new';
  let due=null;
  if(last) {
    const interval=last.pass&&!last.assisted?INTERVALS[Math.min(Math.max(days.length-1,0),INTERVALS.length-1)]:1;
    const d=new Date(dayKey(last.at)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+interval);due=d.toISOString().slice(0,10);
  }
  return {level,rows,independent,days,unique,solved:solved.size,total:tasks.filter(t=>t.stage===stage&&!later.has(t.id)).length,later,due,isDue:due!==null&&due<=dayKey(now),last};
}
export function recommendedStage(state, stages, tasks) {
  if(state.pin&&stages.some(s=>s.id===state.pin)) return state.pin;
  let start=0;
  if(state.diagnostic?.finished){
    const firstMiss=state.diagnostic.results.find(r=>!r.pass||r.assisted);
    // Missing the first question starts at the very first chapter (Chapter 0 where there is one).
    const baseline=firstMiss?(firstMiss===state.diagnostic.results[0]?stages[0].id:tasks.find(t=>t.id===firstMiss.id)?.stage):'functions';
    start=Math.max(0,stages.findIndex(s=>s.id===baseline));
  }
  // A working stage advances after every task is solved; retention is tracked separately.
  return stages.slice(start).find(s=>{const st=statsFor(s.id,state,tasks);return st.solved<st.total;})?.id||stages.at(-1).id;
}
export function buildSession(state,stages,tasks,now=new Date()) {
 const today=dayKey(now), current=recommendedStage(state,stages,tasks);
 const count={5:2,15:4,25:6}[state.settings.minutes]||4;
 const chosen=[];
 const add=t=>{if(t&&!chosen.some(x=>x.id===t.id))chosen.push(t);};
 const doneToday=new Set(state.records.filter(r=>r.mode!=='diagnostic'&&dayKey(r.at)===today).map(r=>r.taskId));
 // New exercises in a chapter the learner had finished are offered on the chapter page, not as a
 // review or a next step.
 const later=new Set(stages.flatMap(s=>[...addedSinceFinished(s.id,state,tasks)]));
 const due=stages.map(s=>({s,st:statsFor(s.id,state,tasks,now)})).filter(x=>x.st.isDue).sort((a,b)=>a.st.due.localeCompare(b.st.due));
 for(const {s} of due.slice(0,Math.max(1,Math.floor(count/2)))) {
   const pool=tasks.filter(t=>t.stage===s.id&&['code','debug'].includes(t.type)&&!later.has(t.id)&&!doneToday.has(t.id));
   const priority=t=>{const rows=state.records.filter(r=>r.taskId===t.id&&r.mode!=='diagnostic');const last=rows.at(-1);return last&&!last.pass?(last.confidence==='confident'?-3:-2):last?.assisted?-1:0;};
   pool.sort((a,b)=>priority(a)-priority(b)||state.records.filter(r=>r.taskId===a.id).length-state.records.filter(r=>r.taskId===b.id).length);
   add(pool[0]);
 }
 const passed=new Set(state.records.filter(r=>r.pass&&r.mode!=='diagnostic').map(r=>r.taskId));
 for(const t of tasks.filter(t=>t.stage===current&&!passed.has(t.id)&&!later.has(t.id)&&!doneToday.has(t.id))) {if(chosen.length>=count)break;add(t);}
 // When a chapter was finished today, choose the following chapter rather than repeat successes.
 const start=stages.findIndex(s=>s.id===current);
 for(const s of [...stages.slice(start),...stages.slice(0,start)])for(const t of tasks.filter(t=>t.stage===s.id&&!passed.has(t.id)&&!later.has(t.id)&&!doneToday.has(t.id))) {if(chosen.length<count)add(t);}
 if(!chosen.length) {
   for(const t of tasks.filter(t=>t.stage===current&&!doneToday.has(t.id)))if(chosen.length<count)add(t);
 }
 return chosen.slice(0,count).map(t=>({id:t.id,reason:statsFor(t.stage,state,tasks,now).isDue?'Spaced recall':passed.has(t.id)?'Fresh attempt':'Next step'}));
}
