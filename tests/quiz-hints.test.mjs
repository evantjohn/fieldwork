import test from 'node:test';
import assert from 'node:assert/strict';
import {TASKS} from '../dist/content.js';

test('every prediction has one specific hint for each wrong choice and none for the answer',()=>{
 const predictions=TASKS.filter(t=>t.type==='predict');
 assert(predictions.length>0);
 for(const t of predictions){
  assert.equal(t.choiceHints?.length,t.choices.length,t.id+': one entry per choice');
  t.choiceHints.forEach((hint,i)=>{
   if(i===t.answer)assert.equal(hint,null,t.id+': the answer has no hint');
   else assert(typeof hint==='string'&&hint.trim().length>20,t.id+': choice '+i+' has a hint');
  });
  const wrong=t.choiceHints.filter(h=>h!==null);
  assert.equal(new Set(wrong).size,wrong.length,t.id+': hints are distinct');
 }
});
