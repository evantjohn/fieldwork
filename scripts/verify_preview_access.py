"""Credential-free checks for the owner-approved, vendor-only preview exception."""
from datetime import datetime
from zoneinfo import ZoneInfo
import argparse,hashlib,json
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request,build_opener,HTTPRedirectHandler
from urllib.parse import urlsplit
from urllib.error import HTTPError
from release_candidate import ROOT,snapshot

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

def access_denied(status,headers,body):
    if status in (401,403):return True
    if status in (302,303,307,308):
        # The caller never follows an external login redirect or sends cookies.
        return '/cdn-cgi/access/' in headers.get('Location','')
    return status==200 and bool(headers.get('CF-Access-Domain')) and b'Cloudflare Access' in body

def classify_vendor(entry,status,body):
    return status==200 and hashlib.sha256(body).hexdigest()==entry['sha256']

def bare_origin(value):
    parsed=urlsplit(value)
    if parsed.scheme!='https' or not parsed.hostname or parsed.username or parsed.password or parsed.path not in ('','/') or parsed.query or parsed.fragment:
        raise ValueError('Use a bare HTTPS origin without paths, credentials, queries or fragments.')
    return value.rstrip('/')

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--url',required=True)
    parser.add_argument('--production-url');parser.add_argument('--output',default=str(ROOT/'audit/preview-vendor-access.json'))
    args=parser.parse_args();origin=bare_origin(args.url)
    frozen=json.loads((ROOT/'audit/release-candidate.json').read_text())
    if snapshot()!=frozen:raise SystemExit('Product changed; access verification blocked.')
    entries=[e for e in frozen['files'] if e['path'].startswith('dist/') and e['path']!='dist/_headers']
    vendors=[e for e in entries if e['path'].startswith('dist/runtime/')]
    if len(vendors)!=14:raise SystemExit('Vendor inventory changed; review the exception before applying it.')
    def request(url):
        try:r=build_opener(NoRedirect).open(Request(url,headers={'User-Agent':'Mozilla/5.0 Fieldwork-release-QA','Origin':'null'}),timeout=30)
        except HTTPError as error:r=error
        with r:return r.code,r.headers,r.read(16*1024*1024+1)
    def verify(entry):
        path='/'+entry['path'][len('dist/'):];vendor=entry in vendors
        try:
            code,headers,body=request(origin+path)
            passed=classify_vendor(entry,code,body) if vendor else access_denied(code,headers,body)
            return {'path':path,'status':code,'expectation':'public pinned vendor' if vendor else 'Access protected','passed':passed}
        except Exception:return {'path':path,'passed':False,'failure':'Request unavailable; not counted as passed.'}
    with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(verify,entries))
    negative_paths=['/runtime/not-a-vendor-file','/runtime/sqlite-3.54.1/not-a-vendor-file','/runtime/../app.js','/runtime/%2e%2e/app.js']
    negative_paths += ['/'+entry['path'][len('dist/'):]+ '/not-a-vendor-file' for entry in vendors]
    for path in negative_paths:
        try:
            code,headers,body=request(origin+path)
            # A broad bypass must never expose the application's SPA fallback.
            ok=code==404 or access_denied(code,headers,body)
            results.append({'path':path,'status':code,'expectation':'denied or missing; no application fallback','passed':ok})
        except Exception:results.append({'path':path,'passed':False,'failure':'Request unavailable; not counted as passed.'})
    if args.production_url:
        try:
            code,_,_=request(bare_origin(args.production_url)+'/')
            results.append({'target':'production','status':code,'expectation':'no application deployment','passed':code==404})
        except Exception:results.append({'target':'production','passed':False,'failure':'Production check unavailable.'})
    report={'date':datetime.now(ZoneInfo('Europe/London')).date().isoformat(),'candidate_sha256':frozen['candidate_sha256'],'target':'Private QA preview; URLs retained only in operator configuration','credentials_sent':False,'vendor_count':len(vendors),'results':results,'overall':'passed' if all(r['passed'] for r in results) else 'blocked-or-failed'}
    from pathlib import Path
    Path(args.output).write_text(json.dumps(report,indent=2)+'\n')
    print('Passed access expectations:',sum(r['passed'] for r in results),'/',len(results))
    if report['overall']!='passed':raise SystemExit('Vendor-only access not verified; hosted acceptance remains blocked.')

if __name__=='__main__':main()
