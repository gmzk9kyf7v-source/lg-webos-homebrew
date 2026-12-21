"use strict";
// No background traffic, history permission, remote artwork or search
// suggestions. Explicit search provider choice; navigation only on action.
const LAB_HOME_KEY="labHomeV1",LAB_HOME_LIMIT=6;
const LAB_SEARCH={duck:"https://duckduckgo.com/",google:"https://www.google.com/search",bing:"https://www.bing.com/search"};
function labHomeAddress(input){
  if(typeof input!=="string")return null;
  let value=input.trim();
  if(!value||value.length>2048||/[\s\\\x00-\x1f\x7f]/.test(value))return null;
  if(!/^https:\/\//i.test(value)){
    if(/^[a-z][a-z0-9+.-]*:/i.test(value)||!value.includes("."))return null;
    value="https://"+value;
  }
  try{
    const u=new URL(value);
    return u.protocol==="https:"&&u.hostname&&u.username===""&&u.password===""&&u.href.length<=2048?u.href:null;
  }catch(e){return null;}
}
function labHomeSearch(provider,query){
  if(!Object.hasOwn(LAB_SEARCH,provider)||typeof query!=="string"||!query.trim()||query.length>2048)return null;
  const u=new URL(LAB_SEARCH[provider]);u.searchParams.set("q",query.trim());return u.href;
}
function labHomeDestination(provider,entry){
  const direct=labHomeAddress(entry);
  if(direct)return direct;
  // Do not hand a malformed/credential-bearing URL to a search provider.
  if(typeof entry!=="string"||/^\s*(?:[a-z][a-z0-9+.-]*:\/\/|javascript:|data:|file:|chrome:)/i.test(entry)||/^[^\s]+@[^\s]+\.[^\s]+$/.test(entry.trim()))return null;
  return labHomeSearch(provider,entry);
}
function labHomeItems(raw){
  if(!Array.isArray(raw))return [];
  const seen=new Set(),out=[];
  for(const item of raw.slice(0,40)){
    if(!item||typeof item.name!=="string")continue;
    const name=item.name.trim().slice(0,40),url=labHomeAddress(item.url);
    if(!name||!url||seen.has(url)||/[\x00-\x1f\x7f]/.test(name))continue;
    seen.add(url);out.push({name,url});if(out.length>=LAB_HOME_LIMIT)break;
  }
  return out;
}
