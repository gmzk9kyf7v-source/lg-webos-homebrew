"""Check byte-range declarations within the existing bounded manifest pass."""
from duration_delta import change


def vod(s):
    # Reuse the master's quoted attribute list parser for EXT-X-MAP, without
    # adding its URI to the variant queue. Function declarations are hoisted.
    s = change(s, 'function uri(line,required){', 'function attributes(line){')
    s = change(s, '      var val=attrs.get("URI");', '''      return attrs;
    }
    function uri(line,required){
      var attrs=attributes(line),val=attrs.get("URI");''')
    s = change(s, '      var pending=false,segments=0,endListSeen=false,duration=0;', r'''      var pending=false,segments=0,endListSeen=false,duration=0;
      var range=null,previous=null,hasRanges=false;
      // RFC 8216 §4.3.2.2: an implicit offset needs a preceding subrange
      // of the same resource. Compare declarations verbatim; do not resolve,
      // fetch, log or return segment/key URLs. Ambiguity prevents a reload.
      function rangeEnd(spec,resource){
        var m=/^([0-9]{1,20})(?:@([0-9]{1,20}))?$/.exec(spec);
        if(!m)fail("invalid-range");
        var length=Number(m[1]),offset;
        if(m[2]===undefined){
          if(!previous||resource!==previous.resource)fail("invalid-range");
          offset=previous.end;
        }else offset=Number(m[2]);
        if(!length||!Number.isSafeInteger(length)||!Number.isSafeInteger(offset)||
           !Number.isSafeInteger(length+offset))fail("invalid-range");
        return offset+length;
      }''')
    s = change(s, '        else if(line.startsWith("#EXTINF:")){', r'''        else if(line.startsWith("#EXT-X-BYTERANGE:")){
          if(range!==null)fail("invalid-range");
          range=line.slice("#EXT-X-BYTERANGE:".length);hasRanges=true;
        }else if(line.startsWith("#EXT-X-MAP:")){
          var map=attributes(line),init=map.get("URI");
          if(!init||!/^"[^"]+"$/.test(init))fail("not-playlist");
          if(map.has("BYTERANGE")){
            var attr=map.get("BYTERANGE");
            if(!/^"[^"]+"$/.test(attr))fail("invalid-range");
            rangeEnd(attr.slice(1,-1),init.slice(1,-1));hasRanges=true;
          }
        }else if(line==="#EXT-X-BYTERANGE"||line==="#EXT-X-MAP")fail("not-playlist");
        else if(line.startsWith("#EXTINF:")){''')
    s = change(s, '          pending=false;segments++;', '''          previous=range===null?null:{resource:line,end:rangeEnd(range,line)};
          range=null;pending=false;segments++;''')
    s = change(s, '      if(pending||!segments)fail("not-playlist");', '''      if(pending||!segments)fail("not-playlist");
      if(range!==null)fail("invalid-range");''')
    # Decode errors belong to the bytes of a readable playlist. Keep reader
    # failures separate, because a connection can fail after response headers.
    s = change(s, '      try{\n        while(true){', """      function decode(bytes,options){
        try{return decoder.decode(bytes,options);}
        catch(e){if(!e||e.name!=="TypeError")throw e;fail(diagnostic===true?"encoding":"not-playlist");}
      }
      try{
        while(true){""")
    s = change(s, 'out+=decoder.decode(part.value,{stream:true});', 'out+=decode(part.value,{stream:true});')
    s = change(s, 'classify(out+decoder.decode(),', 'classify(out+decode(),')
    # Only distinguish a visible HTTP error from a network/CORS failure.
    # Preserve the old non-diagnostic error codes and never reveal headers.
    s = change(s, '      if(!r.ok||r.status!==200||', '''      if(diagnostic===true&&["cors","basic"].includes(r.type)&&!r.redirected&&r.url===url&&
          (r.type==="cors"||new URL(url).origin===location.origin)){
        if(r.status===206)fail("partial");
        if(Number.isInteger(r.status)&&r.status>=400&&r.status<=599)fail("http");
      }
      if(!r.ok||r.status!==200||''')
    s = change(s, '.includes(mime))fail("not-playlist");',
               '.includes(mime))fail(diagnostic===true?"mime":"not-playlist");')
    s = change(s, 'var known=["cors",', 'var known=["invalid-range","partial","http","mime","encoding","cors",')
    return s


def diagnostics(s):
    return change(s, '  "not-playlist":', '''  "invalid-range":"rango HLS no verificable, incompleto o fuera del límite numérico",
  "partial":"el servidor devolvió una lista parcial (HTTP 206)",
  "http":"el servidor respondió con un error HTTP al solicitar la lista",
  "mime":"el tipo de contenido recibido no identifica una lista HLS",
  "encoding":"la lista contiene texto que no es UTF-8 válido",
  "not-playlist":''')
