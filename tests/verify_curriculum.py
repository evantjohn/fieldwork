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
# Worked examples run as shown, print what they say, and never contain the exercise's own solution.
worked = 0
for task in tasks:
    example = task.get('workedExample')
    if not example:
        continue
    code = '\n'.join(step['code'] for step in example['steps'])
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(compile(code, 'worked', 'exec'), {'__name__': '__main__'})
    assert out.getvalue() == example['expect'], (task['id'], 'worked example output')
    solution_lines = [line.strip() for line in task['solution'].splitlines() if line.strip() and line.strip() not in task.get('starter', '')]
    assert not any(line in code for line in solution_lines), (task['id'], 'worked example repeats the solution')
    worked += 1
worker = (root / 'dist/python-worker.js').read_text()
ast.parse(worker.split('runPythonAsync(`',1)[1].split('`);',1)[0])
print(f'{len(tasks)} exercises; {checked} reference-solution checks passed; {examples} Read and Try examples ran as stated; {worked} worked example ran as stated; worker Python parses.')
