// A dry-run uses the same trusted one-shot ticket, reads only the playlist,
// returns bounded structural evidence and never touches the video.
const longBody="#EXTM3U\n#EXT-X-VERSION:4\n#EXT-X-PLAYLIST-TYPE:VOD\n"+Array.from({length:3000},(_,i)=>"#EXTINF:6.000,\n#EXT-X-BYTERANGE:3000000@"+(i*3000000)+"\nstream.ts\n").join("")+"#EXT-X-ENDLIST\n";
v=early();videos=[v];requests=[];responses=new Map([[src,response(src,longBody)]]);
s=stats();assert(s.corsTicket);
let dry=await attempt(s.corsTicket,popup,true);assert.equal(dry.checked,true);assert.equal(dry.manifestCount,1);assert.equal(dry.maxManifestBytes,Buffer.byteLength(longBody));assert.equal(dry.totalManifestBytes,dry.maxManifestBytes);assert.equal(dry.byteRanges,true);assert.equal(dry.maxDurationSeconds,18000);assert.equal(dry.maxSegmentCount,3000);
assert.equal(v.loads,0);assert(!v.hasAttribute("crossorigin"));assert.deepEqual(requests,[src]);assert(!JSON.stringify(dry).includes(src));assert.equal((await attempt(s.corsTicket,popup,true)).started,false);
responses=new Map([[src,response(src,longBody)]]);assert.equal((await attempt(stats().corsTicket,popup,true)).checked,true);assert.equal(v.loads,0);
responses=new Map([[src,response(src,longBody)]]);assert.equal((await attempt(stats().corsTicket)).started,true);assert.equal(v.loads,1);
v=early();videos=[v];responses=new Map([[src,response(src,longBody,{type:"opaque"})]]);assert.equal((await attempt(stats().corsTicket,popup,true)).reason,"cors");assert.equal(v.loads,0);
v=early();videos=[v];responses=new Map([[src,response(src,longBody)]]);s=stats();onFetch=()=>{v.src="https://media.example.test/other.m3u8";onFetch=null;};assert.equal((await attempt(s.corsTicket,popup,true)).reason,"changed");assert.equal(v.loads,0);
console.log("PASS read-only HLS diagnostic, numeric metadata, one-shot ticket and no automatic reload");
