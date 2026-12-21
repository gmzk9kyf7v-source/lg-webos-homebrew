"use strict";
// MessageSender metadata is assigned by Chromium, not the message payload.
// Extension pages may be opened as normal tabs or as browser-action popups.
function klTrustedExtensionPage(sender,pages){
  const id=chrome.runtime.id;
  if(!sender||typeof id!=="string"||!id||sender.id!==id)return false;
  if(!pages.some(page=>sender.url===chrome.runtime.getURL(page)))return false;
  if(sender.origin!==undefined&&sender.origin!=="chrome-extension://"+id)return false;
  if(sender.tab)return Number.isInteger(sender.tab.id)&&sender.tab.id>=0&&sender.frameId===0;
  return sender.frameId===undefined||sender.frameId===0;
}
