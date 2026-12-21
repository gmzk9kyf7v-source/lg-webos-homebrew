  // Long VOD retry must also restore the attribute before a live channel.
  const longVod="#EXTM3U\n#EXT-X-VERSION:4\n#EXT-X-TARGETDURATION:6\n#EXT-X-PLAYLIST-TYPE:VOD\n"+Array.from({length:3000},(_,i)=>"#EXTINF:6.000,\n#EXT-X-BYTERANGE:3000000@"+(i*3000000)+"\nmovie.ts\n").join("")+"#EXT-X-ENDLIST\n";
  assert(Buffer.byteLength(longVod)>131072&&Buffer.byteLength(longVod)<262144);
  let long=await environment(),film=long.video();long.setVideos([film]);long.setBody(longVod);long.err(film);long.click();await wait(100);
  assert.deepEqual(long.requests,[src]);assert.equal(film.loads,1);assert.equal(film.plays,1);
  film.changeSource(live);assert(!film.hasAttribute("crossorigin"));film.error=null;film.duration=Infinity;film.paused=false;
  long.click();long.emit("play",{target:film});await wait();assert.deepEqual(long.requests,[src]);assert.equal(film.loads,1);
  long=await environment();film=long.video();long.setVideos([film]);long.setBody(longVod.replace("#EXT-X-ENDLIST","").replace("#EXT-X-PLAYLIST-TYPE:VOD",""));
  long.err(film);long.click();await wait(100);assert.deepEqual(long.requests,[src]);assert.equal(film.loads,0);assert.equal(film.plays,0);assert.equal(long.stats().autoVod.reason,"not-vod");
