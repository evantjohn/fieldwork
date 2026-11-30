"""Build/sign only after the optional archive workflow passes; never generate signing keys."""
from pathlib import Path
import argparse,hashlib,json,subprocess,tempfile,zipfile,shutil
from release_candidate import ROOT
from release_gate import failures
from public_source import is_public_path

ROOT_FILES={'AGENTS.md','README.md','LICENSE','THIRD_PARTY_NOTICES.md','package.json','build_content.py','.gitignore'}
PUBLIC_DIRS={'dist','docs','audit','scripts','tests'}

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--signing-key',type=Path)
    parser.add_argument('--output',type=Path,default=ROOT/'release-output');args=parser.parse_args()
    errors=failures(workflow='signed_archive')
    if errors:raise SystemExit('RELEASE BLOCKED; no archive/signature created:\n'+'\n'.join(errors))
    if args.signing_key is None:raise SystemExit('An owner-approved signing key is required; no key will be generated.')
    # Check publication inputs and notices again, after all manual/device evidence.
    subprocess.run(['python3',str(ROOT/'scripts/check_release.py')],cwd=ROOT,check=True)
    fingerprint=subprocess.check_output(['ssh-keygen','-lf',str(args.signing_key)],text=True).split()[1]
    status=json.loads((ROOT/'audit/release-qa.json').read_text())
    approval=status['workflows']['signed_archive']['gates']['owner_signing_identity']
    if approval.get('public_key_fingerprint')!=fingerprint:raise SystemExit('Signing key does not match the approved identity.')
    register=json.loads((ROOT/'audit/file-register.json').read_text())
    entries=register['files']
    for entry in entries:
        path=Path(entry['path'])
        if path.is_absolute() or '..' in path.parts or not path.parts:raise SystemExit('Invalid archive path')
        if not is_public_path(str(path)):raise SystemExit('Unreviewed publication input: '+str(path))
        if path.parts[0] not in PUBLIC_DIRS and str(path) not in ROOT_FILES:raise SystemExit('Unexpected archive input: '+str(path))
        if any(p in {'.git','.aws','.codex','.agents','node_modules','__pycache__'} for p in path.parts):raise SystemExit('Private/tooling input refused')
        file=ROOT/path
        if file.is_symlink() or not file.is_file():raise SystemExit('Missing/unsafe archive input: '+str(path))
        if hashlib.sha256(file.read_bytes()).hexdigest()!=entry['sha256']:raise SystemExit('File register is stale: '+str(path))
    if args.output.exists():raise SystemExit('Output already exists; select a new empty output path.')
    with tempfile.TemporaryDirectory(prefix='fieldwork-release-') as temporary:
        stage=Path(temporary);archive=stage/'fieldwork-release.zip'
        with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED) as bundle:
            for entry in entries:bundle.write(ROOT/entry['path'],entry['path'])
            bundle.write(ROOT/'audit/file-register.json','audit/file-register.json')
        sums=stage/'SHA256SUMS';sums.write_text(hashlib.sha256(archive.read_bytes()).hexdigest()+'  '+archive.name+'\n')
        subprocess.run(['ssh-keygen','-Y','sign','-f',str(args.signing_key),'-n','fieldwork-release',str(sums)],check=True)
        if not (stage/'SHA256SUMS.sig').is_file():raise SystemExit('Signature missing; no bundle exported.')
        args.output.mkdir(parents=True)
        for file in [archive,sums,stage/'SHA256SUMS.sig']:shutil.copyfile(file,args.output/file.name)
    print('Signed release bundle created with approved key fingerprint '+fingerprint)

if __name__=='__main__':main()
