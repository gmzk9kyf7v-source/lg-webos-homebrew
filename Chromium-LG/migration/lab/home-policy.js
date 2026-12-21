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
function labSearchTerm(entry){
  // A malformed URL, address with credentials or token-bearing path must
  // never turn into a search just because direct navigation was rejected.
  if(typeof entry!=="string"||entry.length>2048)return null;
  const term=entry.trim();
  if(!term||/^(?:[a-z][a-z0-9+.-]*\s*:|[\\/])/i.test(term)||
      /[\\\x00-\x1f\x7f]/.test(term)||/^[^\s]*@[^\s]+/.test(term)||
      /^[^\s]+\.[^\s]+[/?#]/.test(term))return null;
  return term;
}
function labHomeDestination(provider,entry){
  return labHomeAddress(entry)||labHomeSearch(provider,labSearchTerm(entry));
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

// Only the explicitly selected variant declares these optional capabilities.
// Never register a persistent chrome_url_overrides entry in the user profile.
function labHomeEnabled(api){
  const flags=api?.runtime?.getManifest?.()?.optional_permissions;
  return Array.isArray(flags)&&["topSites","favicon","search"].every(x=>flags.includes(x));
}
