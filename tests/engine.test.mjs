import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,statsFor,buildSession,recommendedStage,validateState,dayKey,dayDiff} from '../dist/engine.js';
import {STAGES,TASKS} from '../dist/content.js';
function record(id,at,extra={}){return {taskId:id,stage:TASKS.find(t=>t.id===id).stage,at,pass:true,assisted:false,mode:'practice',...extra};}
test('fresh daily plan is short and begins at Chapter 0',()=>{const s=freshState();const plan=buildSession(s,STAGES,TASKS,new Date('2026-11-06T12:00:00Z'));assert.equal(plan.length,4);assert.equal(TASKS.find(x=>x.id===plan[0].id).stage,'basics');assert(plan.every(t=>['basics','values'].includes(TASKS.find(x=>x.id===t.id).stage)));s.settings.minutes=5;assert.equal(buildSession(s,STAGES,TASKS).length,2);});
test('many same-day answers cannot manufacture retention',()=>{const s=freshState();s.records=['v-convert','v-label','v-clean'].map(id=>record(id,'2026-11-01T12:00:00Z'));const st=statsFor('functions',s,TASKS);assert.equal(st.level,'practising');assert.equal(st.days.length,1);});
test('retention requires distinct tasks, distinct days and a seven-day gap',()=>{const s=freshState();s.records=[record('v-convert','2026-11-01T12:00:00Z'),record('v-label','2026-11-02T12:00:00Z'),record('v-clean','2026-11-08T12:00:00Z')];assert.equal(statsFor('functions',s,TASKS).level,'retained');s.records[2].assisted=true;assert.equal(statsFor('functions',s,TASKS).level,'recalling');});
test('diagnostic recommendation survives the first practice completion',()=>{const s=freshState();s.diagnostic={finished:true,results:[{id:'v-trace',pass:true,assisted:false},{id:'d-edge',pass:true,assisted:false},{id:'l-count',pass:false,assisted:false}]};assert.equal(recommendedStage(s,STAGES,TASKS),'loops');s.records.push(record('l-trace','2026-11-06T12:00:00Z'));assert.equal(recommendedStage(s,STAGES,TASKS),'loops');});
test('due review precedes new chapter work and no task repeats within a plan',()=>{const s=freshState();s.pin='functions';s.records.push(record('v-convert','2026-11-01T12:00:00Z'));const plan=buildSession(s,STAGES,TASKS,new Date('2026-11-06T12:00:00Z'));assert.equal(plan[0].reason,'Spaced recall');assert.equal(new Set(plan.map(x=>x.id)).size,plan.length);});
test('a supported attempt brings review back the next day',()=>{const s=freshState();s.records=[record('v-label','2026-11-06T12:00:00Z',{assisted:true})];assert.equal(statsFor('functions',s,TASKS,new Date('2026-11-06T12:00:00Z')).isDue,false);assert.equal(statsFor('functions',s,TASKS,new Date('2026-11-07T12:00:00Z')).isDue,true);});
test('backup validation rejects bad records and preserves a usable session',()=>{const s=freshState();s.sessions['2026-11-06']={queue:[{id:'v-trace',reason:'Next step'}],completed:[],finished:false};assert.equal(validateState(JSON.parse(JSON.stringify(s)),TASKS).sessions['2026-11-06'].queue[0].id,'v-trace');s.records.push({taskId:'unknown',pass:true});assert.throws(()=>validateState(s,TASKS));});
test('UK day boundaries and DST do not corrupt day gaps',()=>{assert.equal(dayKey('2026-06-01T23:30:00Z'),'2026-06-02');assert.equal(dayDiff('2026-10-24','2026-10-26'),2);});
test('missing the first starting-check question starts at Chapter 0; passing it skips Chapter 0',()=>{
 const s=freshState();s.diagnostic={finished:true,results:[{id:'v-trace',pass:false,assisted:false},{id:'d-edge',pass:false,assisted:false}]};
 assert.equal(recommendedStage(s,STAGES,TASKS),'basics');
 s.diagnostic.results=[{id:'v-trace',pass:true,assisted:false},{id:'d-edge',pass:false,assisted:false}];
 assert.equal(recommendedStage(s,STAGES,TASKS),'decisions');
});
test('Check exercises have no hints, and the five moved exercises keep their IDs in Functions',()=>{
 const checks=TASKS.filter(t=>t.check);
 assert.deepEqual(checks.map(t=>t.id),['b-check-ready','b-check-greeting','b-check-hours','v-check-days','v-check-total','v-check-greeting','d-check-battery','d-check-grade','d-check-ride','l-check-below','l-check-passing','l-check-pages']);
 // Check exercises added to a published chapter carry the day they went live.
 assert(checks.filter(t=>['decisions','loops'].includes(t.stage)).every(t=>/^\d{4}-\d{2}-\d{2}$/.test(t.added)));
 assert(checks.every(t=>t.hints.length===0&&['code','debug'].includes(t.type)));
 for(const id of ['v-convert','v-label','v-clean','v-split','v-format'])assert.equal(TASKS.find(t=>t.id===id)?.stage,'functions',id);
});
test('saved records for moved exercises still load, and their history moves with them',()=>{
 const s=freshState();s.records=[{taskId:'v-label',stage:'values',at:'2026-11-01T12:00:00Z',pass:true,assisted:false,mode:'practice'}];
 const restored=validateState(JSON.parse(JSON.stringify(s)),TASKS);
 assert.equal(restored.records.length,1);assert.equal(restored.records[0].stage,'functions');
});
