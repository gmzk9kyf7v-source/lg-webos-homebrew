// A direct HLS video may be active with no MediaError during the black-screen fault.
// This diagnostic has independent one-shot authority and cannot call load or play.
const filmMaster='#EXTM3U\n#EXT-X-VERSION:7\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="Español",URI="a.m3u8"\n#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="s",NAME="Español",URI="s.m3u8"\n#EXT-X-STREAM-INF:BANDWIDTH=2000000,CODECS="hvc1.1.6.L93.90,mp4a.40.2",RESOLUTION=1280x544,FRAME-RATE=23.976,AUDIO="a",SUBTITLES="s"\nv.m3u8\n';
let film='#EXTM3U\n#EXT-X-VERSION:7\n#EXT-X-TARGETDURATION:20\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXT-X-MAP:URI="file.image?private=secret",BYTERANGE="773@1039"\n';
for(let i=0;i<789;i++)film+='#EXTINF:'+(i===788?'26.019':'20.000')+',\n#EXT-X-BYTERANGE:323935@'+(1812+i*323935)+'\nfile.image?private=secret\n';
// 788 x 20 + 26.019 = 15786.019 s; target duration must cover the last segment.
film=film.replace('TARGETDURATION:20','TARGETDURATION:27')+'#EXT-X-ENDLIST\n';
const pad=132019-Buffer.byteLength(film);assert(pad>2);film=film.replace('#EXT-X-ENDLIST','#'+'x'.repeat(pad-2)+'\n#EXT-X-ENDLIST');assert.equal(Buffer.byteLength(film),132019);
const mediaURL=x=>new URL(x,src).href;
const movieResponses=()=>new Map([[src,response(src,filmMaster)],[mediaURL('v.m3u8'),response(mediaURL('v.m3u8'),film)],[mediaURL('a.m3u8'),response(mediaURL('a.m3u8'),vod)],[mediaURL('s.m3u8'),response(mediaURL('s.m3u8'),vod)]]);
v=video({paused:false,error:null,duration:15786.019,currentTime:1,canPlayType:()=>"probably"});videos=[v];requests=[];responses=movieResponses();s=stats();
assert.equal(s.corsTicket,null);assert.match(s.diagnosticTicket,/^[0-9a-f]{32}$/);assert.equal(s.sourceKind,"hls");assert.equal(s.hevcFile,true);assert.equal(requests.length,0);
assert.equal((await attempt(s.diagnosticTicket,popup,false)).started,false);assert.equal(v.loads,0);assert.equal(requests.length,0);
s=stats();let activeDiag=await attempt(s.diagnosticTicket,popup,true);assert.equal(activeDiag.checked,true);assert.equal(activeDiag.maxManifestBytes,132019);assert.equal(activeDiag.maxDurationSeconds,15786);assert.equal(activeDiag.details.hevc,true);assert.equal(activeDiag.details.aac,true);assert.equal(activeDiag.details.maps,1);assert.equal(activeDiag.details.imageSegments,789);assert.equal(activeDiag.details.audioRenditions,1);assert.equal(activeDiag.details.subtitleRenditions,1);assert.equal(activeDiag.details.hlsVersion,7);assert.equal(v.loads,0);assert(!v.hasAttribute("crossorigin"));assert(!JSON.stringify(activeDiag).includes("secret"));assert.equal(requests.length,4);assert(requests.every(x=>x.endsWith('.m3u8')));
assert.equal((await attempt(s.diagnosticTicket,popup,true)).started,false);
responses=movieResponses();s=stats();onFetch=()=>{v.src=v.currentSrc=mediaURL('other.m3u8');onFetch=null;};assert.equal((await attempt(s.diagnosticTicket,popup,true)).reason,"changed");assert.equal(v.loads,0);assert.notEqual(s.videoId,stats().videoId);
for(const over of [{duration:Infinity},{mediaKeys:{}},{currentSrc:"blob:secret",src:"blob:secret"},{getBoundingClientRect:()=>({width:10,height:10})}]){v=video({paused:false,error:null,...over});videos=[v];assert.equal(stats().diagnosticTicket,null);}
console.log("PASS active HLS diagnostics: realistic 132019-byte HEVC master/MAP/.image, three tracks, no mutation or segment request, single-use and source-change rejection");
v=video();videos=[v];
