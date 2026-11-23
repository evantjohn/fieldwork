"""Bounded distribution checks; these do not replace browser or legal review."""
from pathlib import Path
import json, hashlib, re, sys

root = Path(__file__).resolve().parents[1]
failures=[]
def check(ok, message):
    if not ok: failures.append(message)

def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()

official=json.loads((root/'audit/runtime-verification.json').read_text())
for item in official:
    check(item.get('matches') is True, 'Official runtime comparison incomplete: '+item['path'])
    check(sha(root/item['path']) == item.get('official_sha256'), 'Runtime changed: '+item['path'])

lock=json.loads((root/'dist/runtime/pyodide-lock.json').read_text())
wheels=0
for item in lock['packages'].values():
    path=root/'dist/runtime'/item['file_name']
    if path.exists():
        check(sha(path)==item['sha256'], 'Package checksum mismatch: '+path.name)
        wheels+=1
check(wheels==5,'Expected five audited package wheels')

retrieval=json.loads((root/'audit/upstream-retrieval.json').read_text())
for item in retrieval:
    check(item['status']!='failed','Unresolved upstream retrieval: '+item['component'])
    if item['status']=='retrieved':
        path=root/item['path']
        check(path.is_file(), 'Missing upstream asset: '+item['path'])
        if path.exists(): check(sha(path)==item['sha256'], 'Upstream asset changed: '+item['path'])

for path in ['LICENSE','THIRD_PARTY_NOTICES.md','dist/licenses.html','dist/privacy.html',
             'dist/Learning_Approach.md','dist/sample-waits.csv','dist/licenses/CPython-3.13.2.txt',
             'dist/licenses/CPython-incorporated-notices.txt','dist/licenses/Python-package-notices.txt',
             'dist/licenses/Lucide-Feather.txt','dist/licenses/DM-Sans-OFL.txt',
             'dist/licenses/Libre-Caslon-Display-OFL.txt']:
    check((root/path).is_file(),'Missing distribution material: '+path)

# A public clone legitimately has .git. Its presence cannot distinguish fresh
# public history from private history; publication must verify the initial export
# and root commit separately. Never include Git metadata in release archives.
for private_dir in ['.aws','.codex','.agents']:
    check(not (root/private_dir).exists(),'Private operator directory in source: '+private_dir)
check(not list(root.glob('*.tar.gz')),'Old deployment archives must not be included')
check(not (root/'dist/Python_Fieldwork_Research_Brief.md').exists(),'Legacy personal download remains')

owned=[*root.glob('*.md'),*root.glob('*.py'),*root.joinpath('docs').glob('*.md'),
       *root.joinpath('dist').glob('*.js'),*root.joinpath('dist').glob('*.html'),
       *root.joinpath('dist').glob('*.css'),*root.joinpath('dist').glob('*.md')]
# Required upstream attribution files are deliberately outside this personal-data scan.
patterns={
 'deployment identity':r'appgprj_[A-Za-z0-9_]+|oaiapp_[A-Za-z0-9_]+|git\.chatgpt-team\.site',
 'credential-shaped literal':r'\b(?:sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16})\b',
 'personalised greeting':r'\bHi\s+[A-Z][a-z]+,\s+I[’\x27]m Pip',
 'absolute development path':r'/workspace/|/Users/|/home/agent/',
}
for file in owned:
    text=file.read_text()
    for label,pattern in patterns.items():
        check(not re.search(pattern,text),label+' in '+str(file.relative_to(root)))

css=(root/'dist/style.css').read_text()
check('fonts.googleapis.com' not in css and '@import' not in css,'Remote stylesheet or font import remains')
check((root/'dist/fonts/DM-Sans.ttf').is_file() and (root/'dist/fonts/Libre-Caslon-Display.ttf').is_file(),'Local fonts missing')

app=(root/'dist/app.js').read_text()
check('private to you' not in app and 'Why do I sign in with ChatGPT?' not in app,'Private access copy remains')
check('Six field missions' in app,'Generic Python project missions missing')

# Track structure/status is executable configuration, not an exact source spelling.
import subprocess
public_check=subprocess.run([sys.executable,str(root/'scripts/public_source.py')],cwd=root,capture_output=True,text=True)
check(public_check.returncode==0,'Public-source scope check failed: '+public_check.stdout+public_check.stderr)
track_check=subprocess.run(['node','--input-type=module','-e',
    "import {TRACKS} from './dist/tracks.js'; console.log(JSON.stringify(TRACKS.map(({id,status,runner,progressNamespace,tasks})=>({id,status,runner,progressNamespace,count:tasks.length}))));"],cwd=root,capture_output=True,text=True)
check(track_check.returncode==0,'Track registry could not be read')
if track_check.returncode==0:
    tracks={t['id']:t for t in json.loads(track_check.stdout)}
    check(tracks['java']['status']=='planned' and tracks['java']['runner'] is None,'Java status is not truthful')
    check(tracks['python']['count']==75 and tracks['sql']['count']==9,'Unexpected Python/SQL curriculum size')
    check(len({t['progressNamespace'] for t in tracks.values()})==3,'Tracks share progress storage')

sqlite=json.loads((root/'audit/sqlite-runtime-verification.json').read_text())
check(sqlite['published_sha3_matches'] is True,'Official SQLite archive comparison missing')
for item in sqlite['files']:
    check(sha(root/item['path'])==item['sha256'],'SQLite runtime changed: '+item['path'])
for path in ['dist/licenses/SQLite-3.54.1.txt','dist/licenses/Emscripten-5.0.1.txt',
             'dist/licenses/Emscripten-5.0.1-musl.txt','dist/licenses/Emscripten-5.0.1-compiler-rt.txt',
             'dist/licenses/Emscripten-5.0.1-dlmalloc.txt']:
    check((root/path).is_file(),'Missing SQL distribution notice: '+path)

components=json.loads((root/'audit/component-register.json').read_text())
for component in components['components'] + components.get('development_tools', []):
    check(bool(component.get('licence')),'Unrecorded licence for '+component['name'])
    for notice in component.get('notice_files',[]):check((root/notice).is_file(),'Missing notice for '+component['name']+': '+notice)

if failures:
    print('Distribution checks failed:')
    for message in failures: print('- '+message)
    sys.exit(1)
print(f'Distribution checks passed: {len(official)} official runtime files, {wheels} wheels, {len(components["components"])} recorded components; bounded privacy scan clean.')
print('Public launch still requires the separate execution-isolation and production QA checklist.')
