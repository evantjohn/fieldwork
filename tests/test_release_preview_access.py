"""Public vendor bytes must never be confused with an Access or SPA HTML page."""
import hashlib,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from verify_preview_access import classify_vendor,access_denied,bare_origin
class PreviewAccessTests(unittest.TestCase):
    def test_vendor_requires_success_and_exact_bytes(self):
        entry={'sha256':hashlib.sha256(b'synthetic vendor').hexdigest()}
        self.assertTrue(classify_vendor(entry,200,b'synthetic vendor'))
        self.assertFalse(classify_vendor(entry,403,b'synthetic vendor'))
        self.assertFalse(classify_vendor(entry,200,b'<html>Cloudflare Access</html>'))
    def test_protected_resource_requires_actual_access_denial(self):
        self.assertTrue(access_denied(302,{'Location':'https://login.example/cdn-cgi/access/login'},b''))
        self.assertTrue(access_denied(200,{'CF-Access-Domain':'qa.example'},b'Cloudflare Access'))
        self.assertFalse(access_denied(200,{},b'<html>application fallback</html>'))
        self.assertFalse(access_denied(308,{'Location':'/privacy'},b''))
        self.assertFalse(access_denied(404,{},b''))
    def test_origin_rejects_credentials_and_hidden_url_components(self):
        self.assertEqual(bare_origin('https://qa.example/'),'https://qa.example')
        for origin in ['http://qa.example','https://user:pass@qa.example','https://qa.example/runtime','https://qa.example/?token=private','https://qa.example/#fragment']:
            with self.assertRaises(ValueError):bare_origin(origin)
if __name__=='__main__':unittest.main()
