import {freshState,validateState} from './engine.js';
export const BACKUP_FORMAT='fieldwork-progress';
export const BACKUP_VERSION=2;
export const LEGACY_PYTHON_KEY='python-fieldwork-v1';
const object=value=>value!==null && typeof value==='object' && !Array.isArray(value);

export function validateTrackState(raw,track){
 if(!object(raw))throw new Error('Progress must contain a state object.');
 const ids=new Set(track.tasks.map(t=>t.id));
 for(const key of ['drafts','draftSupport','project','sessions'])
  if(raw[key]!=null && !object(raw[key]))throw new Error(`${key} must be an object.`);
 for(const [id,code] of Object.entries(raw.drafts || {}))
  if((id!=='sandbox' && !ids.has(id)) || typeof code!=='string' || code.length>50000)throw new Error('A draft does not belong to this track or exceeds 50,000 characters.');
 for(const [id,value] of Object.entries(raw.draftSupport || {}))
  if(!ids.has(id) || typeof value!=='boolean')throw new Error('A draft support record is invalid for this track.');
 for(const [id,value] of Object.entries(raw.project || {}))
  if(!track.missionIds.includes(id) || typeof value!=='boolean')throw new Error('A project milestone is invalid for this track.');
 if(raw.pin!=null && !track.stages.some(s=>s.id===raw.pin))throw new Error('The pinned chapter does not belong to this track.');
 if(raw.diagnostic!=null){
  if(!object(raw.diagnostic) || typeof raw.diagnostic.finished!=='boolean' || !Array.isArray(raw.diagnostic.results))throw new Error('The starting check is invalid.');
  for(const r of raw.diagnostic.results)
   if(!object(r) || !track.diagnostic.includes(r.id) || typeof r.pass!=='boolean' || typeof r.assisted!=='boolean')throw new Error('A starting-check result is invalid for this track.');
 }
 for(const [day,session] of Object.entries(raw.sessions || {})){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day) || !object(session) || !Array.isArray(session.queue) || session.queue.length>6 || !Array.isArray(session.completed) || typeof session.finished!=='boolean')throw new Error('A daily practice session is invalid.');
  if(session.queue.some(t=>!object(t) || !ids.has(t.id)) || session.completed.some(id=>!ids.has(id)))throw new Error('A review queue contains an exercise from another track.');
 }
 if(Array.isArray(raw.journal) && raw.journal.some(n=>!object(n) || typeof n.text!=='string' || n.text.length>10000 || (n.taskId!=null && !ids.has(n.taskId))))throw new Error('A field note is invalid for this track.');
 return validateState(raw,track.tasks);
}
function envelope(track,state){return {format:BACKUP_FORMAT,version:BACKUP_VERSION,track:track.id,curriculumVersion:track.curriculumVersion,state};}
export function makeBackup(track,state){return envelope(track,validateTrackState(state,track));}
export function parseBackup(raw,track,{allowLegacyPython=false}={}){
 if(object(raw) && raw.version===1 && raw.format===undefined){
  if(raw.track!==undefined && raw.track!=='python')throw new Error('A legacy Python backup cannot claim another track.');
  if(track.id!=='python')throw new Error('Legacy version 1 backups belong to Python. Switch to Python to import this file.');
  if(!allowLegacyPython)throw new Error('This is a legacy Python backup. Explicit Python migration is required.');
  return {state:validateTrackState(raw,track),legacy:true};
 }
 if(!object(raw) || raw.format!==BACKUP_FORMAT)throw new Error('This is not a Fieldwork progress backup.');
 if(raw.version!==BACKUP_VERSION)throw new Error(`Unsupported backup version ${String(raw.version)}; this app supports version 2 and legacy Python version 1.`);
 if(raw.track!==track.id)throw new Error(`This backup belongs to ${String(raw.track)}. Switch to that track before importing.`);
 if(raw.curriculumVersion!==track.curriculumVersion)throw new Error('The backup curriculum version is not supported by this track.');
 return {state:validateTrackState(raw.state,track),legacy:false};
}
export function saveProgress(storage,track,state){
 storage.setItem(track.progressNamespace,JSON.stringify(envelope(track,state)));
}
export function loadProgress(storage,track){
 const current=storage.getItem(track.progressNamespace);
 if(current!==null)return {...parseBackup(JSON.parse(current),track),migrated:false};
 const legacy=track.id==='python'?storage.getItem(LEGACY_PYTHON_KEY):null;
 if(legacy!==null){
  const {state}=parseBackup(JSON.parse(legacy),track,{allowLegacyPython:true});
  saveProgress(storage,track,state); // Never delete or replace the original key.
  return {state,migrated:true};
 }
 return {state:freshState(),migrated:false};
}
