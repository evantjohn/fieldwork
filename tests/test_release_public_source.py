"""Prevent owner records, credentials and learner backups entering publication."""
import sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from public_source import is_public_path,audit_paths

class PublicSourceTests(unittest.TestCase):
    def test_owner_and_raw_reports_are_not_publication_inputs(self):
        for path in ['docs/PORTFOLIO_WALKTHROUGH.md','docs/CODEX_HANDOFF.md',
                     'docs/PRIVATE_PREVIEW_QA.md','audit/preview-verification.json',
                     'audit/PUBLIC_CONTENT_REVIEW.md',
                     'audit/browser-matrix.json','owner-notes/notes.md','.env',
                     'docs/new-unreviewed-notes.md','dist/preview-auth.json']:
            self.assertFalse(is_public_path(path),path)
    def test_maintainable_source_and_required_notices_remain_public(self):
        for path in ['README.md','docs/EXECUTION_ISOLATION.md','dist/runner.js',
                     'dist/brand-mark.svg','dist/icons/arrow-right.svg',
                     'dist/runtime/python_stdlib.zip','dist/licenses/hiwire.txt',
                     'audit/upstream/CPython-incorporated-notices.rst',
                     'tests/fixtures/QA-sql-v2.json','scripts/build_release_bundle.py']:
            self.assertTrue(is_public_path(path),path)
    def test_path_escape_and_private_directories_are_rejected(self):
        for path in ['/README.md','../README.md','docs/../README.md',
                     'dist/.aws/config','dist/.env.local','scripts\\private.py']:
            self.assertFalse(is_public_path(path),path)
    def test_credential_shape_is_reported_without_printing_value(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);token='ghp_'+'A'*36
            (root/'README.md').write_text(token)
            errors=audit_paths(root,['README.md'])
            self.assertTrue(any('credential-shaped' in e for e in errors))
            self.assertTrue(all(token not in e for e in errors))
    def test_learner_backup_is_rejected_outside_labelled_fixtures(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'dist').mkdir()
            (root/'dist/backup.json').write_text('{"format":"fieldwork-progress","state":{}}')
            self.assertTrue(any('learner-state' in e for e in audit_paths(root,['dist/backup.json'])))

if __name__=='__main__':unittest.main()
