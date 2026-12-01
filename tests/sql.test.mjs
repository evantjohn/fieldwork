import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import '../dist/sql-engine.js';
import {TASKS,STAGES,SQL_FIXTURE,SQL_TABLES} from '../dist/sql-content.js';
const script=await readFile(new URL('../dist/runtime/sqlite-3.54.1/sqlite3.js',import.meta.url),'utf8');
vm.runInThisContext(script,{filename:'sqlite3.js'});
globalThis.sqlite3ApiConfig={disable:{vfs:{kvvfs:true,opfs:true,'opfs-vfs':true,'opfs-sahpool':true,'opfs-wl':true}},warn:()=>{},log:()=>{}};
const wasm=new WebAssembly.Module(await readFile(new URL('../dist/runtime/sqlite-3.54.1/sqlite3.wasm',import.meta.url)));
const sqlite=await globalThis.sqlite3InitModule({instantiateWasm(imports,done){const instance=new WebAssembly.Instance(wasm,imports);done(instance,wasm);return instance.exports;},print:()=>{},printErr:()=>{}});
const {executeQuery,compareResult}=globalThis.FieldworkSQL;

test('all nine authored SQL solutions pass checks on the actual shipped SQLite WASM',()=>{
 assert.equal(sqlite.version.libVersion,'3.54.1');
 for(const task of TASKS){const result=executeQuery(sqlite,{code:task.solution,setup:task.setup,checks:task.checks});assert.equal(result.error,null,task.id+': '+result.error);assert(result.checks.every(c=>c.pass),task.id);}
});
test('row comparison preserves duplicates, NULL, types and explicit ordering',()=>{
 const actual={columns:['v'],rows:[[null],['1'],[1],[1]]};
 assert(compareResult(actual,{...actual,rows:[[1],[1],['1'],[null]],ordered:false}));
 assert(!compareResult(actual,{...actual,rows:[[null],['1'],[1]],ordered:false}));
 assert(!compareResult(actual,{...actual,rows:[[1],[1],['1'],[null]],ordered:true}));
 assert(!compareResult(actual,{columns:['other'],rows:actual.rows}));
});
test('wrong SQL gets behavioural feedback and a fresh fixture is used each time',()=>{
 const task=TASKS.find(t=>t.id==='sql-null');
 assert.equal(executeQuery(sqlite,{...task,code:'SELECT title FROM books WHERE borrower_id = NULL;'}).checks[0].pass,false);
 assert.equal(executeQuery(sqlite,{...task,code:task.solution}).checks[0].pass,true);
});
test('SQLite authorizer denies mutation, attachments, pragmas and unapproved functions',()=>{
 for(const code of ['DELETE FROM books;','ATTACH DATABASE ":memory:" AS outside;','PRAGMA query_only=OFF;','SELECT load_extension("anything");','SELECT randomblob(100000000);'])
  assert(executeQuery(sqlite,{code,setup:SQL_FIXTURE}).error,code);
 const result=executeQuery(sqlite,{code:"SELECT 'DROP TABLE books' AS text;",setup:SQL_FIXTURE});assert.equal(result.error,null);
});
test('parser, VM budget and result bounds reject multiple statements, runaway recursion and oversized results',()=>{
 for(const code of ['SELECT 1; SELECT 2;', 'WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n) SELECT sum(x) FROM n;', 'WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<201) SELECT x FROM n;', "SELECT '"+'x'.repeat(1001)+"';"])
  assert(executeQuery(sqlite,{code,setup:SQL_FIXTURE}).error,code.slice(0,100));
});

test('each SQL chapter offers three distinct tasks for the existing retention rule',()=>{
 for(const stage of STAGES)assert(TASKS.filter(t=>t.stage===stage.id).length>=3,stage.id);
});

test('readable fixture tables describe the exact executable rows, columns, duplicates and NULL values',()=>{
 for(const table of SQL_TABLES){
  const result=executeQuery(sqlite,{code:`SELECT * FROM ${table.name} ORDER BY id;`,setup:SQL_FIXTURE,checks:[{label:table.name,columns:table.columns,rows:table.rows,ordered:true}]});
  assert.equal(result.error,null);assert(result.checks[0].pass,table.name);
 }
});
