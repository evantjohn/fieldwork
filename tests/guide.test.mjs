import test from 'node:test';
import assert from 'node:assert/strict';
import {homePlan,homeCodingTask} from '../dist/guide.js';
import {freshState,validateState} from '../dist/engine.js';
import {STAGES,TASKS} from '../dist/content.js';
const now=new Date('2026-11-06T12:00:00Z');
test('a new learner has one clear starting-check action',()=>{
 const home=homePlan(freshState(),STAGES,TASKS,now);
 assert.equal(home.phase,'assessment');assert.equal(home.currentStage,'values');
});
test('a partial starting check is offered for continuation',()=>{
 const s=freshState();s.diagnostic={finished:false,results:[{id:'v-trace',pass:true}]};
 const home=homePlan(s,STAGES,TASKS,now);assert.equal(home.phase,'assessment-resume');assert.equal(home.diagnosticDone,1);
});
test('a returning daily learner sees only unfinished saved questions',()=>{
 const s=freshState();s.diagnostic={finished:true,results:[]};
 s.sessions['2026-11-06']={queue:[{id:'v-trace',reason:'Next step'},{id:'v-rate',reason:'Next step'}],completed:['v-trace'],finished:false};
 const home=homePlan(s,STAGES,TASKS,now);assert.equal(home.phase,'resume');assert.deepEqual(home.queue.map(x=>x.id),['v-rate']);
});
test('finishing today does not silently start another session',()=>{
 const s=freshState();s.diagnostic={finished:true,results:[]};s.sessions['2026-11-06']={queue:[],completed:[],finished:true};
 assert.equal(homePlan(s,STAGES,TASKS,now).phase,'done');
});
test('old backups preserve learning records and receive a readable default',()=>{
 const s=freshState();delete s.settings.textSize;s.records=[{taskId:'l-count',stage:'loops',pass:true,assisted:false,mode:'practice',at:now.toISOString(),note:'My earlier note'}];
 const restored=validateState(s,TASKS);assert.equal(restored.settings.textSize,'comfortable');assert.equal(restored.records[0].note,'My earlier note');
 s.settings.textSize='large';assert.equal(validateState(s,TASKS).settings.textSize,'large');
});

test('an opened starting check stays findable before its first answer',()=>{
 const s=freshState();s.diagnostic={finished:false,results:[]};
 s.records=[{taskId:'v-rate',stage:'values',pass:true,mode:'practice',at:now.toISOString()}];
 s.sessions['2026-11-06']={queue:[],completed:[],finished:true};
 assert.equal(homePlan(s,STAGES,TASKS,now).phase,'assessment-resume');
});

// Home chapter practice must reuse actual task drafts without rewriting saved sessions.
test('Home coding uses the current chapter and restores an existing authored task draft',()=>{
 const s=freshState();const code=TASKS.filter(t=>t.stage==='values'&&['code','debug'].includes(t.type));
 assert(code.length>1);s.drafts[code[1].id]='my unfinished code';
 assert.equal(homeCodingTask(s,TASKS,'values').id,code[1].id);
});
test('Home chapter selection skips completed code when another current task remains',()=>{
 const s=freshState();const code=TASKS.filter(t=>t.stage==='values'&&['code','debug'].includes(t.type));
 s.records.push({taskId:code[0].id,pass:true});assert.equal(homeCodingTask(s,TASKS,'values').id,code[1].id);
});
test('Home coding selection never mutates diagnostic or daily session data',()=>{
 const s=freshState();s.diagnostic={finished:false,results:[]};s.sessions['2026-11-06']={queue:[{id:'v-rate'}],completed:[],finished:false};
 const before=JSON.stringify(s);homeCodingTask(s,TASKS,'values');assert.equal(JSON.stringify(s),before);
 assert.equal(homeCodingTask(s,[],'none'),null);
});
