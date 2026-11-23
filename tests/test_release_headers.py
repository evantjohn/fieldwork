"""Local header semantics must preserve the hosted CORS boundary."""
import sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from serve import response_headers
class HeaderBoundaryTests(unittest.TestCase):
    def test_shipped_app_is_closed_and_runtime_opts_in(self):
        rules=(ROOT/'dist/_headers').read_text()
        self.assertNotIn('access-control-allow-origin',response_headers('/app.js',rules))
        self.assertNotIn('access-control-allow-origin',response_headers('/content.js',rules))
        self.assertEqual(response_headers('/runtime/pyodide.js',rules)['access-control-allow-origin'],'*')
        self.assertEqual(response_headers('/runtime/sqlite-3.54.1/sqlite3.wasm',rules)['access-control-allow-origin'],'*')
    def test_detach_removes_prior_values_and_later_rule_can_restore(self):
        rules='/*\n  Access-Control-Allow-Origin: *\n/app/*\n  ! Access-Control-Allow-Origin\n/app/public/*\n  Access-Control-Allow-Origin: https://qa.invalid\n'
        self.assertNotIn('access-control-allow-origin',response_headers('/app/private.js',rules))
        self.assertEqual(response_headers('/app/public/test.js',rules)['access-control-allow-origin'],'https://qa.invalid')
    def test_detach_is_case_insensitive_and_keeps_other_headers(self):
        rules='/*\n  X-Test: first\n  x-test: second\n  X-Keep: yes\n/private\n  ! X-TEST\n'
        self.assertEqual(response_headers('/other',rules)['x-test'],'first, second')
        self.assertEqual(response_headers('/private',rules),{'x-keep':'yes'})
if __name__=='__main__':unittest.main()
