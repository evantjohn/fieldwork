import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {executionPolicy,runnerMessage,createRunner} from '../dist/runner.js';

// The bridge runs as a classic script inside the sandbox frame; it reads the parent origin from its own script tag.
const bridgeSource=readFileSync(new URL('../dist/sandbox-bridge.js',import.meta.url),'utf8');
// An explicit undefined means the script tag has no origin attribute (a default parameter would hide that).
const runBridge=(context,...origin)=>{const parentOrigin=origin.length?origin[0]:'https://app.test';return vm.runInNewContext(bridgeSource,{document:{currentScript:{dataset:parentOrigin===undefined?{}:{parentOrigin}}},...context});};

test('execution CSP permits only runtime requests and disposable blob workers',()=>{
 const policy=executionPolicy('https://example.test/runtime/','testnonce');
 assert(policy.includes("default-src 'none'"));
 assert(policy.includes('connect-src https://example.test/runtime/;'));
 assert(policy.includes('worker-src blob:;'));
 assert(policy.includes("frame-src 'none'"));
 assert(!policy.includes("'self'"));
 assert(!policy.includes('https:;'));
 assert(policy.includes("script-src 'nonce-testnonce' 'wasm-unsafe-eval' https://example.test/runtime/;"));
 assert(!policy.includes("'unsafe-eval'"),'JavaScript eval stays blocked in the sandbox');
 assert(!policy.includes("'unsafe-inline'"));
});
test('malformed and unrelated execution messages are ignored',()=>{
 for(const value of [null,{}, {type:'status',stage:'unknown'}, {type:'result',id:1,checks:null}])
  assert.equal(runnerMessage(value),null);
});
test('results bound strings, checks and trace data before rendering',()=>{
 const result=runnerMessage({type:'result',id:1,output:'x'.repeat(20000),error:'e'.repeat(6000),checks:Array(150).fill({pass:false,label:'test'}),trace:Array(200).fill({line:2,locals:{value:'x'.repeat(300)}})});
 assert.equal(result.output.length,12000);
 assert.equal(result.error.length,5000);
 assert.equal(result.checks.length,100);
 assert.equal(result.checks[0].pass,false);
 assert.equal(result.trace.length,120);
 assert.equal(result.trace[0].locals.value.length,180);
});

test('trace steps keep their event and frame, and anything else becomes a line event',()=>{
 const result=runnerMessage({type:'result',id:1,output:'',checks:[],trace:[{line:1,locals:{},event:'line',frame:1},{line:3,locals:{x:'1'},event:'return',frame:1},{line:2,locals:{},event:'call',frame:-4},{line:2,locals:{}}]});
 assert.deepEqual(result.trace.map(s=>[s.event,s.frame]),[['line',1],['return',1],['line',0],['line',0]]);
});
test('all messages require the current run identity and structured payloads',()=>{
 for(const type of ['status','error','result']){
  const data={type,id:4,stage:'running',message:'hello',output:'',error:null,checks:[],trace:[]};
  assert.equal(runnerMessage(data,5),null);
  assert.equal(runnerMessage({...data,id:undefined},5),null);
  assert.equal(runnerMessage({...data,id:NaN},5),null);
  assert.equal(runnerMessage(data,4).id,4);
 }
 assert.equal(runnerMessage({type:'result',id:1,output:{},checks:[]},1),null);
 assert.equal(runnerMessage({type:'status',id:1,stage:'running',message:{}},1),null);
});

test('bridge ignores non-parent sources, wrong origins and malformed handshakes',()=>{
 const parent={};let handler;let spawned=0;let removed=0;
 runBridge({
  parent,addEventListener:(_type,fn)=>handler=fn,removeEventListener:()=>removed++,
  URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{}},Blob:class {},
  Worker:class {constructor(){spawned++;}postMessage(){}},
 });
 const valid={source:parent,origin:'https://app.test',ports:[{postMessage(){}}],data:{source:'',runtimeURL:'https://app.test/runtime/',request:{id:1}}};
 for(const event of [{...valid,source:{}},{...valid,origin:'null'},{...valid,ports:[]},{...valid,data:null},{...valid,data:{source:'',request:{id:'1'}}}])handler(event);
 assert.equal(spawned,0);assert.equal(removed,0);
 handler(valid);assert.equal(spawned,1);assert.equal(removed,1);
});

test('bridge without a usable parent origin never listens',()=>{
 for(const origin of [undefined,'','null','javascript:alert(1)','https://app.test/path']){
  const parent={};let handler;let spawned=0;
  runBridge({parent,addEventListener:(_type,fn)=>handler=fn,removeEventListener:()=>{},URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{}},Blob:class {},Worker:class {constructor(){spawned++;}postMessage(){}}},origin);
  assert.equal(handler,undefined,'no message listener is added');
  assert.equal(spawned,0);
 }
});

test('planned and unknown tracks cannot create a runner',()=>{
 assert.throws(()=>createRunner('java'),/available runner/);
 assert.throws(()=>createRunner('unknown'),/Unknown language/);
});

test('worker messages cannot impersonate bridge-owned cancellation acknowledgements',()=>{
 const parent={};let handler,worker;const sent=[];
 runBridge({
  parent,addEventListener:(_type,fn)=>handler=fn,removeEventListener:()=>{},
  URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{}},Blob:class {},
  Worker:class {constructor(){worker=this;}postMessage(){}terminate(){this.terminated=true;}},
 });
 const port={postMessage:message=>sent.push(message),close(){}};
 handler({source:parent,origin:'https://app.test',ports:[port],data:{source:'',runtimeURL:'https://app.test/runtime/',request:{id:7}}});
 worker.onmessage({data:{type:'stopped',id:7}});
 assert.equal(sent[0].type,'worker-message');assert.equal(sent[0].payload.type,'stopped');
 port.onmessage({data:{type:'stop',id:8}});assert.equal(worker.terminated,undefined);
 port.onmessage({data:{type:'stop',id:7}});assert.equal(worker.terminated,true);assert.equal(sent[1].type,'stopped');
});

test('hostile structured-clone values cannot throw during message normalisation',()=>{
 const hostile={toString:0,valueOf:0};
 assert.equal(runnerMessage({type:'result',id:1,output:'',checks:[{label:hostile,pass:true}]}),null);
 assert.equal(runnerMessage({type:'result',id:1,output:'',checks:[{label:'check',pass:'true'}]}),null);
 const result=runnerMessage({type:'result',id:1,output:'',checks:[],trace:[{line:1,function:hostile,case:hostile,locals:{value:hostile}}]});
 assert.equal(result.trace[0].locals.value,'');
});
