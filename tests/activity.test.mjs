import test from 'node:test';
import assert from 'node:assert/strict';
import {activityView} from '../dist/activity.js';
const predict={type:'predict'},code={type:'code'};
test('a new prediction has one gated answer action until a choice is made',()=>{
 assert.equal(activityView(predict,{passed:false,choice:null},null).canCheck,false);
 assert.equal(activityView(predict,{passed:false,choice:1},null).canCheck,true);
});
test('a correct answer goes to the explanation stage',()=>{
 const view=activityView(predict,{passed:true,choice:1},{pass:true});
 assert.equal(view.phase,'result');assert.equal(view.mood,'celebrate');
});
test('a wrong quiz answer keeps the instruction at the top; the feedback below the answers says what to try',()=>{
 const view=activityView(predict,{passed:false,choice:0},{pass:false,quiz:true,hint:'Look at line 3.'});
 assert.equal(view.phase,'question');assert.equal(view.canCheck,true);
 assert.equal(view.guide,'Read the code, choose an answer, then select Check your answer.');
});
test('a failed answer keeps the question available for another attempt',()=>{
 const view=activityView(code,{passed:false},{checks:[{pass:false}]});
 assert.equal(view.phase,'question');assert.equal(view.canCheck,true);assert.equal(view.mood,'think');
});
test('running or outdated results do not show a success stage',()=>{
 assert.equal(activityView(code,{passed:true},{loading:'Running your code…'},true).phase,'question');
 assert.equal(activityView(code,{passed:true},{outdated:true}).phase,'question');
});

test('runtime and stop explanations remain visible through Pip',()=>{
 const message='Python could not start. Your draft is saved.';
 assert.equal(activityView(code,{passed:false},{message,pass:false}).guide,message);
});

test('preparation guidance distinguishes the language and keeps cancellation clear',()=>{
 const python=activityView(code,{passed:false},{loading:'Warming up Python…'},true,'Python');
 const sql=activityView(code,{passed:false},{loading:'Opening SQLite…'},true,'SQL');
 assert.equal(python.canCheck,false);assert.equal(sql.canCheck,false);
 assert(python.guide.includes('Python is getting ready'));assert(python.guide.includes('Stop'));
 assert(sql.guide.includes('SQL'));assert(sql.guide.includes('Stop'));assert(!sql.guide.includes('Pandas'));
});
test('preparation guidance mentions pandas only when the exercise loads it',()=>{
 const plain=activityView(code,{passed:false},{loading:'Warming up Python…'},true,'Python');
 const pandas=activityView({type:'code',packages:['pandas']},{passed:false},{loading:'Loading data tools…'},true,'Python');
 assert(!plain.guide.includes('Pandas'),'a plain Python exercise');
 assert(pandas.guide.includes('Pandas takes longer to load.'),'an exercise that loads pandas');
});
test('running guidance no longer describes interpreter preparation',()=>{
 const running=activityView(code,{passed:false},{loading:'Running your code…'},true,'Python');
 assert.equal(running.phase,'question');assert.equal(running.canCheck,false);
 assert(running.guide.includes('running'));assert(!running.guide.includes('getting ready'));
});
