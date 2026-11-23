"""Meaningful fail-closed release invariants; all fixtures are temporary/invented."""
import hashlib,json,subprocess,sys,tempfile,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from release_candidate import snapshot
from release_gate import failures,REQUIRED

class ReleaseGateTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
        (self.root/'dist').mkdir();(self.root/'audit').mkdir()
        for path in ['dist/index.html','build_content.py','LICENSE','THIRD_PARTY_NOTICES.md']:(self.root/path).write_text('QA fixture')
        self.frozen=snapshot(self.root);(self.root/'audit/release-candidate.json').write_text(json.dumps(self.frozen))
        self.proof=self.root/'audit/proof.txt';self.proof.write_text('Synthetic QA evidence')
        self.status={'candidate_sha256':self.frozen['candidate_sha256'],'gates':{name:{'status':'passed','candidate_sha256':self.frozen['candidate_sha256'],'evidence':{'path':'audit/proof.txt','sha256':hashlib.sha256(self.proof.read_bytes()).hexdigest()}} for name in REQUIRED}}
        self.write_status()
    def tearDown(self):self.temp.cleanup()
    def write_status(self):(self.root/'audit/release-qa.json').write_text(json.dumps(self.status))
    def test_complete_current_evidence_passes(self):self.assertEqual(failures(self.root),[])
    def test_pending_unavailable_or_omitted_required_gate_blocks(self):
        for value in ['pending','blocked','unavailable']:
            self.status['gates']['iphone']['status']=value;self.write_status();self.assertTrue(any('iphone' in e for e in failures(self.root)))
        del self.status['gates']['iphone'];self.write_status();self.assertTrue(any('iphone' in e for e in failures(self.root)))
    def test_product_change_or_missing_input_blocks(self):
        (self.root/'dist/index.html').write_text('Changed');self.assertTrue(any('bytes changed' in e for e in failures(self.root)))
        (self.root/'LICENSE').unlink();self.assertTrue(any('incomplete' in e for e in failures(self.root)))
    def test_stale_candidate_and_modified_evidence_block(self):
        self.status['gates']['keyboard']['candidate_sha256']='older';self.write_status();self.assertTrue(any('stale' in e for e in failures(self.root)))
        self.proof.write_text('Changed proof');self.assertTrue(any('evidence changed' in e for e in failures(self.root)))
    def test_evidence_cannot_escape_tree(self):
        self.status['gates']['keyboard']['evidence']['path']='../private.txt';self.write_status();self.assertTrue(any('invalid evidence path' in e for e in failures(self.root)))
    def test_actual_blocked_release_cannot_emit_archive_or_signature(self):
        target=self.root/'must-not-exist'
        result=subprocess.run([sys.executable,str(ROOT/'scripts/build_release_bundle.py'),'--output',str(target)],capture_output=True,text=True)
        self.assertNotEqual(result.returncode,0);self.assertIn('RELEASE BLOCKED',result.stderr);self.assertFalse(target.exists())

if __name__=='__main__':unittest.main()
