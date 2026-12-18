"""Independent fail-closed workflows; every fixture is temporary and invented."""
import hashlib,json,socket,subprocess,sys,tempfile,threading,time,unittest,contextlib,io
from unittest.mock import patch
from email.message import Message
from urllib.parse import urlsplit
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from release_candidate import snapshot
from release_gate import failures,SHARED_REQUIRED,WORKFLOW_REQUIRED
from verify_host import parse_options,main as verify_host
from serve import response_headers
import qa_slow_proxy

class ReleaseGateTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
        (self.root/'dist').mkdir();(self.root/'audit').mkdir()
        for path in ['dist/index.html','build_content.py','LICENSE','LICENSE-CONTENT','THIRD_PARTY_NOTICES.md']:(self.root/path).write_text('QA fixture')
        self.frozen=snapshot(self.root);self.candidate=self.frozen['candidate_sha256']
        (self.root/'audit/release-candidate.json').write_text(json.dumps(self.frozen))
        def record(name,workflow=None):
            proof={'candidate_sha256':self.candidate,'workflow':workflow,'overall':'passed','credentials_sent':workflow=='protected_preview'}
            path=self.root/'audit'/(str(workflow)+'-'+name+'.json');path.write_text(json.dumps(proof))
            row={'status':'passed','candidate_sha256':self.candidate,'evidence':{'path':str(path.relative_to(self.root)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}}
            if workflow:row['workflow']=workflow
            if name=='owner_signing_identity':row['public_key_fingerprint']='SHA256:synthetic-owner-fixture'
            return row
        self.status={'schema':2,'candidate_sha256':self.candidate,'shared_checks':{n:record(n) for n in SHARED_REQUIRED},'workflows':{w:{'gates':{n:record(n,w) for n in names}} for w,names in WORKFLOW_REQUIRED.items()}}
        self.write_status()
    def tearDown(self):self.temp.cleanup()
    def test_content_licence_is_a_frozen_release_input(self):
        self.assertIn('LICENSE-CONTENT',[f['path'] for f in self.frozen['files']])
        (self.root/'LICENSE-CONTENT').write_text('changed')
        self.assertNotEqual(snapshot(self.root)['candidate_sha256'],self.candidate,'editing the content licence changes the candidate')
        (self.root/'LICENSE-CONTENT').unlink()
        with self.assertRaisesRegex(ValueError,'Missing release input: LICENSE-CONTENT'):snapshot(self.root)
    def write_status(self):(self.root/'audit/release-qa.json').write_text(json.dumps(self.status))
    def gates(self,workflow='public_website'):return self.status['workflows'][workflow]['gates']
    def test_complete_current_evidence_passes_each_workflow(self):
        for workflow in WORKFLOW_REQUIRED:self.assertEqual(failures(self.root,workflow),[],workflow)
    def test_public_launch_does_not_require_preview_or_signed_archive(self):
        self.status['workflows']['protected_preview']['gates']={}
        self.status['workflows']['signed_archive']['gates']={};self.write_status()
        self.assertEqual(failures(self.root),[])
        self.assertTrue(failures(self.root,'protected_preview'));self.assertTrue(failures(self.root,'signed_archive'))
    def test_optional_archive_is_independent_but_still_requires_approved_identity(self):
        self.status['workflows']['public_website']['gates']={};self.status['workflows']['protected_preview']['gates']={};self.write_status()
        self.assertEqual(failures(self.root,'signed_archive'),[])
        self.gates('signed_archive')['owner_signing_identity']['status']='not_tested';self.write_status()
        self.assertTrue(any('owner_signing_identity' in e for e in failures(self.root,'signed_archive')))
    def test_archive_identity_requires_its_approved_public_key_fingerprint(self):
        del self.gates('signed_archive')['owner_signing_identity']['public_key_fingerprint'];self.write_status()
        self.assertTrue(any('fingerprint is missing' in e for e in failures(self.root,'signed_archive')))
    def test_preview_is_independent_of_public_hardware_and_signing(self):
        self.status['workflows']['public_website']['gates']={};self.status['workflows']['signed_archive']['gates']={};self.write_status()
        self.assertEqual(failures(self.root,'protected_preview'),[])
    def test_feedback_and_matrix_metadata_cannot_bypass_gates(self):
        self.status['recommended_feedback']={'status':'failed'};self.status['support_matrix']={'required':[]};self.write_status();self.assertEqual(failures(self.root),[])
        del self.gates()['iphone'];self.write_status();self.assertTrue(any('iphone' in e for e in failures(self.root)))
    def test_approved_browser_and_spoken_reader_combinations_remain_required(self):
        for name in ['desktop_chrome','desktop_firefox','actual_safari','iphone','ipad','android','voiceover_safari','talkback_chrome']:
            self.gates()[name]['status']='not_tested';self.write_status()
            self.assertTrue(any(name in error for error in failures(self.root)))
            self.gates()[name]['status']='passed'
    def test_pending_partial_failed_unavailable_or_omitted_blocks(self):
        for value in ['not_tested','pending','partial','failed','blocked','unavailable']:
            self.gates()['iphone']['status']=value;self.write_status();self.assertTrue(any('iphone' in e for e in failures(self.root)))
        del self.gates()['iphone'];self.write_status();self.assertTrue(any('iphone' in e for e in failures(self.root)))
    def test_shared_security_execution_and_progress_apply_to_every_workflow(self):
        for name in SHARED_REQUIRED:
            self.status['shared_checks'][name]['status']='failed';self.write_status()
            for workflow in WORKFLOW_REQUIRED:self.assertTrue(any(name in e for e in failures(self.root,workflow)))
            self.status['shared_checks'][name]['status']='passed'
    def test_protected_report_or_credentials_cannot_satisfy_public_host(self):
        self.gates()['public_host_privacy_integrity']=self.gates('protected_preview')['preview_host_privacy_integrity'];self.write_status()
        self.assertTrue(any('workflow' in e or 'credential' in e for e in failures(self.root)))
    def test_copying_workflow_label_does_not_turn_preview_host_proof_public(self):
        row=dict(self.gates('protected_preview')['preview_host_privacy_integrity']);row['workflow']='public_website'
        self.gates()['public_host_privacy_integrity']=row;self.write_status();self.assertTrue(any('host report' in e for e in failures(self.root)))
    def test_public_report_with_credentials_is_rejected(self):
        row=self.gates()['public_host_privacy_integrity'];p=self.root/row['evidence']['path'];report=json.loads(p.read_text());report['credentials_sent']=True;p.write_text(json.dumps(report));row['evidence']['sha256']=hashlib.sha256(p.read_bytes()).hexdigest();self.write_status()
        self.assertTrue(any('credential-free' in e for e in failures(self.root)))
    def test_product_change_or_missing_input_blocks(self):
        (self.root/'dist/index.html').write_text('Changed');self.assertTrue(any('bytes changed' in e for e in failures(self.root)))
        (self.root/'LICENSE').unlink();self.assertTrue(any('incomplete' in e for e in failures(self.root)))
    def test_stale_candidate_and_modified_evidence_block(self):
        row=self.gates()['keyboard'];row['candidate_sha256']='older';self.write_status();self.assertTrue(any('stale' in e for e in failures(self.root)))
        (self.root/row['evidence']['path']).write_text('Changed proof');self.assertTrue(any('evidence changed' in e for e in failures(self.root)))
    def test_evidence_cannot_escape_tree(self):
        self.gates()['keyboard']['evidence']['path']='../private.txt';self.write_status();self.assertTrue(any('invalid evidence path' in e for e in failures(self.root)))
    def test_legacy_flat_or_malformed_ledgers_do_not_silently_pass(self):
        self.status={'schema':1,'gates':{}};self.write_status();self.assertTrue(any('schema' in e for e in failures(self.root)))
        self.status={'schema':2,'workflows':[],'shared_checks':[]};self.write_status();self.assertTrue(failures(self.root))
    def test_unknown_workflow_is_rejected(self):
        with self.assertRaises(ValueError):failures(self.root,'unknown')
    def test_actual_blocked_archive_cannot_emit_archive_or_signature(self):
        target=self.root/'must-not-exist'
        result=subprocess.run([sys.executable,str(ROOT/'scripts/build_release_bundle.py'),'--output',str(target)],capture_output=True,text=True)
        self.assertNotEqual(result.returncode,0);self.assertIn('RELEASE BLOCKED',result.stderr);self.assertFalse(target.exists())

class HostModeTests(unittest.TestCase):
    def test_public_is_default_and_has_no_auth_state(self):
        args=parse_options(['--url','https://site.invalid']);self.assertEqual(args.workflow,'public_website');self.assertIsNone(args.storage_state)
    def test_public_rejects_auth_state_before_any_network_or_file_access(self):
        with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):parse_options(['--url','https://site.invalid','--storage-state','does-not-exist.json'])
    def test_preview_accepts_explicit_operator_state(self):
        args=parse_options(['--workflow','protected_preview','--url','https://qa.invalid','--storage-state','operator-state.json']);self.assertEqual(args.workflow,'protected_preview')
    def test_preview_compatibility_default_is_not_public(self):
        self.assertEqual(parse_options(['--url','https://qa.invalid'],default_workflow='protected_preview').workflow,'protected_preview')

    def test_mock_anonymous_host_can_pass_without_preview_authentication(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'report.json';cookies=[]
            class Response:
                code=200
                def __init__(self,request):
                    path=urlsplit(request.full_url).path;self.body=(ROOT/'dist'/path.lstrip('/')).read_bytes();self.headers=Message()
                    for key,value in response_headers(path,(ROOT/'dist/_headers').read_text()).items():self.headers[key]=value
                    self.headers['Content-Type']='application/wasm' if path.endswith('.wasm') else 'text/javascript' if path.endswith('.js') else 'application/octet-stream'
                    cookies.append(request.get_header('Cookie'))
                def read(self):return self.body
                def close(self):pass
            class Opener:
                def open(self,request,timeout):return Response(request)
            with patch('verify_host.build_opener',return_value=Opener()),contextlib.redirect_stdout(io.StringIO()):
                verify_host(['--url','https://site.invalid','--output',str(output)])
            report=json.loads(output.read_text());self.assertEqual(report['overall'],'passed');self.assertEqual(report['workflow'],'public_website');self.assertFalse(report['credentials_sent']);self.assertTrue(all(c is None for c in cookies))
    def test_mock_host_without_the_shipped_csp_fails(self):
        for change in ('missing','unsafe-eval'):
            with self.subTest(change=change),tempfile.TemporaryDirectory() as directory:
                output=Path(directory)/'report.json'
                class Response:
                    code=200
                    def __init__(self,request):
                        path=urlsplit(request.full_url).path;self.body=(ROOT/'dist'/path.lstrip('/')).read_bytes();self.headers=Message()
                        for key,value in response_headers(path,(ROOT/'dist/_headers').read_text()).items():
                            if key=='content-security-policy':
                                if change=='missing':continue
                                value=value.replace("'wasm-unsafe-eval'","'wasm-unsafe-eval' 'unsafe-eval'")
                            self.headers[key]=value
                        self.headers['Content-Type']='application/wasm' if path.endswith('.wasm') else 'text/javascript' if path.endswith('.js') else 'application/octet-stream'
                    def read(self):return self.body
                    def close(self):pass
                class Opener:
                    def open(self,request,timeout):return Response(request)
                with patch('verify_host.build_opener',return_value=Opener()),contextlib.redirect_stdout(io.StringIO()),self.assertRaises(SystemExit):
                    verify_host(['--url','https://site.invalid','--output',str(output),'--wait','0'])
                report=json.loads(output.read_text());self.assertEqual(report['overall'],'failed')
                self.assertTrue(all(not row['csp'] for row in report['assets']))
    def _header_lagging_host(self,stale_requests):
        """A mock host whose files already match, but which serves an old policy for its first requests."""
        state={'n':0}
        rules=(ROOT/'dist/_headers').read_text()
        class Response:
            def __init__(self,request):
                path=urlsplit(request.full_url).path;state['n']+=1
                self.code=200;self.body=(ROOT/'dist'/path.lstrip('/')).read_bytes();self.headers=Message()
                for key,value in response_headers(path,rules).items():
                    if key=='content-security-policy' and state['n']<=stale_requests:value=value.replace("connect-src 'self' https://fieldwork-learn.pages.dev/runtime/ https://*.fieldwork-learn.pages.dev/runtime/","connect-src 'self'")
                    self.headers[key]=value
                self.headers['Content-Type']='application/wasm' if path.endswith('.wasm') else 'text/javascript' if path.endswith('.js') else 'application/octet-stream'
            def read(self):return self.body
            def close(self):pass
        class Opener:
            def open(self,request,timeout):return Response(request)
        return Opener()
    def test_host_check_waits_when_only_a_header_differs(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'report.json';printed=io.StringIO()
            with patch('verify_host.build_opener',return_value=self._header_lagging_host(30)),patch('verify_host.time.sleep'),contextlib.redirect_stdout(printed):
                verify_host(['--url','https://site.invalid','--output',str(output),'--wait','600'])
            self.assertIn('Waiting for the host to finish deploying',printed.getvalue())
            self.assertEqual(json.loads(output.read_text())['overall'],'passed')
    def test_host_check_reports_a_header_that_never_updates(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'report.json';printed=io.StringIO()
            with patch('verify_host.build_opener',return_value=self._header_lagging_host(10**9)),patch('verify_host.time.sleep'),patch('verify_host.time.monotonic',side_effect=[0,0,5,10,15,20]+[999]*50),contextlib.redirect_stdout(printed),self.assertRaises(SystemExit):
                verify_host(['--url','https://site.invalid','--output',str(output),'--wait','60'])
            self.assertIn('still serves a different build',printed.getvalue())
            self.assertEqual(json.loads(output.read_text())['overall'],'failed')
    def _deploying_host(self,stale_requests):
        """A mock host that serves the old app.js (and 404 for a new file) for its first requests."""
        state={'n':0}
        class Response:
            def __init__(self,request):
                path=urlsplit(request.full_url).path;state['n']+=1
                behind=state['n']<=stale_requests
                self.code=404 if behind and path=='/sandbox-bridge.js' else 200
                self.body=b'old build' if behind and path=='/app.js' else (ROOT/'dist'/path.lstrip('/')).read_bytes()
                self.headers=Message()
                for key,value in response_headers(path,(ROOT/'dist/_headers').read_text()).items():self.headers[key]=value
                self.headers['Content-Type']='application/wasm' if path.endswith('.wasm') else 'text/javascript' if path.endswith('.js') else 'application/octet-stream'
            def read(self):return self.body
            def close(self):pass
        class Opener:
            def open(self,request,timeout):return Response(request)
        return Opener()
    def test_host_check_waits_for_a_deploy_to_finish(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'report.json';printed=io.StringIO()
            with patch('verify_host.build_opener',return_value=self._deploying_host(30)),patch('verify_host.time.sleep'),contextlib.redirect_stdout(printed):
                verify_host(['--url','https://site.invalid','--output',str(output),'--wait','600'])
            self.assertIn('Waiting for the host to finish deploying',printed.getvalue())
            self.assertEqual(json.loads(output.read_text())['overall'],'passed')
    def test_host_check_reports_a_deploy_that_never_finishes(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'report.json';printed=io.StringIO()
            with patch('verify_host.build_opener',return_value=self._deploying_host(10**9)),patch('verify_host.time.sleep'),patch('verify_host.time.monotonic',side_effect=[0,0,5,10,15,20]+[999]*50),contextlib.redirect_stdout(printed),self.assertRaises(SystemExit):
                verify_host(['--url','https://site.invalid','--output',str(output),'--wait','60'])
            self.assertIn('still serves a different build',printed.getvalue())
            self.assertEqual(json.loads(output.read_text())['overall'],'failed')
    def test_mock_access_wall_fails_anonymous_public_acceptance(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'report.json'
            class Response:
                code=403;headers=Message()
                def read(self):return b'<html>Cloudflare Access</html>'
                def close(self):pass
            class Opener:
                def open(self,request,timeout):return Response()
            with patch('verify_host.build_opener',return_value=Opener()),contextlib.redirect_stdout(io.StringIO()),self.assertRaises(SystemExit):
                verify_host(['--url','https://site.invalid','--output',str(output)])
            self.assertEqual(json.loads(output.read_text())['overall'],'failed')
    def test_unavailable_mock_host_is_not_counted_as_pass_or_confirmed_product_failure(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'report.json'
            with patch('verify_host.build_opener',side_effect=OSError('Synthetic unavailable network')),contextlib.redirect_stdout(io.StringIO()),self.assertRaises(SystemExit):
                verify_host(['--url','https://site.invalid','--output',str(output)])
            self.assertEqual(json.loads(output.read_text())['overall'],'not_tested')

class SlowProxyTests(unittest.TestCase):
    """The throttling proxy used for Firefox's throttled-download check, on socket pairs only."""
    def ask(self,request,**options):
        client,proxy=socket.socketpair();opened=[]
        def connect(address,timeout):opened.append(address);upstream,far=socket.socketpair();far.close();self.addCleanup(upstream.close);return upstream
        worker=threading.Thread(target=qa_slow_proxy.handle,args=(proxy,0,0,'fieldwork-learn.pages.dev'),kwargs={'connect':connect},daemon=True);worker.start()
        client.sendall(request);reply=client.recv(4096);worker.join(5);client.close();proxy.close()
        return reply,opened
    def test_tunnels_only_to_the_sites_own_hosts_on_https(self):
        for target in (b'fieldwork-learn.pages.dev:443',b'release-tools.fieldwork-learn.pages.dev:443'):
            with self.subTest(target=target):
                reply,opened=self.ask(b'CONNECT '+target+b' HTTP/1.1\r\n\r\n')
                self.assertTrue(reply.startswith(b'HTTP/1.1 200'));self.assertEqual(opened,[(target.decode().rsplit(':',1)[0],443)])
    def test_refuses_other_hosts_ports_and_methods(self):
        for request in (b'CONNECT example.com:443 HTTP/1.1\r\n\r\n',b'CONNECT evilfieldwork-learn.pages.dev:443 HTTP/1.1\r\n\r\n',
                        b'CONNECT fieldwork-learn.pages.dev.example.com:443 HTTP/1.1\r\n\r\n',b'CONNECT fieldwork-learn.pages.dev:80 HTTP/1.1\r\n\r\n',
                        b'GET http://fieldwork-learn.pages.dev/ HTTP/1.1\r\n\r\n'):
            with self.subTest(request=request):
                reply,opened=self.ask(request)
                self.assertTrue(reply.startswith(b'HTTP/1.1 403'));self.assertEqual(opened,[])
    def test_throttles_the_bytes_sent_back(self):
        source,feed=socket.socketpair();destination,out=socket.socketpair()
        payload=b'x'*(32*1024)
        threading.Thread(target=lambda:(feed.sendall(payload),feed.close()),daemon=True).start()
        received=[];reader=threading.Thread(target=lambda:received.extend(iter(lambda:out.recv(65536),b'')),daemon=True);reader.start()
        started=time.monotonic();qa_slow_proxy.throttle(source,destination,64*1024,0.1);reader.join(5)
        elapsed=time.monotonic()-started
        for end in (source,destination,out,feed):end.close()
        self.assertEqual(b''.join(received),payload);self.assertGreaterEqual(elapsed,0.55)
    def test_listens_on_loopback_only(self):
        listened=[]
        class Stop(Exception):pass
        def fake_server(address):listened.append(address);raise Stop
        with patch('qa_slow_proxy.socket.create_server',side_effect=fake_server),self.assertRaises(Stop):qa_slow_proxy.serve(8899,1024,0,'fieldwork-learn.pages.dev')
        self.assertEqual(listened,[('127.0.0.1',8899)])

if __name__=='__main__':unittest.main()
