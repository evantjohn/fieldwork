// Original behavioural checks. Shared verbatim by the browser worker and Node QA.
globalThis.FieldworkSQL=(()=>{
 const MAX_ROWS=200,MAX_COLUMNS=20,MAX_CELL=1000;
 function compareResult(actual,expected){
  if(JSON.stringify(actual.columns)!==JSON.stringify(expected.columns))return false;
  const rows=value=>value.map(row=>JSON.stringify(row));
  const a=rows(actual.rows),b=rows(expected.rows);
  if(!expected.ordered){a.sort();b.sort();} // Multisets: duplicates and types survive.
  return JSON.stringify(a)===JSON.stringify(b);
 }
 function executeQuery(sqlite,{code,setup='',checks=[]}){
  const {capi}=sqlite;
  const db=new sqlite.oo1.DB(':memory:','c');
  let result={columns:[],rows:[]};
  try{
   db.exec('PRAGMA hard_heap_limit=67108864; PRAGMA trusted_schema=OFF;');
   db.exec(setup);
   db.exec('PRAGMA query_only=ON;');
   capi.sqlite3_limit(db.pointer,capi.SQLITE_LIMIT_LENGTH,1000000);
   capi.sqlite3_limit(db.pointer,capi.SQLITE_LIMIT_SQL_LENGTH,50000);
   capi.sqlite3_limit(db.pointer,capi.SQLITE_LIMIT_COLUMN,MAX_COLUMNS);
   const functions=new Set(['count','sum','avg','min','max','coalesce','ifnull','nullif','round','abs','length','lower','upper','substr','substring','trim','ltrim','rtrim','like','glob','total']);
   capi.sqlite3_set_authorizer(db.pointer,(_context,action,arg0,arg1)=>{
    if(action===capi.SQLITE_FUNCTION)return functions.has(String(arg1 || arg0).toLowerCase())?capi.SQLITE_OK:capi.SQLITE_DENY;
    return [capi.SQLITE_SELECT,capi.SQLITE_READ,capi.SQLITE_RECURSIVE].includes(action)?capi.SQLITE_OK:capi.SQLITE_DENY;
   },0);
   const started=performance.now();let ticks=0;
   capi.sqlite3_progress_handler(db.pointer,5000,()=>++ticks>400 || performance.now()-started>1500?1:0,0);
   const statements=[];
   db.exec({sql:code,saveSql:statements,columnNames:result.columns,rowMode:'array',callback:row=>{
    if(result.rows.length>=MAX_ROWS)throw new Error(`Result exceeds ${MAX_ROWS} rows. Narrow the query.`);
    if(row.length>MAX_COLUMNS)throw new Error(`Result exceeds ${MAX_COLUMNS} columns.`);
    for(const value of row){
     if(typeof value==='string' && value.length>MAX_CELL)throw new Error(`A result cell exceeds ${MAX_CELL} characters.`);
     if(value!==null && !['string','number'].includes(typeof value))throw new Error('This foundation supports text, numbers and NULL results.');
    }
    result.rows.push(row);
   }});
   if(statements.length!==1 || !result.columns.length)throw new Error('Write one query that returns a table.');
   const output=JSON.stringify(result,null,2);
   if(output.length>12000)throw new Error('The displayed result exceeds 12,000 characters. Return fewer rows or columns.');
   return {output,error:null,checks:checks.map(check=>({label:check.label,pass:compareResult(result,check),detail:compareResult(result,check)?'':`Compare column names, NULL values and repeated rows.${check.ordered?' This question also checks row order.':' Row order is not checked.'}`})),trace:[]};
  }catch(error){return {output:'',error:String(error).slice(0,5000),checks:[],trace:[]};}
  finally{db.close();}
 }
 return Object.freeze({compareResult,executeQuery,MAX_ROWS,MAX_COLUMNS,MAX_CELL});
})();
