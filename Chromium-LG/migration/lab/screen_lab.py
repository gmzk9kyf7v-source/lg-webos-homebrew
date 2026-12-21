"""Exact worker-only hardening: reads are bounded, writes stay serialized."""
def screen_delta(s):
    def edit(old,new):
        nonlocal s
        assert s.count(old)==1,(old[:90],s.count(old))
        s=s.replace(old,new,1)
    edit('return chrome.windows.getAll({}).then(function (ws) {',
         '''return klReadOnly(()=>chrome.windows.getAll({}),KL_SCREEN_READ_MS).then(function (ws) {
    if(!Array.isArray(ws)||!ws.length||!ws.every(w=>w&&typeof w.focused==="boolean"))throw Error("Focus unavailable");''')
    edit('var unfocusedSince=0,syncChain=null,pendingScreen=null,recheck=0;',
         'var unfocusedSince=0,syncChain=null,pendingScreen=null,recheck=0,KL_SCREEN_READ_MS=1500;')
    edit('  }).catch(function () { return true; });\n}\nfunction syncScreenSaver',
         '''  }).catch(function () {
    // Unknown focus must not authorize suppression of another app's saver.
    clearTimeout(recheck);unfocusedSince=0;klFault("screenReadsFailed");return false;
  });
}
function syncScreenSaver''')
    edit('''  return fetch(chrome.runtime.getURL("keepscreen.json"), { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (j) { return j.keepScreenOn === true; }, function () { return null; })''',
         '''  var controller=typeof AbortController==="function"?new AbortController():null;
  return klReadOnly(()=>fetch(chrome.runtime.getURL("keepscreen.json"),{
    cache:"no-store",...(controller?{signal:controller.signal}:{})
  }).then(r=>{if(r.ok===false)throw Error("screen sample unavailable");return r.json();}).then(j=>{
    if(!j||typeof j.keepScreenOn!=="boolean")throw Error("invalid screen sample");
    return j.keepScreenOn;
  }),KL_SCREEN_READ_MS).catch(()=>{if(controller)controller.abort();klFault("screenReadsFailed");return null;})''')
    # If a late response from a previous check might have enabled suppression
    # and a read fails, request auto again; native calls are never overlapped.
    edit('var unfocusedSince=0,syncChain=null,pendingScreen=null,recheck=0,KL_SCREEN_READ_MS=1500;',
         'var unfocusedSince=0,syncChain=null,pendingScreen=null,recheck=0,KL_SCREEN_READ_MS=1500,klScreenMayBeOn=false;')
    edit('if (have === want || (have === null && !want)) return;','''if(have!==null)klScreenMayBeOn=have;
      if (have === want || (have === null && !want && !klScreenMayBeOn)) return;''')
    edit('''      return chrome.runtime.sendNativeMessage(TV_HOST, { keepScreenOn: want }).then(function (r) {''',
         '''      if(want)klScreenMayBeOn=true;
      return chrome.runtime.sendNativeMessage(TV_HOST, { keepScreenOn: want }).then(function (r) {''')
    edit('''        hostFailedAt = 0;
      });
    })
    .catch(function (e) { hostFailedAt = Date.now(); console.warn("TV Tools: screen saver setting", e); });''',
         '''        klScreenMayBeOn=want;hostFailedAt = 0;
      });
    })
    .catch(function (e) { hostFailedAt = Date.now(); console.warn("TV Tools: screen saver setting", e); });''')
    # A user change to auto must not be prevented by a failed prior ON
    # operation's backoff. Keep the existing cooldown for duplicate attempts.
    edit('''if (hostFailedAt && Date.now() - hostFailedAt < 300000) return;''',
         '''if (hostFailedAt && Date.now() - hostFailedAt < 300000 && (want||!klScreenMayBeOn||klScreenLastAttempt===false)) return;
      klScreenLastAttempt=want;''')
    edit('KL_SCREEN_READ_MS=1500,klScreenMayBeOn=false;','KL_SCREEN_READ_MS=1500,klScreenMayBeOn=false,klScreenLastAttempt=null;')
    edit('else await browserInFront().then(syncKeepScreen);',
         'else await browserInFront().then(inFront=>syncKeepScreen(inFront,!inFront));')
    edit('function syncKeepScreen(want) {','function syncKeepScreen(want,forceRestore=false) {')
    edit('have === null && !want && !klScreenMayBeOn','have === null && !want && !klScreenMayBeOn && !forceRestore')
    return s
