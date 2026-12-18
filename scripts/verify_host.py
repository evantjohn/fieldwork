"""Verify the selected public or protected host without storing URLs or credentials."""
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from urllib.request import Request,build_opener,HTTPRedirectHandler
from urllib.parse import urlsplit,urljoin
from urllib.error import HTTPError
from concurrent.futures import ThreadPoolExecutor
import argparse,hashlib,json,time
from release_candidate import ROOT,snapshot
from serve import response_headers
from verify_preview_access import bare_origin
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

# The Python and SQL runtime folder on Fieldwork's own hosts: the live site and its previews.
RUNTIME_SOURCES=['https://fieldwork-learn.pages.dev/runtime/','https://*.fieldwork-learn.pages.dev/runtime/']

def csp_problems(policy):
    """Requirements every served page and file must meet; matching _headers alone is not enough."""
    if not policy:return ['no Content-Security-Policy header']
    directives={}
    for part in policy.split(';'):
        words=part.split()
        if words:directives.setdefault(words[0].lower(),words[1:])
    problems=[]
    def require(name,values):
        if directives.get(name)!=values:problems.append(f"{name} must be {' '.join(values)}")
    for name in ('default-src','object-src','base-uri','form-action','frame-ancestors'):require(name,["'none'"])
    # The sandbox frame inherits this policy, and Firefox doesn't count the site as 'self' inside
    # it, so the runtime folder on the site's own hosts is named. Nothing else is allowed.
    require('connect-src',["'self'",*RUNTIME_SOURCES]);require('worker-src',['blob:'])
    script=directives.get('script-src')
    if script is None:problems.append('script-src is missing')
    else:
        for value in script:
            if value not in ("'self'","'wasm-unsafe-eval'"):problems.append(f'script-src must not allow {value}')
    for name,values in directives.items():
        for value in values:
            if name=='connect-src' and value in RUNTIME_SOURCES:continue
            if value in ('*','http:','https:','data:') or value.startswith(('http://','https://')):problems.append(f'{name} must not allow {value}')
    return problems

def wait_for_deploy(get,entries,seconds,pause=10,expected_headers=lambda route:{}):
    """True once every entry is served with this candidate's bytes and with the headers
    _headers sets for it, the content security policy included. A release can change only a
    header, so matching bytes alone don't show the deploy has finished. While the host is only
    behind (old bytes or headers, or 404 for new files), retry until the time runs out."""
    deadline=time.monotonic()+seconds
    while True:
        behind=False
        for entry in entries:
            route='/'+entry['path'][len('dist/'):]
            try:code,headers,body=get(route)
            except Exception:return False
            if code==200 and hashlib.sha256(body).hexdigest()==entry['sha256'] and all(headers.get(name)==value for name,value in expected_headers(route).items()):continue
            if code not in (200,404):return False
            behind=True;break
        if not behind:return True
        if time.monotonic()>=deadline:return False
        print('Waiting for the host to finish deploying this candidate…',flush=True)
        time.sleep(pause)

def parse_options(argv=None,default_workflow='public_website'):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',required=True)
    parser.add_argument('--workflow',choices=('public_website','protected_preview'),default=default_workflow)
    parser.add_argument('--storage-state',type=Path)
    parser.add_argument('--output',type=Path)
    parser.add_argument('--wait',type=int,default=600,metavar='SECONDS',
        help='wait up to this long for the host to finish deploying this candidate (0 to check at once)')
    args=parser.parse_args(argv)
    if args.workflow=='public_website' and args.storage_state is not None:
        parser.error('Public-host verification must be anonymous; --storage-state is only for protected_preview.')
    try:args.url=bare_origin(args.url)
    except ValueError as error:parser.error(str(error))
    if args.output is None:args.output=ROOT/'audit'/('public-host-verification.json' if args.workflow=='public_website' else 'preview-verification.json')
    return args

def main(argv=None,default_workflow='public_website'):
    args=parse_options(argv,default_workflow)
    origin=args.url;host=urlsplit(origin)
    frozen=json.loads((ROOT/'audit/release-candidate.json').read_text())
    if snapshot()!=frozen:raise SystemExit('Frozen product changed; host verification blocked.')
    cookie=''
    if args.storage_state:
        private=args.storage_state.resolve()
        if ROOT==private or ROOT in private.parents:raise SystemExit('Keep auth state outside the public source tree.')
        state=json.loads(private.read_text())
        cookies=[c for c in state.get('cookies',[]) if c.get('name')=='CF_Authorization' and (host.hostname==c.get('domain','').lstrip('.') or host.hostname.endswith('.'+c.get('domain','').lstrip('.'))) ]
        cookie='; '.join(c['name']+'='+c['value'] for c in cookies)
    def get(path,authenticated=True,origin_null=False):
        headers={'User-Agent':'Fieldwork-release-QA'}
        if authenticated and cookie:headers['Cookie']=cookie
        if origin_null:headers['Origin']='null'
        target=origin+path
        for _ in range(5):
            try:response=build_opener(NoRedirect).open(Request(target,headers=headers),timeout=30)
            except HTTPError as error:response=error
            if response.code not in (301,302,303,307,308):break
            location=response.headers.get('Location')
            if not location:break
            redirected=urljoin(target,location)
            # Pages canonicalizes HTML paths. Follow only same-origin redirects;
            # never forward the Access cookie to a login provider or another host.
            if urlsplit(redirected).netloc!=host.netloc or urlsplit(redirected).scheme!='https':break
            response.close()
            target=redirected
        return response.code,response.headers,response.read()
    def verify(entry):
        route='/'+entry['path'][len('dist/'):]
        try:
            code,headers,body=get(route)
            ok=code==200 and hashlib.sha256(body).hexdigest()==entry['sha256']
            result={'path':route,'status':code,'integrity':ok}
            if route.endswith('.wasm'):result['wasm_mime']=headers.get_content_type()=='application/wasm'
            if route.endswith('.js'):result['js_mime']=headers.get_content_type() in ('application/javascript','text/javascript')
            if route.startswith('/runtime/'):
                result['runtime_cors']=headers.get('Access-Control-Allow-Origin')=='*'
            else:
                result['app_cors_closed']=headers.get('Access-Control-Allow-Origin') is None
                result['app_cache_not_immutable']='immutable' not in headers.get('Cache-Control','')
            if route.startswith('/runtime/sqlite-3.54.1/'):
                result['immutable_cache']='immutable' in headers.get('Cache-Control','')
            expected=response_headers(route,(ROOT/'dist/_headers').read_text())
            served=headers.get('Content-Security-Policy')
            result['csp']=served==expected.get('content-security-policy') and not csp_problems(served)
            result['served_csp']={'expected':expected.get('content-security-policy'),'actual':served,'problems':csp_problems(served)}
            result['nosniff']=headers.get('X-Content-Type-Options')=='nosniff'
            result['security_headers']=headers.get('Referrer-Policy')=='no-referrer' and headers.get('X-Frame-Options')=='DENY' and all(d in headers.get('Permissions-Policy','') for d in ['camera=()','microphone=()','geolocation=()','payment=()','usb=()'])
            return result
        except Exception:return {'path':route,'integrity':False,'unavailable':True,'failure':'Request unavailable; inspect private operator output without publishing tokens/URLs.'}
    entries=[e for e in frozen['files'] if e['path'].startswith('dist/') and e['path']!='dist/_headers']
    # A deploy rolls out over a few minutes: new files can return 404, changed ones their old
    # bytes and changed rules their old headers. Wait until the site's own files and their headers
    # match this candidate, then check everything once.
    # Any other answer (an access wall, an error) isn't a deploy in progress, so the check goes ahead.
    rules=(ROOT/'dist/_headers').read_text()
    if not wait_for_deploy(get,[e for e in entries if not e['path'].startswith('dist/runtime/')],args.wait,expected_headers=lambda route:response_headers(route,rules)):
        print('The host still serves a different build after',args.wait,'seconds; checking it as it is.')
    with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(verify,entries))
    # Model the worker's credential-free opaque-origin runtime request separately.
    try:
        code,headers,body=get('/runtime/pyodide.js',authenticated=False,origin_null=True)
        anonymous_runtime=code==200 and headers.get('Access-Control-Allow-Origin')=='*' and headers.get('Cross-Origin-Resource-Policy')=='cross-origin' and hashlib.sha256(body).hexdigest()==next(e['sha256'] for e in entries if e['path']=='dist/runtime/pyodide.js')
        runtime={'status':code,'works':anonymous_runtime}
    except Exception:runtime={'works':False,'unavailable':True}
    fields=('integrity','wasm_mime','js_mime','runtime_cors','app_cors_closed','app_cache_not_immutable','immutable_cache','nosniff','security_headers','csp')
    confirmed_failure=any(not all(v for k,v in row.items() if k in fields) for row in results if not row.get('unavailable')) or (not runtime['works'] and not runtime.get('unavailable'))
    unavailable=any(row.get('unavailable') for row in results) or runtime.get('unavailable',False)
    overall='failed' if confirmed_failure else 'not_tested' if unavailable else 'passed'
    report={'date':datetime.now(ZoneInfo('Europe/London')).date().isoformat(),'candidate_sha256':frozen['candidate_sha256'],'workflow':args.workflow,'credentials_sent':bool(cookie),'target':'Anonymous public website' if args.workflow=='public_website' else 'Protected preview; URL and auth state remain private','assets':results,'opaque_runtime_without_credentials':runtime,'overall':overall}
    args.output.write_text(json.dumps(report,indent=2)+'\n')
    print('Asset integrity:',sum(r['integrity'] for r in results),'/',len(results))
    print('Opaque runtime without app credentials:',runtime['works'])
    if report['overall']!='passed':raise SystemExit('Selected host workflow is not verified; inspect failures and unavailable checks separately.')

if __name__=='__main__':main()
