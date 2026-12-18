"""Development-only, loopback-bound HTTPS proxy that throttles the bytes a real host sends back.

The release QA's throttled-download check normally runs against scripts/qa_slow_server.py.
Firefox can't load the runtime from a local server under the site's policy, so in Firefox the
check runs against the live site or a branch preview through this proxy instead: the page keeps
its real origin and policy, and only the download speed changes. It tunnels HTTPS (CONNECT) to
port 443 on the site's own hosts and refuses everything else.
"""
import argparse,socket,threading,time

def throttle(source,destination,rate,latency):
    """Copy until source closes, waiting `latency` seconds before the first bytes and then
    sending at most `rate` bytes a second (no limit when rate is 0)."""
    try:
        first=True
        while True:
            data=source.recv(16384)
            if not data:break
            if rate and first:time.sleep(latency);first=False
            started=time.monotonic();destination.sendall(data)
            if rate:time.sleep(max(0,len(data)/rate-(time.monotonic()-started)))
    except OSError:pass
    finally:
        for end in (source,destination):
            try:end.shutdown(socket.SHUT_RDWR)
            except OSError:pass

def allowed(target,host):
    """True for host:443 or a subdomain of host on 443."""
    name,_,port=target.rpartition(':')
    return port=='443' and (name==host or name.endswith('.'+host))

def handle(client,rate,latency,host,connect=socket.create_connection):
    head=b''
    while b'\r\n\r\n' not in head:
        chunk=client.recv(4096)
        if not chunk:client.close();return
        head+=chunk
    parts=head.split(b'\r\n',1)[0].split(b' ')
    target=parts[1].decode('latin-1') if len(parts)>1 else ''
    if parts[0]!=b'CONNECT' or not allowed(target,host):
        client.sendall(b'HTTP/1.1 403 Forbidden\r\n\r\n');client.close();return
    name,_,port=target.rpartition(':')
    try:upstream=connect((name,int(port)),timeout=30);upstream.settimeout(None)
    except OSError:client.sendall(b'HTTP/1.1 502 Bad Gateway\r\n\r\n');client.close();return
    client.sendall(b'HTTP/1.1 200 Connection established\r\n\r\n')
    threading.Thread(target=throttle,args=(client,upstream,0,0),daemon=True).start()
    throttle(upstream,client,rate,latency)

def serve(port,rate,latency,host):
    server=socket.create_server(('127.0.0.1',port))
    while True:
        client,_=server.accept()
        threading.Thread(target=handle,args=(client,rate,latency,host),daemon=True).start()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--port',type=int,default=8899)
    parser.add_argument('--bytes-per-second',type=int,default=128*1024);parser.add_argument('--latency-ms',type=int,default=250)
    parser.add_argument('--host',default='fieldwork-learn.pages.dev',help="the site's host; its subdomains are allowed too")
    args=parser.parse_args()
    if args.bytes_per_second<1024:parser.error('Use at least 1024 bytes/second')
    serve(args.port,args.bytes_per_second,args.latency_ms/1000,args.host)
