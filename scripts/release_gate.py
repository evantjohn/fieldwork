"""Fail closed: unavailable, pending and stale checks cannot authorize a bundle."""
from pathlib import Path
import hashlib,json
from release_candidate import ROOT,snapshot
REQUIRED=('actual_safari','iphone','ipad','android','keyboard','screen_reader',
          'network_recovery','private_preview','preview_headers_privacy_integrity',
          'clean_acceptance','known_limitations','owner_signing_identity')

def failures(root=ROOT):
    errors=[]
    try:
        frozen=json.loads((root/'audit/release-candidate.json').read_text())
        status=json.loads((root/'audit/release-qa.json').read_text())
    except (OSError,ValueError) as exc: return ['Release evidence is missing or unreadable: '+str(exc)]
    try:
        if snapshot(root)!=frozen: errors.append('Frozen candidate bytes changed')
    except (OSError,ValueError) as exc:errors.append('Frozen candidate is incomplete: '+str(exc))
    candidate=frozen['candidate_sha256']
    if status.get('candidate_sha256')!=candidate:errors.append('Release QA belongs to another candidate')
    for name in REQUIRED:
        gate=status.get('gates',{}).get(name,{})
        if gate.get('status')!='passed':
            errors.append(name+': '+gate.get('status','missing')+' — '+gate.get('reason','No passing evidence'))
            continue
        if gate.get('candidate_sha256')!=candidate:errors.append(name+': stale candidate evidence')
        evidence=gate.get('evidence',{})
        path=Path(evidence.get('path',''))
        if path.is_absolute() or '..' in path.parts or not path.parts:
            errors.append(name+': invalid evidence path');continue
        target=root/path
        if not target.is_file() or target.is_symlink():errors.append(name+': missing evidence');continue
        if hashlib.sha256(target.read_bytes()).hexdigest()!=evidence.get('sha256'):errors.append(name+': evidence changed')
    return errors

if __name__=='__main__':
    errors=failures()
    if errors:
        print('RELEASE BLOCKED — no final archive or signature is authorized.')
        for error in errors:print('- '+error)
        raise SystemExit(1)
    print('Required release gates passed for this candidate. Signing still requires the owner-approved key.')
