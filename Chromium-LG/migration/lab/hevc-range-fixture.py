#!/usr/bin/env python3
"""Synthetic HEVC/AAC fMP4 HLS with .image and 206 (not LG hardware)."""
import http.server, http.client, json, pathlib, re, subprocess, tempfile, threading

def run(cmd):
    return subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout

def generate(root, name, args):
    run(['ffmpeg','-hide_banner','-loglevel','error','-y',*args,'-t','4','-f','hls','-hls_time','2','-hls_list_size','0','-hls_playlist_type','vod','-hls_segment_type','fmp4','-hls_flags','single_file','-hls_segment_filename',str(root/f'{name}.image'),str(root/f'{name}.m3u8')])
    assert '#EXT-X-MAP:' in (root/f'{name}.m3u8').read_text()

with tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp)
    generate(root,'v',['-f','lavfi','-i','testsrc2=size=320x136:rate=24000/1001','-an','-c:v','libx265','-preset','ultrafast','-pix_fmt','yuv420p','-tag:v','hvc1','-x265-params','pools=1:frame-threads=1:keyint=48:min-keyint=48:scenecut=0'])
    generate(root,'a',['-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-vn','-c:a','aac','-ac','2'])
    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self,*a):pass
        def do_GET(self):
            if self.path not in ('/v.image','/a.image'):self.send_error(404);return
            data=(root/self.path[1:]).read_bytes();m=re.fullmatch(r'bytes=(\d+)-(\d+)',self.headers.get('Range',''))
            if not m or not 0<=int(m[1])<=int(m[2])<len(data):self.send_error(416);return
            start,end=map(int,m.groups());self.send_response(206);self.send_header('Content-Type','application/octet-stream');self.send_header('Content-Range',f'bytes {start}-{end}/{len(data)}');self.send_header('Access-Control-Allow-Origin','*');self.send_header('Content-Length',str(end-start+1));self.end_headers();self.wfile.write(data[start:end+1])
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
        t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
        try:
            for name,codec in [('v','hevc'),('a','aac')]:
                playlist=(root/f'{name}.m3u8').read_text();assert '#EXT-X-VERSION:7' in playlist and '#EXT-X-ENDLIST' in playlist
                source=(root/f'{name}.image').read_bytes();ranges=re.findall(r'BYTERANGE[:=]"?(\d+)@(\d+)',playlist);assert len(ranges)>=3
                output=bytearray()
                for size,start in [(int(n),int(o)) for n,o in ranges]:
                    end=start+size-1
                    conn=http.client.HTTPConnection('127.0.0.1',server.server_port,timeout=5);conn.request('GET',f'/{name}.image',headers={'Range':f'bytes={start}-{end}'})
                    r=conn.getresponse();data=r.read();assert r.status==206 and r.getheader('Content-Type')=='application/octet-stream' and r.getheader('Content-Range')==f'bytes {start}-{end}/{len(source)}' and len(data)==size and data==source[start:end+1];conn.close();output.extend(data)
                assert output==source
                p=root/f'{name}-restored.mp4';p.write_bytes(output)
                stream=json.loads(run(['ffprobe','-v','error','-show_entries','stream=codec_name,codec_tag_string','-of','json',str(p)]))['streams'][0];assert stream['codec_name']==codec
                if codec=='hevc':assert stream['codec_tag_string']=='hvc1'
                run(['ffmpeg','-v','error','-xerror','-i',str(p),'-f','null','-'])
                print(f'PASS {codec}: {len(ranges)} exact HTTP 206 init/media ranges, restored fMP4 decodes in FFmpeg')
        finally:server.shutdown();t.join()
