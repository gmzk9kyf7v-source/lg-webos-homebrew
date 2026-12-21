"use strict";
// Desktop-only actual Chromium integration; never installs on a TV or uses
// the webOS native backend. All media and navigation are synthetic/localhost.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),http=require("node:http"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const {createHls,runHls}=require("./desktop-hls.js");
const root=fs.mkdtempSync(path.join(os.tmpdir(),"epic-desktop-")),ext=path.join(root,"extension");
const evidence=process.argv[3];fs.mkdirSync(evidence,{recursive:true});
fs.cpSync(path.join(process.argv[2],"overlay/ext/tvtools"),ext,{recursive:true});
fs.writeFileSync(path.join(ext,"hw.json"),JSON.stringify({hardware:true,h264:false,lowmem:false,freeMB:300,labMaintenance:"classic",labDecoderWatch:false,labProfile:"medium",labReason:"auto"}));
fs.writeFileSync(path.join(ext,"mem.json"),JSON.stringify({sampledAt:Date.now(),availMB:300,totalMB:1800}));
fs.writeFileSync(path.join(ext,"keepscreen.json"),'{"keepScreenOn":false}');
const manifest=JSON.parse(fs.readFileSync(path.join(ext,"manifest.json")));
const id=crypto.createHash("sha256").update(Buffer.from(manifest.key,"base64")).digest("hex").slice(0,32).replace(/[0-9a-f]/g,x=>String.fromCharCode(97+parseInt(x,16)));
const results={target:"Desktop Chromium, not webOS ARM",extensionVersion:manifest.version,checks:[]};
function pass(name,detail){results.checks.push({name,detail});console.log("PASS desktop:",name,detail||"");}
async function run(){
 let context,server,hls;
 try{
  // Generated locally: ffmpeg color blue, 320x180, 15 fps, 4 seconds, VP8.
  const clip=Buffer.from(fs.readFileSync(path.join(__dirname,"desktop-clip.webm.b64"),"utf8"),"base64");
  assert.equal(crypto.createHash("sha256").update(clip).digest("hex"),"927a3c2138f35e44eb23f25cbbe2ebecc4162255b95962b81ac65d5b8ceff2db");
  server=http.createServer((req,res)=>{
   if(req.url==="/clip.webm"){res.writeHead(200,{"Content-Type":"video/webm","Content-Length":clip.length});return res.end(clip);}
   res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end('<!doctype html><title>Local playback fixture</title><video id="v" src="/clip.webm" loop controls></video><button id="play" onclick="document.querySelector(\'video\').play()">Play</button>');
  });
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  const local="http://127.0.0.1:"+server.address().port;
  hls=await createHls(local);
  context=await chromium.launchPersistentContext(path.join(root,"profile"),{channel:"chromium",headless:true,args:["--disable-extensions-except="+ext,"--load-extension="+ext],acceptDownloads:true});
  context.setDefaultTimeout(15000);
  await context.route(/^https?:\/\//,route=>[local,hls.origin].some(origin=>route.request().url().startsWith(origin+"/"))?route.continue():route.abort());
  const worker=context.serviceWorkers().find(w=>w.url().startsWith("chrome-extension://"+id+"/"))||await context.waitForEvent("serviceworker",{predicate:w=>w.url().startsWith("chrome-extension://"+id+"/"),timeout:15000});
  results.browser=await worker.evaluate(()=>navigator.userAgent);
  await worker.evaluate(()=>chrome.runtime.onMessage.addListener((msg,sender,reply)=>{if(msg&&msg.type==="lab-desktop-metadata")reply({id:sender.id,tab:!!sender.tab,frameId:sender.frameId,origin:sender.origin,url:sender.url});}));
  const options=await context.newPage(),base="chrome-extension://"+id+"/";
  await options.goto(base+"options.html");
  await options.waitForFunction(()=>document.querySelector("#status").textContent.includes("por hardware"));
  const metadata=await options.evaluate(()=>chrome.runtime.sendMessage({type:"lab-desktop-metadata"}));
  assert.equal(metadata.id,id);assert.equal(metadata.tab,true);assert.equal(metadata.frameId,0);assert.equal(metadata.url,base+"options.html");
  await options.locator('button[data-group="profile"][data-value="performance"]').click();
  await options.waitForFunction(async()=> (await chrome.storage.local.get("settings")).settings?.profile==="performance");
  pass("real options tab saves settings",metadata);
  await options.locator("#labHealthCheck").click();
  await options.waitForFunction(()=>document.querySelector("#labHealthStatus").textContent.includes("Mantenimiento: clásico"));
  assert.match(await options.locator("#labHealthStatus").textContent(),/medio \(selección automática\)/);
  pass("real worker health UI and independent native memory profile");
  await worker.evaluate(()=>chrome.storage.local.set({hardware:false,hwH264:true}));
  await options.waitForFunction(()=>document.querySelector("#status").textContent.includes("por software"));
  assert.equal(await options.evaluate(async()=> (await chrome.storage.local.get("settings")).settings.profile),"performance");
  pass("capability downgrade visible without losing settings");
  const home=await context.newPage();await home.goto(base+"lab-home.html");
  assert.equal((await home.evaluate(()=>chrome.runtime.sendMessage({type:"kl-settings-change",change:{kind:"set",key:"profile",value:"quality"}}))).ok,false);
  await home.locator("summary").click();await home.locator("#label").fill("Prueba local");await home.locator("#address").fill("https://example.test/");
  await home.locator("#addForm button").click();
  await home.getByRole("link",{name:"Prueba local"}).waitFor();
  await home.reload();await home.getByRole("link",{name:"Prueba local"}).waitFor();
  pass("home persistent shortcuts and cross-page write denial");
  await options.bringToFront();await options.locator("#labExperimentChoice").selectOption("hdr");
  assert.equal(await options.locator("#labExperimentText").inputValue(),"hdr=on\n");
  const dl=options.waitForEvent("download");await options.locator("#labExperimentDownload").click();const download=await dl;
  assert.equal(download.suggestedFilename(),"media.opts");assert.equal(fs.readFileSync(await download.path(),"utf8"),"hdr=on\n");
  pass("experiment export remains a local file");
  await options.locator("#labExperimentChoice").selectOption("resetAuto");
  const reset=await options.locator("#labExperimentText").inputValue();
  assert.match(reset,/^memprofile=auto\nmemreset=[a-f0-9]{32}\n$/);
  const localDownload=options.waitForEvent("download");
  await options.locator("#labExperimentDownload").click();
  const file=await localDownload;
  assert.equal(file.suggestedFilename(),"media.opts");
  assert.equal(fs.readFileSync(await file.path(),"utf8"),reset);
  await options.locator("#labExperimentChoice").selectOption("auto");
  await options.locator("#labExperimentChoice").selectOption("resetAuto");
  assert.notEqual(await options.locator("#labExperimentText").inputValue(),reset);
  pass("explicit Auto reset matches preview and regenerates only on selection");
  const page=await context.newPage();await page.goto(local+"/");await page.locator("#play").click();
  await page.waitForFunction(()=>{const v=document.querySelector("video");return !v.paused&&!v.error&&v.currentTime>0.5&&v.readyState>=2});
  const playback=await page.locator("video").evaluate(v=>({currentTime:v.currentTime,readyState:v.readyState,width:v.videoWidth}));
  pass("local HTML5 VP8/WebM actually advances",playback);
  await runHls(page,hls,pass);
  // Check opt-in and withdrawal across actual restarts on a disposable
  // profile. Do not edit Preferences or grant access to browsing data.
  assert(await home.locator("#chromiumTools").isHidden());
  // Measure this build's actual native document before enabling LAB.
  // The tabs API reports a virtual URL, which can differ from the committed
  // chrome://new-tab-page/ document visible to Playwright.
  async function nativeDocument(page){
    await page.waitForFunction(()=>location.protocol!=="about:"&&document.readyState!=="loading");
    const address=await page.evaluate(()=>location.href);
    console.log("Native new tab document",address);
    assert.match(address,/^chrome:\/\/(newtab|new-tab-page|new-tab-page-third-party)\/$/);
    assert.equal(await page.locator("#chromiumTools").count(),0);
    return address;
  }
  const initial=context.waitForEvent("page");
  await home.evaluate(async()=>{await chrome.tabs.create({});});
  const nativeURL=await nativeDocument(await initial);
  pass("native baseline before opt-in",nativeURL);
  await context.close(); context=null;
  for(const optIn of [true,false]){
    const src=optIn?"overlay/bin/lab-newtab.json":"overlay/ext/tvtools/manifest.json";
    fs.copyFileSync(path.join(process.argv[2],src),path.join(ext,"manifest.json"));
    context=await chromium.launchPersistentContext(path.join(root,"profile"),{channel:"chromium",headless:true,
      args:["--disable-extensions-except="+ext,"--load-extension="+ext]});
    context.setDefaultTimeout(15000);
    await context.route(/^https?:\/\//,route=>route.abort());
    const tab=await context.newPage();
    await tab.goto(base+"home.html");
    await tab.getByRole("link",{name:"Prueba local"}).waitFor();
    assert.equal(await tab.locator("#chromiumTools").isVisible(),optIn);
    const active=await tab.evaluate(async()=>({
      manifest:chrome.runtime.getManifest(),permissions:(await chrome.permissions.getAll()).permissions,
      profile:(await chrome.storage.local.get("settings")).settings.profile
    }));
    assert.equal(active.profile,"performance");
    assert.deepEqual(active.manifest.permissions,manifest.permissions);
    assert(!active.permissions.some(x=>["search","topSites","favicon"].includes(x)));
    if(optIn){
      assert.deepEqual(active.manifest.optional_permissions.slice().sort(),["favicon","search","topSites"]);
    }else assert(!active.manifest.optional_permissions);
    assert(!active.manifest.chrome_url_overrides);
    // Create a genuine untargeted tab, not a navigation in an existing one.
    const created=context.waitForEvent("page");
    const opened=await tab.evaluate(async()=>{
      const t=await chrome.tabs.create({});
      return {id:t.id,url:t.url,pendingUrl:t.pendingUrl,active:t.active,opener:t.openerTabId};
    });
    console.log("New tab",opened);
    const ntp=await created;
    if(optIn){
      await ntp.getByRole("link",{name:"Prueba local"}).waitFor();
      assert.equal(ntp.url(),base+"home.html");
      assert(await ntp.locator("#chromiumTools").isVisible());
    }else{
      assert.equal(await nativeDocument(ntp),nativeURL);
      assert.equal(await ntp.locator("#chromiumTools").count(),0);
      assert(!ntp.url().startsWith(base));
    }
    const explicit=context.waitForEvent("page");
    await tab.evaluate(()=>chrome.tabs.create({url:chrome.runtime.getURL("options.html")}));
    const target=await explicit;
    await target.locator("#labHealthCheck").waitFor();
    assert.equal(target.url(),base+"options.html");
    if(!optIn){
      // Also reproduce the original failure on navigation to chrome://newtab/.
      await tab.goto("chrome://newtab/",{waitUntil:"domcontentloaded"});
      assert.equal(await nativeDocument(tab),nativeURL);
    }
    pass(optIn?"new tab, no optional grants":"native new tab restored", {shortcuts:true,profile:active.profile,explicitTarget:true});
    await context.close();context=null;
  }
  results.success=true;
 }finally{
  fs.writeFileSync(path.join(evidence,"desktop-smoke.json"),JSON.stringify(results,null,2)+"\n");
  if(context)await context.close();
  if(hls)await new Promise(r=>hls.server.close(r));
  if(server)await new Promise(r=>server.close(r));
  fs.rmSync(root,{recursive:true,force:true});
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
