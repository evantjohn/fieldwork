import {getTrack} from './tracks.js';
// Original Fieldwork code. The frame's bridge lives in sandbox-bridge.js; neither frame nor worker receives progress.
export function executionPolicy(runtimeURL, nonce) {
 // Only audited runtime assets may be requested. No app-origin 'self' wildcard.
 // WebAssembly compilation is allowed; JavaScript eval is not.
 return `default-src 'none'; script-src 'nonce-${nonce}' 'wasm-unsafe-eval' ${runtimeURL}; connect-src ${runtimeURL}; worker-src blob:; child-src blob:; frame-src 'none'; base-uri 'none'; form-action 'none'`;
}

const boundedText=(value,max)=>typeof value==='string'?value.slice(0,max):typeof value==='number'||typeof value==='boolean'?String(value).slice(0,max):'';

export function runnerMessage(data, expectedId = data?.id) {
 if (!data || typeof data !== 'object' || !Number.isSafeInteger(data.id) || data.id < 1 || data.id !== expectedId) return null;
 if (data.type === 'status' && ['loading','running'].includes(data.stage))
  return typeof data.message==='string'?{type:'status',id:data.id,stage:data.stage,message:data.message.slice(0,200)}:null;
 if (data.type === 'error') return typeof data.message==='string'?{type:'error',id:data.id,message:data.message.slice(0,500)}:null;
 if (data.type !== 'result' || !Array.isArray(data.checks) || typeof data.output!=='string' ||
     (data.error!=null && typeof data.error!=='string') || (data.trace!=null && !Array.isArray(data.trace)) ||
     data.checks.slice(0,100).some(c=>!c || typeof c.label!=='string' || typeof c.pass!=='boolean')) return null;
 return {type:'result',id:data.id,output:String(data.output ?? '').slice(0,12000),
  error:data.error == null ? null : String(data.error).slice(-5000),
  checks:data.checks.slice(0,100).map(c=>({label:c.label.slice(0,300),pass:c?.pass===true,detail:boundedText(c.detail,500)})),
  trace:(Array.isArray(data.trace)?data.trace:[]).slice(0,120).map(s=>({
   line:Number.isSafeInteger(s?.line)?s.line:0,function:boundedText(s?.function,200),case:boundedText(s?.case,300),
   event:s?.event==='return'?'return':'line',frame:Number.isSafeInteger(s?.frame)&&s.frame>0?s.frame:0,
   locals:Object.fromEntries(Object.entries(s?.locals && typeof s.locals==='object'?s.locals:{}).slice(0,100).map(([k,v])=>[k.slice(0,200),boundedText(v,180)]))
  }))};
}

// Worker-shaped adapter keeps stop/navigation controls independent of the frame.
// A new instance is required for every attempt, including runs after success.
export class IsolatedRunner {
 constructor(trackId='python') {
  this.track=getTrack(trackId);
  if(this.track.status!=='implemented' || !this.track.runner)throw new Error('This track does not have an available runner.');
  this.sources=trackId==='python'?['python-worker.js']:['sql-engine.js','sql-worker.js'];
  this.runtimePath=trackId==='python'?'runtime/':'runtime/sqlite-3.54.1/';
  this.abort = new AbortController();this.closed=false;
 }
 postMessage(request) { this.start(request).catch(error=>{
  if (!this.closed) this.onerror?.(error);
 }); }
 async start(request) {
  if(this.started) throw new Error('A runner accepts exactly one attempt.');
  this.started=true;this.requestId=request?.id;
  if(!Number.isSafeInteger(request?.id) || request.id<1 || typeof request.code!=='string' || request.code.length>50000) throw new Error('Invalid execution request or source exceeds 50,000 characters.');
  const sources=await Promise.all(this.sources.map(async name=>{
   const response=await fetch(new URL(name,import.meta.url),{signal:this.abort.signal});
   if(!response.ok)throw new Error('Runner source unavailable');
   return response.text();
  }));
  const source=sources.join('\n');
  if(this.closed)return;
  const runtimeURL=new URL(this.runtimePath,import.meta.url).href;
  const nonce = crypto.randomUUID().replaceAll('-','');
  const frame = this.frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Isolated '+this.track.title+' execution';
  frame.setAttribute('sandbox','allow-scripts'); // Never add allow-same-origin.
  frame.setAttribute('referrerpolicy','no-referrer');
  const policy = executionPolicy(runtimeURL,nonce).replaceAll('&','&amp;').replaceAll('"','&quot;');
  const attr=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  // The bridge is a file, not inline code, so the page's own CSP needs no inline-script exception.
  frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${policy}"><script nonce="${nonce}" src="${attr(new URL('sandbox-bridge.js',import.meta.url).href)}" data-parent-origin="${attr(new URL(import.meta.url).origin)}"><\/script>`;
  frame.onload = () => {
   if (this.closed) return;
   frame.onload=null;
   const channel = new MessageChannel();
   this.port = channel.port1;
   this.port.onmessage = ({data}) => {
    if (this.closed) return;
    if(data?.type!=='worker-message' || data.id!==request.id)return;
    const message = runnerMessage(data.payload,request.id);
    if (message) this.onmessage?.({data:message});
   };
   // '*' is necessary for an opaque recipient; only this frame gets the port.
   frame.contentWindow.postMessage({source,runtimeURL,request},'*',[channel.port2]);
  };
  document.body.append(frame);
 }
 terminate() {
  if(this.closed) return this.stopped || Promise.resolve();
  this.closed = true;
  this.abort.abort();
  const cleanup=()=>{this.port?.close();this.frame?.remove();};
  if(!this.port){cleanup();return Promise.resolve();}
  // In Firefox discarding the frame alone does not synchronously stop its worker.
  // Ask the live bridge to terminate it explicitly, with bounded teardown fallback.
  this.stopped=new Promise(resolve=>{
   const done=()=>{clearTimeout(timer);cleanup();resolve();};
   const timer=setTimeout(done,250);
   this.port.onmessage=({data})=>{if(data?.type==='stopped' && data.id===this.requestId)done();};
   this.port.postMessage({type:'stop',id:this.requestId});
  });
  return this.stopped;
 }
}

export class IsolatedPythonRunner extends IsolatedRunner {
 constructor(){super('python');}
}
export function createRunner(trackId){return new IsolatedRunner(trackId);}
