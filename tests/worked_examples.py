"""Checks for worked examples. Shared by verify_curriculum.py and the browser test.

The runtime checks use only the standard library, so the browser test can send
this file to the real Python worker and run them in the app's own Python.

Three shapes, chosen by the exercise type:
- code and debug: steps=[{text, code}]. Steps run in order as one program.
  whole=True starts a new program (a debug example's complete fix).
  aside=True runs on top of the steps before it but isn't kept; it must fail as
  stated (error='ZeroDivisionError', endless=True).
  broken=True labels a version that has the problem.
- predict: source and steps=[{line, text, values, prints}], one step per line
  Python runs.
- parsons: lines=[[line, why]] in order; swappable=[[a, b]] lines that may swap.
"""
import ast, copy, io, re, sys, tokenize

WIDTH = 42        # characters; 44 fit in the panel at 390 px, two kept spare for wider fonts
TRACE_WIDTH = 39  # a traced snippet also shows line numbers
# Lines that are only structure, which any example of the idea needs. They don't count as repeating a solution.
STRUCTURE = re.compile(r'^(try:|else:|finally:|except \w+:|continue|break|pass|return( None| True| False)?)$')


class Endless(Exception):
    pass


def run(src, limit=5000):
    """Run src as a program. Record each line Python runs, the values after it,
    what each line printed and the value of each bare expression."""
    try:
        tree = ast.parse(src)
    except SyntaxError as e:
        return dict(output='', error=type(e).__name__, events=[], after=[], prints=[], claims={})
    g = {'__name__': '__main__'}
    events, prints, claims = [], [], {}
    out = io.StringIO()

    def snapshot(frame=None):
        # Names in the program, plus a function's own names while it runs. Functions themselves aren't values to trace.
        names = {k: v for k, v in g.items() if not k.startswith('__') and k not in ('print', '__claim__')}
        if frame is not None and frame.f_code.co_name != '<module>':
            names.update(frame.f_locals)
        found = {}
        for k, v in names.items():
            if not callable(v):
                try:
                    found[k] = copy.deepcopy(v)
                except Exception:
                    found[k] = v
        return found

    def fake_print(*args, sep=' ', end='\n'):
        text = sep.join(str(a) for a in args) + end
        out.write(text)
        prints.append((sys._getframe(1).f_lineno, len(events) - 1, text))

    def claim(line, value):
        claims.setdefault(line, []).append(value)
        return value

    class Claims(ast.NodeTransformer):
        def visit_Expr(self, node):
            if isinstance(node.value, ast.Call) and getattr(node.value.func, 'id', '') == 'print':
                return node
            node.value = ast.Call(ast.Name('__claim__', ast.Load()), [ast.Constant(node.lineno), node.value], [])
            return node

    g['print'], g['__claim__'] = fake_print, claim
    code = compile(ast.fix_missing_locations(Claims().visit(tree)), '<example>', 'exec')

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != '<example>':
            return None
        if event == 'line':
            events.append([frame.f_lineno, snapshot(frame)])
            if len(events) > limit:
                raise Endless()
        return tracer

    error = None
    old = sys.gettrace()
    sys.settrace(tracer)
    try:
        exec(code, g)
    except Endless:
        error = 'endless'
    except Exception as e:  # an example may be meant to fail
        error = type(e).__name__
    finally:
        sys.settrace(old)
    final = snapshot()
    after = [events[i + 1][1] if i + 1 < len(events) else final for i in range(len(events))]
    return dict(output=out.getvalue(), error=error, events=events, after=after, prints=prints, claims=claims)


def fmt(value):
    return '"%s"' % value if isinstance(value, str) else str(value)


def comment_claims(src):
    found = {}
    for tok in tokenize.generate_tokens(io.StringIO(src).readline):
        if tok.type == tokenize.COMMENT:
            found[tok.start[0]] = tok.string[1:].strip()
    return found


def check_comments(src, result, where):
    """'# prints A, then B' after a print; '# value' after a bare expression."""
    problems, lines = [], src.splitlines()
    for line, text in comment_claims(src).items():
        if text.startswith('prints '):
            want = text[len('prints '):].split(', then ')
            got = [t.rstrip('\n') for (ln, _, t) in result['prints'] if ln == line]
            if got != want:
                problems.append(f'{where}: "{lines[line-1].strip()}" says it prints {want}, it printed {got}')
        else:
            got = [fmt(v) for v in result['claims'].get(line, [])]
            if got != [text]:
                problems.append(f'{where}: "{lines[line-1].strip()}" says {text}, the value is {got}')
    return problems


def exercise_source(task):
    if task['type'] == 'predict':
        return task['source']
    if task['type'] == 'parsons':
        return '\n'.join(task['lines'])
    return task['solution']


def programs(task, example):
    """Each program a learner could copy from the example, with what it should do."""
    if task['type'] == 'predict':
        return [dict(label='snippet', code=example['source'], expect=example['expect'], error=example.get('error'))]
    if task['type'] == 'parsons':
        found = [dict(label='in order', code='\n'.join(l for l, _ in example['lines']), expect=example['expect'])]
        for a, b in example.get('swappable', []):
            lines = [l for l, _ in example['lines']]
            lines[a], lines[b] = lines[b], lines[a]
            found.append(dict(label=f'lines {a+1} and {b+1} swapped', code='\n'.join(lines), expect=example['expect']))
        return found
    found, program, segment = [], '', 1
    for i, step in enumerate(example['steps'], 1):
        if not step.get('code'):
            continue
        if step.get('aside'):
            found.append(dict(label=f'step {i}', code=program + step['code'] + '\n', error=step.get('error'),
                              endless=bool(step.get('endless')), expect=step.get('expect')))
            continue
        if step.get('whole') and program:
            found.append(dict(label=f'program {segment}', code=program, expect=None))
            program, segment = '', segment + 1
        program += step['code'] + '\n'
    found.append(dict(label='final program', code=program, expect=example['expect']))
    return found


def runtime_problems(task, example):
    """Everything that depends on running the code."""
    where, problems = task['id'], []
    for p in programs(task, example):
        r = run(p['code'])
        here = f'{where} {p["label"]}'
        if p.get('endless'):
            if r['error'] != 'endless':
                problems.append(f'{here}: should never finish, but it did ({r["error"]})')
            continue
        if r['error'] != p.get('error'):
            problems.append(f'{here}: should stop with {p.get("error")}, got {r["error"]}' if p.get('error') else f'{here}: stops with {r["error"]}')
        if p.get('error') and p.get('expect') is None:
            continue
        if p['expect'] is not None and r['output'] != p['expect']:
            problems.append(f'{here}: prints {r["output"]!r}, expected {p["expect"]!r}')
        problems += check_comments(p['code'], r, here)
    if task['type'] == 'predict':
        r = run(example['source'])
        run_lines = [e[0] for e in r['events']]
        told = [s['line'] for s in example['steps']]
        if run_lines != told:
            problems.append(f'{where}: Python runs lines {run_lines}, the trace shows {told}')
        else:
            for i, step in enumerate(example['steps']):
                before, after = r['events'][i][1], r['after'][i]
                changed = {k for k in after if k not in before or before[k] != after[k]}
                missing = changed - set(step.get('values', {}))
                if missing:
                    problems.append(f'{where} trace step {i+1}: changes {sorted(missing)} but doesn’t show it')
                for k, v in step.get('values', {}).items():
                    if k not in after or after[k] != v or type(after[k]) is not type(v):
                        problems.append(f'{where} trace step {i+1}: says {k} is {v!r}, it’s {after.get(k)!r}')
                if step.get('error') and (i != len(example['steps']) - 1 or step['error'] != r['error']):
                    problems.append(f'{where} trace step {i+1}: says Python stops with {step["error"]}, it stops with {r["error"]}')
                printed = ''.join(t for (_, ev, t) in r['prints'] if ev == i).rstrip('\n')
                if printed != (step.get('prints') or ''):
                    problems.append(f'{where} trace step {i+1}: says it prints {step.get("prints")!r}, it prints {printed!r}')
    theirs = run(exercise_source(task)) if task['type'] in ('predict', 'parsons') else None
    if theirs and (theirs['output'], theirs['error']) == (example['expect'], example.get('error')):
        problems.append(f'{where}: prints the same as the exercise')
    return problems


# ------------------------------------------------------------ static checks

def later_ideas(src, chapter):
    """Ideas in src that Fieldwork teaches after this chapter, as (idea, chapter)."""
    found = []

    def need(idea, at):
        if at > chapter:
            found.append((idea, at))
    tree = ast.parse(src)
    for_targets = {id(n.target) for n in ast.walk(tree) if isinstance(n, ast.For)}
    # Functions the example defines, and functions passed in as parameters, are the example's own.
    own = {n.name for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)} | {n.arg for n in ast.walk(tree) if isinstance(n, ast.arg)}
    for node in ast.walk(tree):
        kind = type(node).__name__
        if kind in ('If', 'Compare', 'BoolOp', 'IfExp'): need(kind.lower(), 2)
        elif kind == 'UnaryOp' and isinstance(node.op, ast.Not): need('not', 2)
        elif kind == 'Constant' and (node.value is None or isinstance(node.value, bool)): need(repr(node.value), 2)
        elif kind in ('For', 'While', 'AugAssign', 'Break', 'Continue', 'List'): need(kind.lower(), 3)
        elif kind == 'Tuple' and id(node) not in for_targets: need('tuple', 4)
        elif kind in ('Dict', 'Set', 'Subscript', 'Slice'): need(kind.lower(), 4)
        elif kind in ('FunctionDef', 'Return', 'Lambda'): need(kind.lower(), 5)
        elif kind == 'JoinedStr': need('f-string', 5)
        elif kind in ('Try', 'Raise', 'Assert'): need(kind.lower(), 6)
        elif kind in ('With', 'Import', 'ImportFrom'): need(kind.lower(), 7)
        elif kind in ('ClassDef', 'ListComp', 'DictComp', 'SetComp', 'GeneratorExp'): need(kind.lower(), 8)
        elif kind == 'Call':
            f = node.func
            if isinstance(f, ast.Name) and f.id in own:
                continue
            if isinstance(f, ast.Name) and f.id.endswith('Error'):
                need(f.id + '()', 6)
            elif isinstance(f, ast.Name):
                taught = {'print': 0, 'int': 1, 'range': 3, 'enumerate': 3,
                          'len': 4, 'sum': 4, 'min': 4, 'max': 4, 'sorted': 4, 'list': 4, 'dict': 4, 'set': 4,
                          'str': 4, 'float': 4, 'tuple': 4, 'type': 6, 'open': 7}
                need(f.id + '()', taught.get(f.id, 99))
            elif isinstance(f, ast.Attribute):
                methods = {'append': 3, 'get': 4, 'add': 4, 'copy': 4, 'items': 4, 'keys': 4, 'values': 4}
                need('.' + f.attr + '()', methods.get(f.attr, 5))
    return found


def names_in(src):
    found = set()
    for node in ast.walk(ast.parse(src)):
        if isinstance(node, ast.Name):
            found.add(node.id)
        elif isinstance(node, ast.arg):
            found.add(node.arg)
    return found


def assigned_names(src):
    found = set()
    for n in ast.walk(ast.parse(src)):
        if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
            found.add(n.id)
        elif isinstance(n, (ast.arg, ast.FunctionDef)):
            found.add(n.arg if isinstance(n, ast.arg) else n.name)
    return found


def example_code(task, example):
    if task['type'] == 'predict':
        return [example['source']]
    if task['type'] == 'parsons':
        return ['\n'.join(l for l, _ in example['lines'])]
    return [s['code'] for s in example['steps'] if s.get('code')]


def example_prose(task, example, bridge=''):
    parts = [example['problem'], example['close']] + ([bridge] if example.get('bridge') else [])
    if task['type'] == 'parsons':
        return parts + [why for _, why in example['lines']]
    return parts + [s['text'] for s in example['steps']]


VOICE = [(r'!', 'exclamation mark'), (r' · ', 'middle dot'), (r'—', 'em dash'),
         (r'\b(color|behavior|organiz|summariz|center|favorite|analyz)', 'American spelling'),
         (r'\b(journey|unlock|empower|seamless|elevate|dive in|level up|supercharge|great job)', 'word to avoid'),
         (r'\b(simply|just|obviously|easy)\b', 'word that assumes it’s easy')]


def static_problems(task, example, chapter, bridge=''):
    """Checks that don't need the code to run. Returns (problems, names of checks)."""
    where, problems = task['id'], []
    shown = example_code(task, example)
    # Steps can split one function across several steps, so check whole programs.
    code_parts = [p['code'] for p in programs(task, example)]
    try:
        for src in code_parts:
            ast.parse(src)
    except SyntaxError:
        return [f'{where}: the code doesn’t parse'], []
    code = '\n'.join(code_parts)
    prose = example_prose(task, example, bridge)
    spans = '\n'.join(re.findall(r'`([^`]+)`', ' '.join(prose)))
    starter = task.get('starter', '')
    for line in exercise_source(task).splitlines():
        line = line.strip()
        if line and not STRUCTURE.match(line) and line not in starter and (line in code or line in spans):
            problems.append(f'{where}: repeats the exercise’s line "{line}"')
    shared = assigned_names(code) & names_in(exercise_source(task) + '\n' + starter)
    if shared:
        problems.append(f'{where}: reuses the exercise’s names {sorted(shared)}')
    later = sorted({i for src in code_parts for i in later_ideas(src, chapter)}, key=lambda x: x[1])
    if later:
        problems.append(f'{where}: uses ideas from later chapters: ' + ', '.join(f'{a} (Chapter {b})' for a, b in later))
    if task['type'] == 'predict':
        # Values reach the page as JSON, which drops the .0 from a float such as 25.0.
        whole_floats = [k for st in example['steps'] for k, v in st.get('values', {}).items()
                        if isinstance(v, float) and v.is_integer()]
        if whole_floats:
            problems.append(f'{where}: trace values {whole_floats} are whole-number floats, which the page would show without .0')
    width = TRACE_WIDTH if task['type'] == 'predict' else WIDTH
    long = [l for src in shown for l in src.splitlines() if len(l) > width]
    if long:
        problems.append(f'{where}: lines over {width} characters: {long}')
    if task['type'] == 'debug':
        last = [s for s in example['steps'] if s.get('code')][-1]
        if not last.get('whole'):
            problems.append(f'{where}: a debug example must end with the complete fixed program')
    text = ' '.join(prose)
    for pattern, label in VOICE:
        if re.search(pattern, text, re.I):
            problems.append(f'{where}: {label} in the text')
    for term in example.get('terms', []):
        if f'**{term}**' not in text and f'**`{term}`**' not in text:
            problems.append(f'{where}: the term "{term}" isn’t in bold where it’s explained')
    names = ['runs'] + (['trace'] if task['type'] == 'predict' else []) + \
            (['different result'] if task['type'] in ('predict', 'parsons') else []) + \
            (['ends with the fixed program'] if task['type'] == 'debug' else []) + \
            ['no solution', f'Ch 0 to {chapter} ideas', 'width', 'voice']
    return problems, names


def problems(task, example, chapter, bridge=''):
    found, _ = static_problems(task, example, chapter, bridge)
    return found + runtime_problems(task, example)
