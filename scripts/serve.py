"""Local static preview with the same response headers as Cloudflare Pages."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse

ROOT = Path(__file__).resolve().parents[1] / 'dist'

def response_headers(path, rules):
    """Apply ordered Pages additions/removals, including later runtime opt-in."""
    headers={};route=None
    for line in rules.splitlines():
        if line.startswith('/'):
            route=line.strip()
        elif line.startswith('  ') and route:
            matches=path.startswith(route[:-1]) if route.endswith('*') else path==route
            if not matches:continue
            rule=line.strip()
            if rule.startswith('! '):headers.pop(rule[2:].strip().lower(),None)
            else:
                name,value=rule.split(':',1);name=name.lower();value=value.strip()
                headers[name]=headers[name]+', '+value if name in headers else value
    return headers

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        path=self.path.split('?',1)[0]
        for name,value in response_headers(path,(ROOT/'_headers').read_text()).items():
            self.send_header(name,value)
        super().end_headers()

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8000)
    args = parser.parse_args()
    ThreadingHTTPServer(('127.0.0.1', args.port), partial(Handler, directory=str(ROOT))).serve_forever()
