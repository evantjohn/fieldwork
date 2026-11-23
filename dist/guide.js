import {dayKey, buildSession, recommendedStage} from './engine.js';

// The guide is authored interface copy, not a conversational AI service.
export function mascot(mood='wave', extraClass='') {
  const happy=mood==='celebrate';
  const eyes=happy
    ? '<path d="M79 70q5-8 10 0m22 0q5-8 10 0" fill="none" stroke="#423b66" stroke-width="4" stroke-linecap="round"/>'
    : '<g class="pip-eyes"><ellipse cx="84" cy="68" rx="4.5" ry="6" fill="#423b66"/><ellipse cx="116" cy="68" rx="4.5" ry="6" fill="#423b66"/><circle cx="85.5" cy="66" r="1.3" fill="#fff"/><circle cx="117.5" cy="66" r="1.3" fill="#fff"/></g>';
  return `<svg class="pip pip--${mood} ${extraClass}" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    <ellipse cx="101" cy="183" rx="48" ry="8" fill="#dce4cf" opacity=".65"/>
    <g class="pip-arm-left"><path d="M66 123Q51 130 54 144" fill="none" stroke="#7a6bd0" stroke-width="12" stroke-linecap="round"/><circle cx="54" cy="152" r="9" fill="#f5e6d2" stroke="#6654ce" stroke-width="3"/></g>
    <rect x="73" y="156" width="22" height="23" rx="9" fill="#7a6bd0"/><rect x="107" y="156" width="22" height="23" rx="9" fill="#7a6bd0"/>
    <path d="M75 173h18m16 0h18" stroke="#5647a7" stroke-width="4" stroke-linecap="round"/>
    <rect x="64" y="109" width="72" height="53" rx="19" fill="#fbf4df" stroke="#6654ce" stroke-width="3"/>
    <rect x="78" y="122" width="44" height="25" rx="9" fill="#e1e9c6"/>
    <path d="m92 128-5 6 5 6m16-12 5 6-5 6" stroke="#6b8151" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="100" cy="155" r="2" fill="#b9a7df"/>
    <g class="pip-head"><path d="M100 36V23" stroke="#6654ce" stroke-width="4" stroke-linecap="round"/><path d="M100 24Q82 24 86 10q16-1 14 14Z" fill="#b4c78c" stroke="#6a8454" stroke-width="2"/><path d="m91 15 9 9" stroke="#6a8454" stroke-width="1.5"/>
      <rect x="43" y="34" width="114" height="78" rx="27" fill="#9384e0" stroke="#6654ce" stroke-width="3"/>
      <path d="M56 42q8-5 19-5" stroke="#c9bff9" stroke-width="3" stroke-linecap="round"/>
      <rect x="57" y="47" width="86" height="51" rx="19" fill="#fff9e9"/>
      <circle cx="49" cy="73" r="2.5" fill="#d5cef2"/><circle cx="151" cy="73" r="2.5" fill="#d5cef2"/>
      ${eyes}<ellipse cx="72" cy="81" rx="7" ry="3.5" fill="#efc2a7" opacity=".8"/><ellipse cx="128" cy="81" rx="7" ry="3.5" fill="#efc2a7" opacity=".8"/>
      <path d="M93 82q7 ${happy?'11':'7'} 14 0" fill="none" stroke="#6b577e" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <g class="pip-arm-right"><path d="M133 125Q151 132 162 113" fill="none" stroke="#7a6bd0" stroke-width="12" stroke-linecap="round"/><circle cx="166" cy="106" r="9" fill="#f5e6d2" stroke="#6654ce" stroke-width="3"/></g>
    ${happy?'<path d="m22 50 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm151-20 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#b2be7c"/>':''}
  </svg>`;
}

export function homePlan(state, stages, tasks, now=new Date()) {
  const date=dayKey(now);
  const currentStage=recommendedStage(state,stages,tasks);
  const hasPractice=state.records.some(r=>r.mode!=='diagnostic');
  const diagnosticStarted=!!state.diagnostic&&!state.diagnostic.finished;
  const saved=state.sessions[date];
  const pending=saved&&!saved.finished?saved.queue.filter(x=>!saved.completed?.includes(x.id)&&tasks.some(t=>t.id===x.id)):[];
  const phase=diagnosticStarted?'assessment-resume':!state.diagnostic?.finished&&!hasPractice?'assessment':saved?.finished?'done':pending.length?'resume':'practice';
  return {phase,currentStage,queue:pending.length?pending:buildSession(state,stages,tasks,now),diagnosticDone:state.diagnostic?.results.length||0,hasPractice};
}
