"""Check every reference implementation and its executable requirements."""
import ast
import contextlib
import io
import json
from pathlib import Path
root = Path(__file__).resolve().parents[1]
content = (root / 'dist/content.js').read_text()
tasks = json.loads(content.split('export const TASKS = ',1)[1].split(';\nexport const DIAGNOSTIC',1)[0])
stages = json.loads(content.split('export const STAGES = ',1)[1].split(';\nexport const TASKS',1)[0])
checked = 0
for task in tasks:
    if task['type'] in ('code', 'debug'):
        assert task.get('explanation', '').strip(), (task['id'], 'Missing authored success explanation')
        namespace = {'__name__': '__main__'}
        exec(task.get('setup', ''), namespace)
        printed = io.StringIO()
        with contextlib.redirect_stdout(printed):
            exec(compile(task['solution'], task['id'], 'exec'), namespace)
        # Checks may read what the program printed, as the worker allows.
        scope = dict(namespace, printed=printed.getvalue())
        for check in task['checks']:
            assert eval(check['expr'], scope), (task['id'], check['label'])
            checked += 1
        if task.get('check'):
            assert task['hints'] == [], (task['id'], 'Check exercises have no hints')
    elif task['type'] == 'parsons':
        for order in task['acceptedOrders']:
            namespace = {}
            exec('\n'.join(task['lines'][i] for i in order), namespace)
            assert namespace['count'] == 2
# Read examples run as shown (two deliberately stop with an error); Try code prints its stated starting output.
examples = 0
for stage in stages:
    for screen in stage.get('steps', {}).get('read', []):
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                exec(compile(screen['code'], 'read', 'exec'), {'__name__': '__main__'})
            raised = False
        except Exception:
            raised = True
        assert raised == bool(screen.get('expectError')), (stage['id'], screen['title'])
        examples += 1
    for item in stage.get('steps', {}).get('try', []):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            exec(compile(item['code'], 'try', 'exec'), {'__name__': '__main__'})
        assert out.getvalue() == item['original'], (stage['id'], item['title'])
        examples += 1
# Worked examples run as shown, print what they say, use only ideas taught so far
# and never contain the exercise's own solution. Check exercises have none.
import sys
sys.dont_write_bytecode = True  # no __pycache__ in the repo
sys.path.insert(0, str(root / 'tests'))
import worked_examples
stage_index = {s['id']: i for i, s in enumerate(stages)}
worked = 0
for task in tasks:
    example = task.get('workedExample')
    if not example:
        continue
    assert not task.get('check'), (task['id'], 'Check exercises have no worked example')
    problems = worked_examples.problems(task, example, stage_index[task['stage']])
    assert not problems, problems
    worked += 1
# Read and Try code uses only ideas taught so far, and says truly what it prints. No Read or Try
# screen and no worked example contains a line of a Check exercise's solution.
screens = [p for s in stages for p in worked_examples.screen_problems(s, stage_index[s['id']])]
assert not screens, screens
leaks = worked_examples.check_solution_problems(tasks, stages)
assert not leaks, leaks
# An exercise's starter, predict code and solution use only ideas taught by its chapter, apart
# from the known exceptions each later batch will fix.
early, stale = worked_examples.exercise_idea_problems(tasks, stages)
assert not early, early
assert not stale, stale
practise = sum(1 for t in tasks if not t.get('check'))
assert worked == practise, f'{practise - worked} Practise exercises have no worked example'
worker = (root / 'dist/python-worker.js').read_text()
ast.parse(worker.split('runPythonAsync(`',1)[1].split('`);',1)[0])
checks = sum(1 for t in tasks if t.get('check'))
print(f'{len(tasks)} exercises; {checked} reference-solution checks passed; {examples} Read and Try examples ran as stated and use only ideas taught so far; no screen or worked example shows a line of the {checks} Check solutions; exercise code uses only ideas taught so far, apart from {len(worked_examples.KNOWN_EARLY_IDEAS)} known exceptions in later chapters; {worked} of {practise} Practise exercises have a worked example, and each passed its checks; worker Python parses.')
