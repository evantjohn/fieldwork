// The only database is a disposable, synthetic, in-memory SQLite fixture.
self.onmessage=async({data})=>{
 try{
  self.postMessage({type:'status',id:data.id,stage:'loading',message:'Opening SQLite…'});
  self.sqlite3ApiConfig={disable:{vfs:{kvvfs:true,opfs:true,'opfs-vfs':true,'opfs-sahpool':true,'opfs-wl':true}},warn:()=>{},log:()=>{}};
  importScripts(new URL('sqlite3.js',self.FIELDWORK_RUNTIME_URL).href);
  const sqlite=await sqlite3InitModule({locateFile:name=>new URL(name,self.FIELDWORK_RUNTIME_URL).href,print:()=>{},printErr:()=>{}});
  self.postMessage({type:'status',id:data.id,stage:'running',message:'Running your query…'});
  const result=FieldworkSQL.executeQuery(sqlite,data);
  self.postMessage({type:'result',id:data.id,...result});
 }catch(error){self.postMessage({type:'error',id:data.id,message:String(error)});}
};
