"""Local header semantics must preserve the hosted CORS boundary."""
import sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from serve import response_headers
from verify_host import csp_problems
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
    def test_shipped_csp_applies_everywhere_and_blocks_eval(self):
        rules=(ROOT/'dist/_headers').read_text()
        for path in ['/','/index.html','/404.html','/licenses.html','/runner.js','/sandbox-bridge.js','/runtime/pyodide.js','/runtime/sqlite-3.54.1/sqlite3.wasm']:
            policy=response_headers(path,rules).get('content-security-policy')
            self.assertEqual(csp_problems(policy),[],path)
            script=next(part.split()[1:] for part in policy.split(';') if part.split()[:1]==['script-src'])
            self.assertEqual(script,["'self'","'wasm-unsafe-eval'"],path)
    def test_csp_check_rejects_missing_or_weakened_policies(self):
        good=response_headers('/',(ROOT/'dist/_headers').read_text())['content-security-policy']
        self.assertTrue(csp_problems(None));self.assertTrue(csp_problems(''))
        for weaker in [good.replace("'wasm-unsafe-eval'","'wasm-unsafe-eval' 'unsafe-eval'"),
                       good.replace("script-src 'self'","script-src 'self' 'unsafe-inline'"),
                       good.replace("connect-src 'self'","connect-src 'self' https:"),
                       good.replace("default-src 'none'","default-src *"),
                       good.replace("; frame-ancestors 'none'",''),
                       good.replace("worker-src blob:","worker-src blob: data:")]:
            self.assertNotEqual(weaker,good);self.assertTrue(csp_problems(weaker),weaker)
    def test_connect_src_names_only_the_runtime_folder_on_the_sites_own_hosts(self):
        good=response_headers('/',(ROOT/'dist/_headers').read_text())['content-security-policy']
        connect=next(part.split()[1:] for part in good.split(';') if part.split()[:1]==['connect-src'])
        self.assertEqual(connect,["'self'",'https://fieldwork-learn.pages.dev/runtime/','https://*.fieldwork-learn.pages.dev/runtime/'])
        for weaker in [good.replace('pages.dev/runtime/;','pages.dev/runtime/ https://example.com/runtime/;'),
                       good.replace('https://fieldwork-learn.pages.dev/runtime/','https://fieldwork-learn.pages.dev/'),
                       good.replace('https://*.fieldwork-learn.pages.dev/runtime/','https://*.pages.dev/runtime/'),
                       good.replace('https://*.fieldwork-learn.pages.dev/runtime/','http://*.fieldwork-learn.pages.dev/runtime/'),
                       good.replace("img-src 'self'","img-src 'self' https://fieldwork-learn.pages.dev/runtime/"),
                       good.replace("script-src 'self'","script-src 'self' https://fieldwork-learn.pages.dev/runtime/")]:
            self.assertNotEqual(weaker,good);self.assertTrue(csp_problems(weaker),weaker)
if __name__=='__main__':unittest.main()
