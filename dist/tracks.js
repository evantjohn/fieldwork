import * as python from './content.js';
import * as sql from './sql-content.js';
// Only tracks with lessons and a real tested runner are selectable.
export const TRACKS=[
 {id:'python',title:'Python',badge:'Py',status:'implemented',scope:'75 exercises · 11 chapters',runner:'pyodide',curriculumVersion:1,progressNamespace:'fieldwork-python-v2',stages:python.STAGES,tasks:python.TASKS,diagnostic:python.DIAGNOSTIC,missionIds:['p1','p2','p3','p4','p5','p6'],extension:'py',supportsTrace:true},
 {id:'sql',title:'SQL',badge:'SQL',status:'implemented',scope:'9 foundation queries · 3 chapters',runner:'sqlite',curriculumVersion:1,progressNamespace:'fieldwork-sql-v2',stages:sql.STAGES,tasks:sql.TASKS,diagnostic:sql.DIAGNOSTIC,missionIds:['p1'],extension:'sql',supportsTrace:false},
 {id:'java',title:'Java',badge:'J',status:'planned',scope:'Compiler, runtime and class-library review required',runner:null,curriculumVersion:0,progressNamespace:'fieldwork-java-v2',stages:[],tasks:[],diagnostic:[],missionIds:[],extension:'java',supportsTrace:false}
];
export function getTrack(id){const track=TRACKS.find(t=>t.id===id);if(!track)throw new Error('Unknown language track.');return track;}
