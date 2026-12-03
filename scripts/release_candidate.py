"""Fingerprint the frozen product; QA evidence must name these exact bytes."""
from pathlib import Path
import hashlib, json, argparse
ROOT=Path(__file__).resolve().parents[1]

# Root files frozen with dist/: the lesson generator and every licence that covers shipped bytes.
ROOT_INPUTS=['build_content.py','LICENSE','LICENSE-CONTENT','THIRD_PARTY_NOTICES.md']

def snapshot(root=ROOT):
    for name in ['dist/index.html',*ROOT_INPUTS]:
        if not (root/name).is_file():raise ValueError('Missing release input: '+name)
    paths=[*root.joinpath('dist').rglob('*'),*[root/name for name in ROOT_INPUTS]]
    files=[]
    for path in sorted(p for p in paths if p.is_file()):
        if path.is_symlink(): raise ValueError('A release input cannot be a symlink')
        files.append({'path':path.relative_to(root).as_posix(),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
    canonical=json.dumps(files,sort_keys=True,separators=(',',':')).encode()
    return {'schema':1,'scope':'Frozen product and licensing inputs; QA-only scripts/docs are separate','candidate_sha256':hashlib.sha256(canonical).hexdigest(),'files':files}

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--freeze',action='store_true');args=parser.parse_args()
    current=snapshot()
    if args.freeze:
        (ROOT/'audit/release-candidate.json').write_text(json.dumps(current,indent=2)+'\n')
        print('Frozen candidate:',current['candidate_sha256'])
    else:
        frozen=json.loads((ROOT/'audit/release-candidate.json').read_text())
        if current!=frozen: raise SystemExit('Candidate changed: review the defect fix, freeze again and repeat affected QA.')
        print('Candidate unchanged:',current['candidate_sha256'])
