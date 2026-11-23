import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState} from '../dist/engine.js';
import {TASKS,STAGES,DIAGNOSTIC} from '../dist/content.js';
import {makeBackup,parseBackup,loadProgress,saveProgress,LEGACY_PYTHON_KEY} from '../dist/progress.js';
const python={id:'python',curriculumVersion:1,tasks:TASKS,stages:STAGES,diagnostic:DIAGNOSTIC,progressNamespace:'fieldwork-python-v2',missionIds:['p1','p2','p3','p4','p5','p6']};
// Deliberately collide every exercise ID to verify ownership, not naming luck.
const sql={...python,id:'sql',progressNamespace:'fieldwork-sql-v2'};
const java={...python,id:'java',progressNamespace:'fieldwork-java-v2'};
function storage(){const values=new Map();return {getItem:key=>values.has(key)?values.get(key):null,setItem:(key,value)=>values.set(key,value)};}
function populated(){const s=freshState();s.drafts['l-count']='count = 3';s.draftSupport['l-count']=true;s.project.p1=true;s.journal=[{id:'note',at:'2026-11-12T12:00:00Z',text:'An invented QA note',taskId:'l-count'}];s.records=[{taskId:'l-count',stage:'loops',pass:true,assisted:false,at:'2026-11-12T12:00:00Z',note:'An invented explanation',mode:'practice',confidence:'confident'}];s.diagnostic={finished:false,at:'2026-11-12T12:00:00Z',results:[{id:'v-trace',pass:true,assisted:false}]};s.sessions['2026-11-12']={queue:[{id:'l-count',reason:'Spaced recall'}],completed:[],finished:false};return s;}

test('legacy Python migration retains every supported learning field and original bytes',()=>{
 const db=storage(),old=populated(),raw=JSON.stringify(old);db.setItem(LEGACY_PYTHON_KEY,raw);
 const result=loadProgress(db,python);assert.equal(result.migrated,true);assert.deepEqual(result.state,old);
 assert.equal(db.getItem(LEGACY_PYTHON_KEY),raw);assert.deepEqual(loadProgress(db,python).state,old);
 assert.equal(loadProgress(db,python).migrated,false);
});
test('diagnostics, drafts, records, review queues and milestones stay independent despite ID collisions',()=>{
 const db=storage();saveProgress(db,python,populated());
 for(const track of [sql,java])assert.deepEqual(loadProgress(db,track).state.records,[]);
 const sqlState=populated();sqlState.drafts['l-count']='SELECT 1';sqlState.project.p1=false;sqlState.records[0].pass=false;saveProgress(db,sql,sqlState);
 assert.equal(loadProgress(db,python).state.drafts['l-count'],'count = 3');
 assert.equal(loadProgress(db,python).state.project.p1,true);assert.equal(loadProgress(db,sql).state.records[0].pass,false);
 assert.equal(loadProgress(db,java).state.diagnostic,null);assert.deepEqual(loadProgress(db,java).state.sessions,{});
 assert.throws(()=>parseBackup(makeBackup(python,populated()),sql),/belongs to python/);
});
test('legacy backups need explicit migration and cannot be imported into SQL or Java',()=>{
 assert.throws(()=>parseBackup(populated(),python),/Explicit Python migration/);
 assert.throws(()=>parseBackup({...populated(),track:'sql'},python,{allowLegacyPython:true}),/another track/);
 const old=populated();assert.deepEqual(parseBackup(old,python,{allowLegacyPython:true}).state,old);
 for(const track of [sql,java])assert.throws(()=>parseBackup(populated(),track,{allowLegacyPython:true}),/belong to Python/);
});
test('invalid backup versions, curricula and nested ownership are rejected meaningfully',()=>{
 const backup=makeBackup(python,populated());
 assert.throws(()=>parseBackup({...backup,version:99},python),/Unsupported backup version/);
 assert.throws(()=>parseBackup({...backup,curriculumVersion:99},python),/curriculum version/);
 for(const mutate of [s=>s.drafts.foreign='code',s=>s.sessions['2026-11-12'].queue[0].id='foreign',s=>s.project.foreign=true,s=>s.diagnostic.results[0].id='foreign']){
  const invalid=structuredClone(backup);mutate(invalid.state);assert.throws(()=>parseBackup(invalid,python),/track|milestone/);
 }
});
test('invalid new storage is not overwritten by an older legacy key',()=>{
 const db=storage();db.setItem(LEGACY_PYTHON_KEY,JSON.stringify(populated()));db.setItem(python.progressNamespace,'invalid JSON');
 assert.throws(()=>loadProgress(db,python));assert.equal(db.getItem(python.progressNamespace),'invalid JSON');
});
