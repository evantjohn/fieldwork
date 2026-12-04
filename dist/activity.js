// Authored guidance for one activity at a time. This module does not call an AI.
export function activityView(task, attempt, feedback, busy=false,language='Python') {
  const result=!!attempt?.passed&&!busy&&!feedback?.outdated;
  const code=task.type==='code'||task.type==='debug';
  const canCheck=!busy&&(task.type!=='predict'||Number.isInteger(attempt?.choice));
  let guide=task.type==='predict'?'Read the code, choose an answer, then select Check your answer.':task.type==='parsons'?'Use the arrows to arrange the lines, then select Check the order.':'Write your code in the editor, then select Run & check. If you’re stuck, ask me for a nudge.';
  if(task.check)guide='No hints on this one. Run your code as many times as you like.';
  let mood='calm';
  // Mention pandas only when this exercise loads it.
  if(busy)guide=feedback?.loading?.startsWith('Running ')?'Your code is running. Select Stop if it takes too long.':language+' is getting ready. '+(task.packages?.includes('pandas')?'Pandas takes longer to load. ':'')+'Your code stays in the editor if you select Stop.';
  else if(feedback?.outdated)guide='You changed the code during the run. Select Run & check again to test this version.';
  else if(feedback?.error){guide=task.check?'There’s a clue in the error below. Fix one thing at a time.':'There’s a clue in the error below. Fix one thing at a time, or ask me for a nudge.';mood='think';}
  else if(feedback?.quiz&&!result){/* Keep the instruction: the feedback below the answers says what to try. */}
  else if(feedback?.message&&!result){guide=feedback.message;mood='think';}
  else if(feedback&&!result){const failed=feedback.checks?.find(c=>!c.pass);guide=code?(failed?`The check “${failed.label}” didn’t pass. See what it expects, change one thing, then run again.`:'One check didn’t pass. See what it expects, change one thing, then run again.'):'That’s not it. Follow the code one line at a time, or ask me for a nudge.';mood='think';}
  if(result){guide='That works. Read why below, then carry on.';mood='celebrate';}
  return {phase:result?'result':'question',canCheck,code,guide,mood,checkLabel:task.type==='predict'?'Check your answer':task.type==='parsons'?'Check the order':'Run & check'};
}
