"""Fail closed for the selected release workflow; no deployment or signing here."""
from pathlib import Path
import argparse,hashlib,json
from release_candidate import ROOT,snapshot

SHARED_REQUIRED=('execution_security','python_sql_execution','progress_migration_restore',
                 'distribution_review','known_limitations')
WORKFLOW_REQUIRED={
    'public_website':('desktop_chrome','desktop_firefox','actual_safari','iphone','ipad','android','keyboard',
                      'voiceover_safari','talkback_chrome',
                      'network_recovery','public_host_privacy_integrity','clean_acceptance'),
    'protected_preview':('protected_access','preview_host_privacy_integrity','preview_acceptance'),
    'signed_archive':('owner_signing_identity',),
}
STATUS_LABELS={'passed':'PASS','failed':'FAIL','not_tested':'NOT TESTED','pending':'NOT TESTED',
               'partial':'PARTIAL','unavailable':'UNAVAILABLE','blocked':'BLOCKED'}

def failures(root=ROOT,workflow='public_website'):
    if workflow not in WORKFLOW_REQUIRED:raise ValueError('Unknown release workflow: '+str(workflow))
    errors=[]
    try:
        frozen=json.loads((root/'audit/release-candidate.json').read_text())
        status=json.loads((root/'audit/release-qa.json').read_text())
        if not isinstance(frozen,dict) or not isinstance(status,dict):raise ValueError('Expected objects')
    except (OSError,ValueError) as exc:return ['Release evidence is missing or unreadable: '+str(exc)]
    if status.get('schema')!=2:return ['Unsupported release ledger schema; explicitly migrate to workflow schema 2']
    try:
        if snapshot(root)!=frozen:errors.append('Frozen candidate bytes changed')
    except (OSError,ValueError) as exc:errors.append('Frozen candidate is incomplete: '+str(exc))
    candidate=frozen.get('candidate_sha256')
    if not candidate or status.get('candidate_sha256')!=candidate:errors.append('Release QA belongs to another candidate')
    shared=status.get('shared_checks',{})
    workflows=status.get('workflows',{})
    selected=workflows.get(workflow,{}) if isinstance(workflows,dict) else {}
    gates=selected.get('gates',{}) if isinstance(selected,dict) else {}
    for group,names in [('shared',SHARED_REQUIRED),(workflow,WORKFLOW_REQUIRED[workflow])]:
        records=shared if group=='shared' else gates
        for name in names:
            gate=records.get(name,{}) if isinstance(records,dict) else {}
            if not isinstance(gate,dict):gate={}
            label=group+'/'+name
            if gate.get('status')!='passed':
                errors.append(label+': '+STATUS_LABELS.get(gate.get('status'),'NOT TESTED')+' — '+gate.get('reason','No passing evidence'));continue
            if group!='shared' and gate.get('workflow')!=workflow:errors.append(label+': evidence is not bound to this workflow')
            if gate.get('candidate_sha256')!=candidate:errors.append(label+': stale candidate evidence')
            if name=='owner_signing_identity' and not gate.get('public_key_fingerprint'):
                errors.append(label+': owner-approved public-key fingerprint is missing')
            evidence=gate.get('evidence',{})
            if not isinstance(evidence,dict):evidence={}
            value=evidence.get('path','')
            path=Path(value) if isinstance(value,str) else Path()
            if path.is_absolute() or '..' in path.parts or not path.parts:
                errors.append(label+': invalid evidence path');continue
            target=root/path
            if not target.is_file() or target.is_symlink() or root.resolve() not in target.resolve().parents:
                errors.append(label+': missing or unsafe evidence');continue
            if hashlib.sha256(target.read_bytes()).hexdigest()!=evidence.get('sha256'):
                errors.append(label+': evidence changed');continue
            # A protected-host report cannot establish anonymous public availability.
            if name in ('public_host_privacy_integrity','preview_host_privacy_integrity'):
                try:report=json.loads(target.read_text())
                except (OSError,ValueError):report={}
                if not isinstance(report,dict):report={}
                if report.get('workflow')!=workflow or report.get('candidate_sha256')!=candidate or report.get('overall')!='passed':
                    errors.append(label+': host report is not a passing report for this workflow/candidate')
                if workflow=='public_website' and report.get('credentials_sent') is not False:
                    errors.append(label+': public-host verification must be credential-free')
    return errors

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--workflow',choices=tuple(WORKFLOW_REQUIRED),default='public_website')
    args=parser.parse_args();errors=failures(workflow=args.workflow)
    if errors:
        print(args.workflow+': BLOCKED — this workflow is not approved.')
        for error in errors:print('- '+error)
        raise SystemExit(1)
    print(args.workflow+': PASS — reviewed evidence matches this candidate. No upload or signing was performed.')

if __name__=='__main__':main()
