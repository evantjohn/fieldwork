"""The release ledger and the records it points to stay in step."""
import hashlib, json, subprocess, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class LedgerEvidenceTests(unittest.TestCase):
    def test_tracked_evidence_matches_the_ledger(self):
        """Every ledger entry for the ledger's own candidate that cites a tracked record cites its current bytes."""
        ledger = json.loads((ROOT / 'audit/release-qa.json').read_text())
        tracked = set(subprocess.check_output(['git', 'ls-files', 'audit', 'docs'], cwd=ROOT, text=True).split())
        gates = list(ledger['shared_checks'].items()) + [(k, g) for w in ledger['workflows'].values() for k, g in w.get('gates', {}).items()]
        checked = 0
        for name, gate in gates:
            evidence = gate.get('evidence', {})
            if gate.get('candidate_sha256') != ledger['candidate_sha256'] or evidence.get('path') not in tracked:
                continue
            with self.subTest(gate=name):
                self.assertEqual(hashlib.sha256((ROOT / evidence['path']).read_bytes()).hexdigest(), evidence['sha256'])
            checked += 1
        self.assertGreater(checked, 0)

    def test_results_record_the_ledger_candidate(self):
        ledger = json.loads((ROOT / 'audit/release-qa.json').read_text())
        self.assertIn(ledger['candidate_sha256'], (ROOT / 'audit/VERIFICATION_RESULTS.md').read_text())


if __name__ == '__main__':
    unittest.main()
