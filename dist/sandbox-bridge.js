// Original Fieldwork code. Runs inside the opaque-origin sandbox frame, which owns its worker;
// neither receives progress. runner.js loads this file with the frame's nonce and passes the
// parent origin as a data attribute, so the frame needs no inline script.
(function sandboxBridge(parentOrigin) {
 // Without a real parent origin nothing could be checked, so never start.
 if (typeof parentOrigin !== 'string' || !/^https?:\/\/[^/]+$/.test(parentOrigin)) return;
 addEventListener('message', function initialise(event) {
  if (event.source !== parent || event.origin !== parentOrigin || !event.ports[0] ||
      !event.data || typeof event.data.source !== 'string' || !Number.isSafeInteger(event.data.request?.id)) return;
  removeEventListener('message', initialise);
  const port = event.ports[0];
  const {source, runtimeURL, request} = event.data;
  const url = URL.createObjectURL(new Blob([
   `self.FIELDWORK_RUNTIME_URL = ${JSON.stringify(runtimeURL)};\n`, source
  ], {type:'text/javascript'}));
  const worker = new Worker(url);
  // WebKit may still be reading a tiny blob script after the constructor returns.
  worker.onmessage = ({data}) => {URL.revokeObjectURL(url);port.postMessage({type:'worker-message',id:request.id,payload:data});};
  worker.onerror = () => {URL.revokeObjectURL(url);port.postMessage({type:'worker-message',id:request.id,payload:{type:'error',id:request.id,message:'The isolated worker could not start.'}});};
  port.onmessage = ({data}) => {
   if(data?.type==='stop' && data.id===request.id){
    worker.terminate();URL.revokeObjectURL(url);
    port.postMessage({type:'stopped',id:request.id});
    port.close();
   }
  };
  worker.postMessage(request);
 }, false);
})(document.currentScript?.dataset.parentOrigin);
