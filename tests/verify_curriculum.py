"""Check every reference implementation and its executable requirements."""
import ast
import json
from pathlib import Path
root = Path(__file__).resolve().parents[1]
content = (root / 'dist/content.js').read_text()
tasks = json.loads(content.split('export const TASKS = ',1)[1].split(';\nexport const DIAGNOSTIC',1)[0])
checked = 0
for task in tasks:
    if task['type'] in ('code', 'debug'):
        assert task.get('explanation', '').strip(), (task['id'], 'Missing authored success explanation')
        namespace = {'__name__': '__main__'}
        exec(task.get('setup', ''), namespace)
        exec(compile(task['solution'], task['id'], 'exec'), namespace)
        for check in task['checks']:
            assert eval(check['expr'], namespace), (task['id'], check['label'])
            checked += 1
    elif task['type'] == 'parsons':
        for order in task['acceptedOrders']:
            namespace = {}
            exec('\n'.join(task['lines'][i] for i in order), namespace)
            assert namespace['count'] == 2
worker = (root / 'dist/python-worker.js').read_text()
ast.parse(worker.split('runPythonAsync(`',1)[1].split('`);',1)[0])
print(f'{len(tasks)} exercises; {checked} reference-solution checks passed; worker Python parses.')
