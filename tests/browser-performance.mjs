import {writeFile} from 'node:fs/promises';
const engines=await import(process.env.FIELDWORK_PLAYWRIGHT_MODULE || 'playwright');
const name=process.env.FIELDWORK_BROWSER || 'chrome';
const engine=name==='chrome'?engines.chromium:engines[name];
const browser=await engine.launch({headless:true,...(name==='chrome'?{channel:'chrome'}:{}),...(process.env.FIELDWORK_BROWSER_PATH?{executablePath:process.env.FIELDWORK_BROWSER_PATH}:{})});
const results=[];
try{
 for(const scenario of ['python','pandas']){
  const context=await browser.newContext();const page=await context.newPage();
  await page.goto(process.env.FIELDWORK_QA_URL || 'http://127.0.0.1:8000');
  for(let attempt=0;attempt<4;attempt++){
   const timing=await page.evaluate(async({scenario,attempt})=>{
    const {IsolatedPythonRunner}=await import('./runner.js');
    return new Promise((resolve,reject)=>{
     const runner=new IsolatedPythonRunner();const started=performance.now();let readyAt;
     const timer=setTimeout(()=>{runner.terminate();reject(new Error('performance QA timeout'));},120000);
     runner.onerror=error=>{clearTimeout(timer);runner.terminate();reject(error);};
     runner.onmessage=async({data})=>{
      if(data.type==='status' && data.stage==='running')readyAt=performance.now()-started;
      if(data.type==='error'){clearTimeout(timer);runner.terminate();reject(new Error(data.message));}
      if(data.type==='result'){
       const total=performance.now()-started;clearTimeout(timer);await runner.terminate();
       if(data.error)return reject(new Error(data.error));
       resolve({scenario,attempt:attempt+1,cache:attempt?'same-context repeat':'fresh browser context',readyMs:Math.round(readyAt),totalMs:Math.round(total),output:data.output.trim()});
      }
     };
     runner.postMessage({id:attempt+1,code:scenario==='pandas'?'import pandas as pd\nprint(pd.DataFrame({"n":[2,3]}).n.sum())':'print(6 * 7)',packages:scenario==='pandas'?['pandas']:[]});
    });
   },{scenario,attempt});results.push(timing);console.log(JSON.stringify(timing));
  }
  await context.close();
 }
 await writeFile(process.env.FIELDWORK_PERFORMANCE_REPORT || 'audit/startup-performance.json',JSON.stringify({date:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),browser:name+' '+browser.version(),environment:'Local loopback, unthrottled desktop. Fresh context per scenario; each attempt uses a fresh isolated interpreter. Cache warmth is context-specific, not proof of all caches being empty.',results},null,2)+'\n');
}finally{await browser.close();}
