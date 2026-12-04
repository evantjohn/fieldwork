/* Python executes in a disposable worker. No learner code is sent to a server. */
let python;
let init;
async function ready(id){
 if(!init) init=(async()=>{
   self.postMessage({type:'status',id,stage:'loading',message:'Warming up Python…'});
   importScripts(new URL('pyodide.js', self.FIELDWORK_RUNTIME_URL).href);
   python=await loadPyodide({indexURL:self.FIELDWORK_RUNTIME_URL});
   return python;
 })();
 return init;
}
// Pyodide's streaming-instantiation failure can leave its init promise pending.
// Surface failed downloads promptly, then let the parent discard this worker.
async function prepareRuntime(data){
 const originalFetch=self.fetch;
 const originalStreaming=WebAssembly.instantiateStreaming;
 let reported=false;
 const failed=error=>{
  if(!reported){reported=true;self.postMessage({type:'error',id:data.id,message:'A Python runtime file could not be downloaded or initialised. Check your connection and try again. '+String(error).slice(0,180)});}
  throw error;
 };
 self.fetch=async(...args)=>{
  try{
   const response=await originalFetch.apply(self,args);
   if(!response.ok)throw new Error('Runtime download returned HTTP '+response.status);
   return response;
  }catch(error){return failed(error);}
 };
 if(originalStreaming)WebAssembly.instantiateStreaming=(...args)=>originalStreaming.apply(WebAssembly,args).catch(failed);
 try{
  await ready(data.id);
  if(data.packages?.length){self.postMessage({type:'status',id:data.id,stage:'loading',message:'Loading data tools…'});await python.loadPackage(data.packages,{messageCallback:()=>{},errorCallback:()=>{}});
   if(data.packages.includes('pandas')){
    self.postMessage({type:'status',id:data.id,stage:'loading',message:'Preparing data tools…'});
    await python.runPythonAsync('import pandas');
   }}

 }finally{self.fetch=originalFetch;if(originalStreaming)WebAssembly.instantiateStreaming=originalStreaming;}
}
self.onmessage=async({data})=>{
 try{
  await prepareRuntime(data);
  self.postMessage({type:'status',id:data.id,stage:'running',message:'Running your code…'});
  python.globals.set('_fw_payload',JSON.stringify({code:data.code,checks:data.checks||[],setup:data.setup||'',trace:!!data.trace}));
  const result=await python.runPythonAsync(`
import json as _json, io as _io, contextlib as _contextlib, traceback as _traceback, sys as _sys
_fw = _json.loads(_fw_payload)
class _BoundedOutput(_io.StringIO):
    def write(self, value):
        remaining = 12000 - self.tell()
        if remaining > 0:
            super().write(value[:remaining])
        return len(value)
_out = _BoundedOutput()
_err = None
_checks = []
_ns = {"__name__": "__main__"}
_trace_steps = []
_current_case = "Your script"
def _learner_traceback(exc):
    # Show the learner's own frames only: drop the runner's internal "<exec>" frame.
    te = _traceback.TracebackException(type(exc), exc, exc.__traceback__)
    seen = set()
    link = te
    while link is not None and id(link) not in seen:
        seen.add(id(link))
        link.stack = _traceback.StackSummary.from_list([f for f in link.stack if f.filename != "<exec>"])
        link = link.__cause__ or link.__context__
    return "".join(te.format())
# A "line" event fires before a line runs. The next event in the same frame (another line, or
# "return" when the frame finishes) holds the values after it, so each event records its frame.
_frame_ids = {}
_frame_count = [0]
def _trace_fn(frame, event, arg):
    if frame.f_code.co_filename == "your_code.py" and event in ("line", "return") and len(_trace_steps) < 120:
        visible = {}
        for name, val in frame.f_locals.items():
            if not name.startswith("_") and type(val) in (int, float, str, bool, list, dict, tuple, type(None)):
                try:
                    visible[name] = repr(val)[:180]
                except Exception:
                    pass
        key = id(frame)
        if key not in _frame_ids:
            _frame_count[0] += 1
            _frame_ids[key] = _frame_count[0]
        _trace_steps.append({"line": frame.f_lineno, "locals": visible, "function": frame.f_code.co_name, "case": _current_case, "event": event, "frame": _frame_ids[key]})
        if event == "return":
            _frame_ids.pop(key, None)
    return _trace_fn
with _contextlib.redirect_stdout(_out), _contextlib.redirect_stderr(_out):
    try:
        if _fw["setup"]:
            exec(compile(_fw["setup"], "fixtures.py", "exec"), _ns)
        if _fw.get("trace"):
            _sys.settrace(_trace_fn)
        exec(compile(_fw["code"], "your_code.py", "exec"), _ns)
    except BaseException as exc:
        _err = _learner_traceback(exc)[-5000:]
    if _err is None:
        # Checks may read what the program printed, as text. Checks see a copy of the
        # learner's names, so they can't change them; the output itself is unchanged.
        _check_ns = dict(_ns)
        _check_ns["printed"] = _out.getvalue()
        for check in _fw["checks"]:
            _current_case = check["label"]
            try:
                passed = bool(eval(check["expr"], _check_ns))
                _checks.append({"label": check["label"], "pass": passed, "detail": "" if passed else "The result did not match this requirement. Trace this case and compare it with the specification."})
            except BaseException as exc:
                _checks.append({"label": check["label"], "pass": False, "detail": type(exc).__name__ + ": " + str(exc)[:300]})
_sys.settrace(None)
_json.dumps({"output": _out.getvalue(), "error": _err, "checks": _checks, "trace": _trace_steps})
`);
  self.postMessage({type:'result',id:data.id,...JSON.parse(result)});
 }catch(error){self.postMessage({type:'error',id:data.id,message:String(error)});}
};
