"""Checks for worked examples. Shared by verify_curriculum.py and the browser test.

The runtime checks use only the standard library, so the browser test can send
this file to the real Python worker and run them in the app's own Python.

Three shapes, chosen by the exercise type:
- code and debug: steps=[{text, code}]. Steps run in order as one program.
  whole=True starts a new program (a debug example's complete fix).
  aside=True runs on top of the steps before it but isn't kept; it must fail as
  stated (error='ZeroDivisionError', endless=True).
  broken=True labels a version that has the problem; fix=N names the step
  that fixes it (the next step if left out), and the checks confirm it.
  Every print has a '# prints' comment, at the end of its line or on its own
  line just above when it won't fit. If a step only makes sense as part of a
  block that later steps finish, the last step shows the whole thing.
- predict: source and steps=[{line, text, values, prints}], one step per line
  Python runs.
- parsons: lines=[[line, why]] in order; swappable=[[a, b]] lines that may swap.
"""
import ast, copy, io, re, sys, tokenize

WIDTH = 42        # characters; 44 fit in the panel at 390 px, two kept spare for wider fonts
TRACE_WIDTH = 39  # a traced snippet also shows line numbers
# Lines that are only structure, which any example of the idea needs. They don't count as repeating a solution.
STRUCTURE = re.compile(r'^(try:|else:|finally:|except \w+:|continue|break|pass|return( None| True| False)?|if __name__ == "__main__":|def __init__\(self\):)$')
# Names fixed by Python convention, which any example of the idea uses.
CONVENTION = {'self'}


class Endless(Exception):
    pass


def run(src, limit=5000):
    """Run src as a program. Record each line Python runs, the values after it,
    what each line printed and the value of each bare expression."""
    try:
        tree = ast.parse(src)
    except SyntaxError as e:
        return dict(output='', error=type(e).__name__, error_line=None, events=[], after=[], prints=[], claims={})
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

    error, error_line = None, None
    old = sys.gettrace()
    sys.settrace(tracer)
    try:
        exec(code, g)
    except Endless:
        error = 'endless'
    except Exception as e:  # an example may be meant to fail
        error = type(e).__name__
        tb = e.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == '<example>':
                error_line = tb.tb_lineno
            tb = tb.tb_next
    finally:
        sys.settrace(old)
    final = snapshot()
    after = [events[i + 1][1] if i + 1 < len(events) else final for i in range(len(events))]
    return dict(output=out.getvalue(), error=error, error_line=error_line, events=events, after=after, prints=prints, claims=claims)


def fmt(value):
    return '"%s"' % value if isinstance(value, str) else str(value)


def comment_claims(src):
    """Comments that state a result, keyed by the line they describe. A comment on a
    line of its own describes the next line: for a '# prints' that won't fit at the end."""
    found, lines = {}, src.splitlines()
    for tok in tokenize.generate_tokens(io.StringIO(src).readline):
        if tok.type == tokenize.COMMENT:
            row = tok.start[0]
            if lines[row - 1].strip().startswith('#'):
                row += 1
                while row <= len(lines) and not lines[row - 1].strip():
                    row += 1
            found[row] = tok.string[1:].strip()
    return found


def print_lines(src):
    return sorted({n.lineno for n in ast.walk(ast.parse(src))
                   if isinstance(n, ast.Call) and getattr(n.func, 'id', '') == 'print'})


def names(code):
    """The names in some code, without keywords or the words inside strings."""
    import keyword
    found = set()
    try:
        for tok in tokenize.generate_tokens(io.StringIO(code + '\n').readline):
            if tok.type == tokenize.NAME and not keyword.iskeyword(tok.string):
                found.add(tok.string)
    except (tokenize.TokenError, IndentationError):
        found = set(re.findall(r'\b[A-Za-z_]\w*\b', code)) - set(keyword.kwlist)
    return found


def step_runs(example):
    """Run each step as a learner meets it: on top of the steps before it. Returns, per step,
    the run and what that step's own lines printed and showed."""
    found, program = [], ''
    for step in example['steps']:
        code = step.get('code')
        if not code:
            found.append(None)
            continue
        if step.get('whole'):
            program = ''
        start = program.count('\n') + 1
        src = program + code + '\n'
        r = run(src)
        own = range(start, start + code.count('\n') + 1)
        found.append(dict(run=r, src=src,
                          prints=[t for (ln, _, t) in r['prints'] if ln in own],
                          shown=[fmt(v) for ln, vs in r['claims'].items() if ln in own for v in vs]))
        if not step.get('aside'):
            program = src
    return found


def fixed_in(example, i, runs):
    """The step where the problem shown in step i stops (1-based), or None.
    An error or a loop that never ends: the first later step that uses the names of the
    line that failed (the whole loop's names) and runs to the end. A wrong result: the
    first later step that shows a different result of the same kind."""
    steps, broken = example['steps'], runs[i]
    if steps[i].get('endless'):
        kind, need = 'stops', names(steps[i]['code'])
    elif broken['run']['error']:
        line = broken['src'].splitlines()[broken['run']['error_line'] - 1] if broken['run']['error_line'] else ''
        kind, need = 'stops', names(line)
    else:
        kind, need = 'result', set()
    for j in range(i + 1, len(steps)):
        later = runs[j]
        if later is None or steps[j].get('broken') or later['run']['error']:
            continue
        if kind == 'stops' and need <= names(steps[j]['code']):
            return j + 1
        if kind == 'result':
            if broken['prints']:
                if later['prints'] and later['prints'] != broken['prints']:
                    return j + 1
            elif (later['prints'] or later['shown']) and (later['prints'] or later['shown']) != broken['shown']:
                return j + 1
    return None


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
    if task['type'] in ('code', 'debug'):
        runs = step_runs(example)
        for i, step in enumerate(example['steps']):
            if step.get('broken'):
                said, actual = step.get('fix', i + 2), fixed_in(example, i, runs)
                if said != actual:
                    problems.append(f'{where} step {i+1}: the label says step {said} fixes it, but the problem stops at step {actual}')
    if task['type'] == 'predict':
        r = run(example['source'])
        run_lines = [e[0] for e in r['events']]
        told = [s['line'] for s in example['steps']]
        if run_lines != told:
            problems.append(f'{where}: Python runs lines {run_lines}, the trace shows {told}')
        else:
            for i, step in enumerate(example['steps']):
                before, after = r['events'][i][1], r['after'][i]
                # The page shows 'shown', Python's own text for each value; JSON can turn 3.0 into 3.
                # Where it's there, check it, so the page shows exactly what Python holds.
                values = {k: ast.literal_eval(v) for k, v in step['shown'].items()} if step.get('shown') else step.get('values', {})
                if step.get('shown') and set(step['shown']) != set(step.get('values', {})):
                    problems.append(f'{where} trace step {i+1}: shown and values name different variables')
                changed = {k for k in after if k not in before or before[k] != after[k]}
                missing = changed - set(values)
                if missing:
                    problems.append(f'{where} trace step {i+1}: changes {sorted(missing)} but doesn’t show it')
                for k, v in values.items():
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

# Operators, by the chapter that teaches them. Anything not listed isn't taught yet.
OPERATORS = {'Add': 0, 'Sub': 0, 'Mult': 0, 'Div': 0, 'USub': 0, 'UAdd': 0,
             'Lt': 2, 'Gt': 2, 'LtE': 2, 'GtE': 2, 'Eq': 2, 'NotEq': 2, 'Not': 2, 'And': 2, 'Or': 2,
             'Is': 3, 'IsNot': 3, 'In': 4, 'NotIn': 4}
SYMBOLS = {'Mod': '%', 'FloorDiv': '//', 'Pow': '**', 'MatMult': '@', 'Invert': '~', 'BitAnd': '&',
           'BitOr': '|', 'BitXor': '^', 'LShift': '<<', 'RShift': '>>', 'NotEq': '!=', 'Is': 'is',
           'IsNot': 'is not', 'In': 'in', 'NotIn': 'not in'}


def later_ideas(src, chapter, explained=frozenset()):
    """Ideas in src that Fieldwork teaches after this chapter, as (idea, chapter).
    explained: names the example's own text explains in bold, which may come from an import."""
    found = []

    def need(idea, at):
        if at > chapter:
            found.append((idea, at))
    tree = ast.parse(src)
    for_targets = {id(n.target) for n in ast.walk(tree) if isinstance(n, ast.For)}
    # Functions the example defines, and functions passed in as parameters, are the example's own.
    own = {n.name for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.ClassDef))} | {n.arg for n in ast.walk(tree) if isinstance(n, ast.arg)}
    # A name brought in by an import counts as taught only where the example explains it in bold.
    imported = {a.asname or a.name for n in ast.walk(tree) if isinstance(n, ast.ImportFrom) for a in n.names}
    own |= imported & set(explained)
    for name in sorted(imported - set(explained)):
        found.append((f'{name}, imported but not explained in bold', 99))
    for node in ast.walk(tree):
        ops = [node.op] if isinstance(node, (ast.BinOp, ast.UnaryOp, ast.BoolOp, ast.AugAssign)) else list(node.ops) if isinstance(node, ast.Compare) else []
        for op in ops:
            kind = type(op).__name__
            need(SYMBOLS.get(kind, kind), OPERATORS.get(kind, 99))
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
                          'str': 4, 'float': 4, 'tuple': 4, 'type': 6, 'open': 7, 'zip': 8, 'next': 8, 'isinstance': 11}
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
    theirs = exercise_source(task) + '\n' + starter
    try:
        their_names = names_in(theirs)
    except SyntaxError:
        # A multiple-choice workflow question's "source" is a sentence, not code: no names to reuse.
        # Any other source must parse.
        if task['type'] != 'predict' or 'choices' not in task:
            problems.append(f'{where}: the exercise’s own code doesn’t parse')
        their_names = set()
    shared = (assigned_names(code) & their_names) - CONVENTION
    if shared:
        problems.append(f'{where}: reuses the exercise’s names {sorted(shared)}')
    bold = {re.sub(r'\(\s*\)$', '', b.strip('`')).strip() for b in re.findall(r'\*\*(.+?)\*\*', ' '.join(prose))}
    explained = {w for b in bold for w in re.findall(r'[A-Za-z_]\w*', b)}
    later = sorted({i for src in code_parts for i in later_ideas(src, chapter, explained)}, key=lambda x: x[1])
    if later:
        problems.append(f'{where}: uses ideas from later chapters: ' + ', '.join(f'{a} (Chapter {b})' for a, b in later))
    width = TRACE_WIDTH if task['type'] == 'predict' else WIDTH
    long = [l for src in shown for l in src.splitlines() if len(l) > width]
    if long:
        problems.append(f'{where}: lines over {width} characters: {long}')
    if task['type'] == 'debug':
        last = [s for s in example['steps'] if s.get('code')][-1]
        if not last.get('whole'):
            problems.append(f'{where}: a debug example must end with the complete fixed program')
    if task['type'] in ('code', 'debug'):
        for p in programs(task, example):
            if p.get('endless'):
                continue
            claims = comment_claims(p['code'])
            lines = p['code'].splitlines()
            printed = {ln for (ln, _, _) in run(p['code'])['prints']}
            for ln in print_lines(p['code']):
                # A print the program never reaches has nothing true to claim.
                if ln in printed and not claims.get(ln, '').startswith('prints '):
                    problems.append(f'{where}: "{lines[ln-1].strip()}" has no # prints comment')
        coded = [s for s in example['steps'] if s.get('code') and not s.get('aside')]
        def parses(code):
            try:
                ast.parse(code)
                return True
            except SyntaxError:
                return False
        if any(not parses(s['code']) for s in coded):
            last = coded[-1]
            built = [l.rstrip() for s in coded[:-1] for l in s['code'].splitlines() if l.strip()]
            missing = [l for l in built if l not in last['code'].splitlines()]
            if not last.get('whole') or missing:
                problems.append(f'{where}: code built up across steps must appear complete in the last step' + (f'; missing {missing}' if missing else ''))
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
            (['every print says what it prints', 'labels point at the fix', 'built-up code shown whole'] if task['type'] in ('code', 'debug') else []) + \
            ['no solution', f'Ch 0 to {chapter} ideas', 'width', 'voice']
    return problems, names


def problems(task, example, chapter, bridge=''):
    found, _ = static_problems(task, example, chapter, bridge)
    return found + runtime_problems(task, example)


# ------------------------------------------------------------ Read and Try screens

# Ideas a Read screen teaches before the chapter that covers them fully. Chapter 2's first Read
# screen explains def and return, because its exercises are written inside a function.
READ_EARLY = {'functiondef': 2, 'return': 2}


def _flat(blocks):
    for b in blocks:
        if isinstance(b, list):
            yield from _flat(b)
        else:
            yield b


def screen_text(item):
    """Everything a Read or Try screen says, as one string."""
    return ' '.join(_flat(item.get('blocks', []) + item.get('after', []) + [item.get('pip', ''), item.get('done', '')]))


def screen_problems(stage, chapter):
    """Read and Try code uses only ideas taught up to this chapter, and every '# prints' or
    '# value' comment in it is true. (verify_curriculum checks that it runs as stated.)"""
    problems = []
    steps = stage.get('steps', {})
    for kind, items in (('Read', steps.get('read', [])), ('Try', steps.get('try', []))):
        for item in items:
            where = f'{stage["id"]} {kind} "{item["title"]}"'
            src = item['code']
            try:
                ast.parse(src)
            except SyntaxError:
                # A screen about errors may show code Python can't read; it must say so.
                if not item.get('expectError'):
                    problems.append(f'{where}: the code doesn’t parse')
                continue
            bold = {re.sub(r'\(\s*\)$', '', b.strip('`')).strip() for b in re.findall(r'\*\*(.+?)\*\*', screen_text(item))}
            explained = {w for b in bold for w in re.findall(r'[A-Za-z_]\w*', b)}
            later = [(idea, at) for idea, at in later_ideas(src, chapter, explained)
                     if READ_EARLY.get(idea, 99) > chapter
                     # A screen about errors calls a misspelt name on purpose.
                     and not (item.get('expectError') and at == 99 and idea.endswith('()'))]
            if later:
                problems.append(f'{where}: uses ideas from later chapters: ' + ', '.join(f'{a} (Chapter {b})' for a, b in sorted(set(later), key=lambda x: x[1])))
            if comment_claims(src) and not item.get('expectError'):
                problems.extend(check_comments(src, run(src), where))
    return problems


def check_solution_problems(tasks, stages):
    """No Read or Try screen and no worked example contains a line of a Check exercise's
    solution. Lines given in the exercise's starter, and lines that are only structure, don't count."""
    solution_lines = {}
    for task in tasks:
        if task.get('check'):
            starter = task.get('starter', '')
            for line in task['solution'].splitlines():
                line = line.strip()
                if line and not STRUCTURE.match(line) and line not in starter:
                    solution_lines.setdefault(line, task['id'])
    places = []
    for stage in stages:
        steps = stage.get('steps', {})
        for kind in ('read', 'try'):
            for item in steps.get(kind, []):
                spans = '\n'.join(re.findall(r'`([^`]+)`', screen_text(item)))
                places.append((f'{stage["id"]} {kind.title()} "{item["title"]}"', item['code'] + '\n' + spans))
    for task in tasks:
        example = task.get('workedExample')
        if example:
            spans = '\n'.join(re.findall(r'`([^`]+)`', ' '.join(example_prose(task, example))))
            places.append((f'{task["id"]} worked example', '\n'.join(example_code(task, example)) + '\n' + spans))
    return [f'{where}: contains the line "{line}" from Check exercise {owner}'
            for where, haystack in places for line, owner in solution_lines.items() if line in haystack]


# ------------------------------------------------------------ exercise code

# Questions whose source describes a workflow in words rather than code.
NOT_CODE = {'ml-leak', 'ai-holdout'}

# Exercises that use an idea before Fieldwork teaches it, with the batch that will fix each one.
# The check fails on any use not listed here, and on any listed use that has gone, so the list
# shrinks as batches land.
KNOWN_EARLY_IDEAS = {
    ('l-enumerate', 'solution', 'tuple'): 'Batch 1, Chapter 3',
    ('l-enumerate', 'solution', 'listcomp'): 'Batch 1, Chapter 3',
    ('c-unique', 'solution', 'setcomp'): 'Batch 2, Chapter 4',
    ('c-filter', 'solution', 'listcomp'): 'Batch 2, Chapter 4',
    ('c-tuple', 'solution', 'f-string'): 'Batch 2, Chapter 4',
    ('f-optional', 'solution', 'listcomp'): 'Batch 3, Chapter 5',
    # Learners see this starter, so the Chapter 3 batch rewrites it with ideas taught by Chapter 6.
    ('r-average', 'starter', 'generatorexp'): 'Batch 1, Chapter 3',
    ('r-average', 'solution', 'generatorexp'): 'Not yet planned, Chapter 6',
    ('io-csv', 'solution', 'generatorexp'): 'Not yet planned, Chapter 7',
    ('io-lines', 'solution', 'listcomp'): 'Not yet planned, Chapter 7',
}


def exercise_idea_problems(tasks, stages, known=KNOWN_EARLY_IDEAS):
    """An exercise's starter code, predict code and reference solution use only ideas taught by
    its chapter. Returns (problems, stale): uses that aren't known exceptions, and known
    exceptions that no longer occur."""
    chapter_of = {s['id']: i for i, s in enumerate(stages)}
    problems, found = [], set()
    for task in tasks:
        chapter = chapter_of[task['stage']]
        for part in ('starter', 'source', 'lines', 'solution'):
            src = task.get(part)
            if src is None:
                continue
            src = '\n'.join(src) if isinstance(src, list) else src
            try:
                tree = ast.parse(src)
            except SyntaxError:
                # A starter can be broken on purpose: fixing it is the exercise.
                if not (part == 'starter' or (part == 'source' and task['id'] in NOT_CODE)):
                    problems.append(f'{task["id"]} {part}: the code doesn’t parse')
                continue
            # An exercise's statement introduces what it imports.
            imported = {a.asname or a.name for n in ast.walk(tree) if isinstance(n, (ast.Import, ast.ImportFrom)) for a in n.names}
            for idea, at in sorted(set(later_ideas(src, chapter, imported)), key=lambda x: x[1]):
                if READ_EARLY.get(idea, 99) <= chapter:
                    continue
                key = (task['id'], part, idea)
                found.add(key)
                if key not in known:
                    problems.append(f'{task["id"]} {part} (Chapter {chapter}): uses {idea}, taught in Chapter {at}')
    stale = [f'{k[0]} {k[1]}: no longer uses {k[2]}; remove it from KNOWN_EARLY_IDEAS' for k in known if k not in found]
    return problems, stale
