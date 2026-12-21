  // A long finalized playlist cannot trigger load/play automatically; the
  // manual action remains bounded and does not issue play().
  const longVod="#EXTM3U\n#EXT-X-VERSION:4\n#EXT-X-TARGETDURATION:6\n#EXT-X-PLAYLIST-TYPE:VOD\n"+Array.from({length:3000},(_,i)=>"#EXTINF:6.000,\n#EXT-X-BYTERANGE:3000000@"+(i*3000000)+"\nmovie.ts\n").join("")+"#EXT-X-ENDLIST\n";
  assert(Buffer.byteLength(longVod)>131072&&Buffer.byteLength(longVod)<262144);
  let long=await environment(),film=long.video();long.setVideos([film]);long.setBody(longVod);long.err(film);long.click();await wait(100);
  assert.deepEqual(long.requests,[src]);assert.equal(film.loads,0);assert.equal(film.plays,0);assert(!film.hasAttribute("crossorigin"));
  assert.equal(long.stats().autoVod.reason,"manual-long");
  long.click();await wait();assert.deepEqual(long.requests,[src]);assert.equal(film.loads,0);
  assert.equal((await long.manual(long.stats().corsTicket)).started,true);assert.equal(film.loads,1);assert.equal(film.plays,0);
  film.changeSource(live);assert(!film.hasAttribute("crossorigin"));film.error=null;film.duration=Infinity;film.paused=false;
  long.click();long.emit("play",{target:film});await wait();assert.deepEqual(long.requests,[src,src]);assert.equal(film.loads,1);assert.equal(film.plays,0);
  // Long ambiguous/unfinalized playlists cannot change the media element either.
  long=await environment();film=long.video();long.setVideos([film]);long.setBody(longVod.replace("#EXT-X-ENDLIST","").replace("#EXT-X-PLAYLIST-TYPE:VOD",""));
  long.err(film);long.click();await wait(100);assert.deepEqual(long.requests,[src]);assert.equal(film.loads,0);assert.equal(film.plays,0);assert.equal(long.stats().autoVod.reason,"manual-long");
  assert.equal((await long.manual(long.stats().corsTicket)).reason,"not-vod");assert.equal(film.loads,0);
  console.log("PASS long VOD: no automatic media mutation, manual only, return to healthy live");
