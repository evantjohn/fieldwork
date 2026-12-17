import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,statsFor,recommendedStage,buildSession,addedSinceFinished} from '../dist/engine.js';

// A two-chapter course. The first chapter gains a Check exercise on 15 December.
const stages=[{id:'one'},{id:'two'}];
const older=[{id:'p1',stage:'one',type:'code'},{id:'p2',stage:'one',type:'code'},{id:'p3',stage:'one',type:'debug'}];
const added={id:'c1',stage:'one',type:'code',check:true,added:'2026-12-15'};
const second=[{id:'n1',stage:'two',type:'code'},{id:'n2',stage:'two',type:'code'}];
const before=[...older,...second],after=[...older,added,...second];
const pass=(taskId,day,stage='one',assisted=false)=>({taskId,stage,pass:true,assisted,at:day+'T10:00:00.000Z',confidence:'sure'});
const learner=records=>({...freshState(),records});
const now=new Date('2026-12-20T12:00:00Z');

test('someone who finished a chapter before its Check existed keeps it finished',()=>{
  const s=learner([pass('p1','2026-12-01'),pass('p2','2026-12-04'),pass('p3','2026-12-09')]);
  const st=statsFor('one',s,after,now);
  assert.deepEqual([...addedSinceFinished('one',s,after)],['c1']);
  assert.equal(st.total,3,'the new exercise is left out of their total');
  assert.equal(st.solved,st.total,'the chapter still reads as finished');
  assert.equal(recommendedStage(s,stages,after),'two','the next chapter is still recommended');
  assert.ok(!buildSession(s,stages,after,now).some(x=>x.id==='c1'),'it isn’t offered as a next step');
});

test('their progress level and Retained are exactly what they were before the exercise was added',()=>{
  const s=learner([pass('p1','2026-12-01'),pass('p2','2026-12-04'),pass('p3','2026-12-09')]);
  const was=statsFor('one',s,before,now),is=statsFor('one',s,after,now);
  assert.equal(was.level,'retained');
  assert.equal(is.level,was.level);
  assert.equal(is.solved,was.solved);
  assert.equal(is.total,was.total);
});

test('someone who finished the chapter after the Check was added still has it to do',()=>{
  const s=learner([pass('p1','2026-12-01'),pass('p2','2026-12-04'),pass('p3','2026-12-16')]);
  assert.equal(addedSinceFinished('one',s,after).size,0);
  assert.equal(statsFor('one',s,after,now).total,4);
  assert.equal(recommendedStage(s,stages,after),'one');
});

test('someone part-way through the chapter sees the new exercise as part of it',()=>{
  const s=learner([pass('p1','2026-12-01')]);
  assert.equal(addedSinceFinished('one',s,after).size,0);
  assert.equal(statsFor('one',s,after,now).total,4);
});

test('passing the new exercise counts it, and the chapter stays finished',()=>{
  const s=learner([pass('p1','2026-12-01'),pass('p2','2026-12-04'),pass('p3','2026-12-09'),pass('c1','2026-12-18')]);
  const st=statsFor('one',s,after,now);
  assert.equal(addedSinceFinished('one',s,after).size,0);
  assert.equal(st.total,4);
  assert.equal(st.solved,4);
});

test('a supported pass still finishes a chapter, and a failed attempt doesn’t',()=>{
  const supported=learner([pass('p1','2026-12-01'),pass('p2','2026-12-04',undefined,true),pass('p3','2026-12-09')]);
  assert.equal(addedSinceFinished('one',supported,after).size,1);
  const failed=learner([pass('p1','2026-12-01'),pass('p2','2026-12-04'),{...pass('p3','2026-12-09'),pass:false}]);
  assert.equal(addedSinceFinished('one',failed,after).size,0);
});
