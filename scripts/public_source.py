"""Publication scope and bounded checks; not a guarantee that arbitrary prose is safe."""
from pathlib import Path, PurePosixPath
import json,re,subprocess

ROOT_FILES={'AGENTS.md','DESIGN.md','README.md','LICENSE','LICENSE-CONTENT','NOTICE','SECURITY.md','THIRD_PARTY_NOTICES.md','package.json','build_content.py','.gitignore'}
DOCS={'ABOUT.md','AI_ASSISTANCE.md','ARCHITECTURE.md','EXECUTION_ISOLATION.md','KNOWN_LIMITATIONS.md','LICENSING.md',
      'LANGUAGE_PLAN.md','PORTFOLIO_CASE_STUDY.md','PROGRESS_AND_TRACKS.md',
      'RELEASE_CHECKLIST.md','SQL_RUNTIME_AUDIT.md','STARTUP_PERFORMANCE.md','TESTING.md'}
AUDITS={'README.md','LICENSING_REVIEW.md','VERIFICATION_RESULTS.md',
        'component-register.json','embedded-notice-register.json','file-register.json','icon-map.json',
        'release-candidate.json','release-qa.json','runtime-verification.json',
        'sqlite-runtime-verification.json','upstream-retrieval.json','startup-performance.json'}
IMAGES={'home.png','python-exercise.png','sql-exercise.png','worked-example.png'}
FORBIDDEN={'.git','.aws','.codex','.agents','node_modules','__pycache__','owner-notes','release-output'}
CREDENTIAL=re.compile(r'\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,})\b|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')

def is_public_path(value):
    path=PurePosixPath(value)
    if path.is_absolute() or not path.parts or '\\' in value or '..' in path.parts:return False
    if any(part in FORBIDDEN or part.startswith('.env') for part in path.parts):return False
    if any(word in value.lower() for word in ['storage-state','preview-auth','credentials']):return False
    if len(path.parts)==1:return value in ROOT_FILES
    base=path.parts[0]
    if base=='docs':
        return (len(path.parts)==2 and path.name in DOCS) or (len(path.parts)==3 and path.parts[1]=='images' and path.name in IMAGES)
    if base=='audit':
        return (len(path.parts)==2 and path.name in AUDITS) or (len(path.parts)>=3 and path.parts[1] in {'upstream','tooling'})
    if base=='dist':return path.suffix in {'.html','.js','.css','.md','.csv','.txt','.json','.ttf','.woff2','.wasm','.zip','.whl','.svg'} or path.name=='_headers'
    if base=='scripts':return len(path.parts)==2 and path.suffix in {'.py','.mjs'}
    if base=='tests':return path.suffix in {'.py','.mjs'} or (len(path.parts)==3 and path.parts[1]=='fixtures' and path.name in {'QA-legacy-python-v1.json','QA-sql-v2.json'})
    return False

def public_files(root):
    return sorted(p for p in root.rglob('*') if p.is_file() and is_public_path(p.relative_to(root).as_posix()))

def audit_paths(root,paths):
    errors=[]
    for value in paths:
        if not is_public_path(value):errors.append(value+': outside reviewed publication scope');continue
        path=root/value
        if path.is_symlink() or not path.is_file():errors.append(value+': missing or symlink');continue
        # Upstream bytes/notices are checked against the separate component audit.
        if value.startswith(('dist/runtime/','dist/licenses/','audit/upstream/','audit/tooling/')):continue
        try:text=path.read_text()
        except UnicodeError:continue
        if CREDENTIAL.search(text):errors.append(value+': credential-shaped content (value withheld)')
        if path.suffix=='.json' and not value.startswith('tests/fixtures/'):
            try:data=json.loads(text)
            except ValueError:continue
            if isinstance(data,dict) and (data.get('format')=='fieldwork-progress' or {'records','journal','drafts'}<=data.keys()):
                errors.append(value+': learner-state JSON outside labelled test fixtures')
    return errors

def main():
    root=Path(__file__).resolve().parents[1]
    if (root/'.git').exists():
        paths=subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().split('\0')[:-1]
    else:paths=[p.relative_to(root).as_posix() for p in public_files(root)]
    errors=audit_paths(root,paths)
    if errors:raise SystemExit('Public-source checks failed:\n'+'\n'.join(errors))
    print(f'Public-source scope and bounded content checks passed for {len(paths)} files. Human review is still required.')

if __name__=='__main__':main()
