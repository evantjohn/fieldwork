// Authored guidance for one activity at a time. This module does not call an AI.
export function activityView(task, attempt, feedback, busy=false,language='Python') {
  const result=!!attempt?.passed&&!busy&&!feedback?.outdated;
  const code=task.type==='code'||task.type==='debug';
  const canCheck=!busy&&(task.type!=='predict'||Number.isInteger(attempt?.choice));
  let guide=task.type==='predict'?'Read the example, choose an answer, then select Check my answer.':task.type==='parsons'?'Use the arrows to arrange the lines, then select Check the order.':'Fill in your code below, then select Run & check. You can ask me for a nudge whenever you need one.';
  let mood='calm';
  if(busy)guide=feedback?.loading?.startsWith('Running ')?'Your code is running. You can stop it if you need to.':language+' is getting ready. '+(language==='Python'?'Pandas can take a little longer. ':'')+'You can Stop; your code stays in the editor.';
  else if(feedback?.outdated)guide='Your code changed during the run. Check it again to test this version.';
  else if(feedback?.error){guide='There’s a clue in the error below. Take one small part at a time, or ask me for a nudge.';mood='think';}
  else if(feedback?.message&&!result){guide=feedback.message;mood='think';}
  else if(feedback&&!result){guide=code?'One of the checks needs another look. Try a small change, then run your code again.':'Not quite yet. Read it through once more, or ask me for a nudge.';mood='think';}
  if(result){guide='That works. Let’s keep the useful idea and take the next step.';mood='celebrate';}
  return {phase:result?'result':'question',canCheck,code,guide,mood,checkLabel:task.type==='predict'?'Check my answer':task.type==='parsons'?'Check the order':'Run & check'};
}
