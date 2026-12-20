#!/usr/bin/env python3
"""Standalone Mac/PC lab, not included in the IPK. Synthetic, unencrypted HLS only."""
import argparse
import functools
import http.server
import pathlib
import re
import subprocess
import tempfile
import threading
import urllib.request
import urllib.error

PAGE = """<!doctype html><meta charset="utf-8"><title>Prueba HLS propia</title>
<style>body{background:#16191d;color:white;font:22px sans-serif;margin:2em}button{font-size:20px;margin:6px;padding:12px}video{display:block;width:90%;max-width:640px}</style>
<h1>Prueba de origen y rangos HLS</h1>
<p>Vídeo sintético de 20 segundos, sin credenciales ni DRM.</p>
<button data-mode="same">Mismo origen</button>
<button data-mode="cors">Otro origen autorizado (sin atributo CORS)</button>
<button data-mode="cors-explicit">Otro origen autorizado (CORS anónimo explícito)</button>
<button data-mode="opaque">Otro origen sin autorización</button>
<button data-mode="opaque-explicit">Otro origen sin autorización (CORS explícito)</button>
<video controls playsinline></video><p id="status">Seleccione una prueba.</p>
<script>
const v=document.querySelector('video'),s=document.querySelector('#status');
const origin=location.protocol+'//'+location.hostname+':__MEDIA_PORT__';
document.querySelectorAll('button').forEach(b=>b.onclick=()=>{
  v.pause();v.removeAttribute('src');v.removeAttribute('crossorigin');v.load();
  let m=b.dataset.mode;
  if(m.endsWith('-explicit'))v.crossOrigin='anonymous';
  let route=m.replace('-explicit','');
  v.src=(route==='same'?'':origin)+'/khronlive-hls-lab/'+route+'/stream.m3u8';
  s.textContent='Prueba: '+m;v.play().catch(e=>{s.textContent='Play: '+e.name});
});
for(const event of ['playing','waiting','ended','error'])v.addEventListener(event,()=>{
  s.textContent=event+' | '+v.currentTime.toFixed(1)+' s | HTML5 '+(v.error?.code||'—')+
    (v.error?.message?.includes('Range requests are not allowed for cross-origin content')?' | rango/origen HLS':'');
});
</script>"""
def make_sample(root):
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','lavfi','-i','testsrc2=size=480x270:rate=25','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','20','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-g','50','-sc_threshold','0','-c:a','aac','-b:a','64k','-f','hls','-hls_time','2','-hls_list_size','0','-hls_playlist_type','vod','-hls_flags','single_file','-hls_segment_filename',str(root/'stream.ts'),str(root/'stream.m3u8')],check=True)
    playlist=(root/'stream.m3u8').read_text()
    assert '#EXT-X-BYTERANGE:' in playlist and 'stream.ts' in playlist and '#EXT-X-ENDLIST' in playlist
    assert (root/'stream.ts').stat().st_size>0

def range_bounds(value,n):
    if not value:return 0,n-1,200
    m=re.fullmatch(r'bytes=(\d+)-(\d*)',value)
    if not m:return None
    start=int(m[1]);end=min(int(m[2]),n-1) if m[2] else n-1
    return (start,end,206) if 0<=start<=end else None

class Handler(http.server.BaseHTTPRequestHandler):
    def __init__(self,*args,root,ui_origin,media_port,is_media,**kw):
        self.root=root;self.ui_origin=ui_origin;self.media_port=media_port;self.is_media=is_media
        super().__init__(*args,**kw)
    def do_GET(self):
        if self.path=='/' and not self.is_media:
            data=PAGE.replace('__MEDIA_PORT__',str(self.media_port)).encode()
            self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        m=re.fullmatch(r'/khronlive-hls-lab/(same|cors|opaque)/(stream\.m3u8|stream\.ts)',self.path)
        if not m or (m[1]=='same')==self.is_media:self.send_error(404);return
        data=(self.root/m[2]).read_bytes()
        n=len(data);bounds=range_bounds(self.headers.get('Range'),n)
        if bounds is None:
            self.send_response(416);self.send_header('Content-Range',f'bytes */{n}');self.end_headers();return
        start,end,status=bounds
        self.send_response(status)
        if m[1]=='cors':
            self.send_header('Access-Control-Allow-Origin',self.ui_origin)
            self.send_header('Access-Control-Expose-Headers','Content-Range, Accept-Ranges')
        self.send_header('Content-Type','application/vnd.apple.mpegurl' if m[2].endswith('m3u8') else 'video/mp2t')
        self.send_header('Accept-Ranges','bytes')
        if status==206:self.send_header('Content-Range',f'bytes {start}-{end}/{n}')
        self.send_header('Content-Length',str(end-start+1))
        self.end_headers();self.wfile.write(data[start:end+1])

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host',default='127.0.0.1',help='Dirección IPv4 del Mac en la red local para probar desde la TV')
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--self-test',action='store_true')
    a=parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        root=pathlib.Path(tmp);make_sample(root)
        assert range_bounds('bytes=0-31',100)==(0,31,206)
        assert range_bounds('bytes=90-',100)==(90,99,206)
        assert range_bounds('bytes=100-101',100) is None
        assert range_bounds(None,100)==(0,99,200)
        if a.self_test:
            # Exercise the actual handler on loopback; Python does not emulate
            # browser CORS enforcement, only verifies the HTTP contract.
            ui_origin='http://127.0.0.1:8765'
            with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,root=root,ui_origin=ui_origin,media_port=0,is_media=True)) as server:
                thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
                try:
                    url=f'http://127.0.0.1:{server.server_port}/khronlive-hls-lab'
                    for mode in ('cors','opaque'):
                        for file in ('stream.m3u8','stream.ts'):
                            req=urllib.request.Request(f'{url}/{mode}/{file}',headers={'Origin':ui_origin,'Range':'bytes=0-31'})
                            with urllib.request.urlopen(req,timeout=3) as response:
                                assert response.status==206
                                assert response.read()==(root/file).read_bytes()[:32]
                                assert response.headers['Content-Range'].startswith('bytes 0-31/')
                                assert response.headers.get('Access-Control-Allow-Origin')==(ui_origin if mode=='cors' else None)
                    try:urllib.request.urlopen(urllib.request.Request(f'{url}/cors/stream.ts',headers={'Range':'bytes=999999999-'}),timeout=3)
                    except urllib.error.HTTPError as error:assert error.code==416
                    else:raise AssertionError('Expected range rejection')
                finally:server.shutdown();thread.join()
            print('PASS: synthetic HLS, byte ranges, HTTP 206/416 and exact CORS headers');return
        origin=f'http://{a.host}:{a.port}'
        with http.server.ThreadingHTTPServer((a.host,a.port),functools.partial(Handler,root=root,ui_origin=origin,media_port=a.port+1,is_media=False)) as ui, http.server.ThreadingHTTPServer((a.host,a.port+1),functools.partial(Handler,root=root,ui_origin=origin,media_port=a.port+1,is_media=True)) as media:
            threading.Thread(target=media.serve_forever,daemon=True).start()
            print('Abrir en la TV:',origin,flush=True)
            try:ui.serve_forever()
            except KeyboardInterrupt:pass
            finally:media.shutdown()
if __name__=='__main__':main()
