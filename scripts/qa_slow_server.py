"""Development-only, loopback-bound byte throttling for actual HTTP asset loads."""
from http.server import ThreadingHTTPServer
from functools import partial
import argparse,time
from serve import Handler,ROOT

class SlowHandler(Handler):
    rate=128*1024
    latency=.25
    def do_GET(self):
        time.sleep(self.latency)
        try:super().do_GET()
        except (BrokenPipeError,ConnectionResetError):pass
    def copyfile(self,source,outputfile):
        chunk_size=min(16384,self.rate)
        while True:
            chunk=source.read(chunk_size)
            if not chunk:return
            started=time.monotonic();outputfile.write(chunk);outputfile.flush()
            time.sleep(max(0,len(chunk)/self.rate-(time.monotonic()-started)))

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8001)
    parser.add_argument('--bytes-per-second',type=int,default=128*1024);parser.add_argument('--latency-ms',type=int,default=250)
    args=parser.parse_args()
    if args.bytes_per_second<1024:parser.error('Use at least 1024 bytes/second')
    SlowHandler.rate=args.bytes_per_second;SlowHandler.latency=args.latency_ms/1000
    ThreadingHTTPServer(('127.0.0.1',args.port),partial(SlowHandler,directory=str(ROOT))).serve_forever()
