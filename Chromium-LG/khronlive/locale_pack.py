#!/usr/bin/env python3
"""Build a port-compatible Spanish DataPack from Chromium's same-version Debian locale files.
Every original ID is kept. Translate only where the English bytes match an unambiguous entry.
No external executables are copied. Source: Debian snapshot chromium 151.0.7922.108-2, BSD.
"""
from pathlib import Path
import struct, collections, json, hashlib, sys, subprocess, tarfile, io, re
def unpack(data):
    version,encoding,n,a=struct.unpack_from('<IBxxxHH',data)
    assert version==5 and encoding in (1,2), (version,encoding)
    entries=[struct.unpack_from('<HI',data,12+6*i) for i in range(n+1)]
    assert entries[-1][1]==len(data)
    assert entries[0][1]>=12+6*(n+1)+4*a
    assert all(entries[i][1]<=entries[i+1][1] for i in range(n))
    ids={entries[i][0]:data[entries[i][1]:entries[i+1][1]] for i in range(n)}
    for j in range(a):
        id,index=struct.unpack_from('<HH',data,12+6*(n+1)+4*j)
        assert index<n and id not in ids
        ids[id]=ids[entries[index][0]]
    assert len(ids)==n+a
    return encoding,ids
def pack(enc,ids):
    # All IDs are explicit: different Spanish translations of a single English alias remain possible.
    items=sorted(ids.items())
    offset=12+6*(len(items)+1)
    headers=[]
    for id,val in items:
        headers.append(struct.pack('<HI',id,offset));offset+=len(val)
    return struct.pack('<IBxxxHH',5,enc,len(items),0)+b''.join(headers)+struct.pack('<HI',0,offset)+b''.join(v for _,v in items)
def merge(port,donor_en,donor_es):
    enc,original=unpack(port);e,en=unpack(donor_en);s,es=unpack(donor_es)
    assert enc==e==s
    # Prefer same ID plus byte equality. Unique English text across donor IDs is an equally safe fallback.
    by_text=collections.defaultdict(set)
    for k,value in en.items():
        if k in es:by_text[value].add(es[k])
    overrides={k.encode('utf-8'):v.encode('utf-8') for k,v in json.loads((Path(__file__).parent/'locale_overrides.json').read_text()).items()}
    assert enc==1, "The reviewed overrides are UTF-8 only"
    out={};same=unique=unmatched=manual=unsafe=0
    def placeholders(v):return sorted(re.findall(rb'\$[1-9][0-9]*|%[0-9]*\$?[sdif]|\{[A-Z_][A-Z_0-9]*(?=[,}])',v))
    for k,v in original.items():
        if v in overrides:
            out[k]=overrides[v];manual+=1
        elif k in en and k in es and en[k]==v:
            out[k]=es[k];same+=1
        elif len(by_text[v])==1:
            out[k]=next(iter(by_text[v]));unique+=1
        else:
            out[k]=v;unmatched+=1
        if placeholders(out[k])!=placeholders(v):
            out[k]=v;unsafe+=1
    result=pack(enc,out)
    assert unpack(result)==(enc,out) and set(out)==set(original)
    info={'resources':len(original),'same_id_match':same,'unique_text_match':unique,'manual_match':manual,'english_fallback':unmatched+unsafe,'placeholder_fallback':unsafe,'matched_percent':round(100*(same+unique+manual-unsafe)/len(original),2),'sha256':hashlib.sha256(result).hexdigest()}
    return result,info
def get_original(ipk):
    p=subprocess.Popen(['ar','p',str(ipk),'data.tar.gz'],stdout=subprocess.PIPE)
    assert p.stdout
    out=None
    with tarfile.open(fileobj=p.stdout,mode='r|gz') as f:
        for m in f:
            if m.name.endswith('/browser/locales/en-US.pak'):out=f.extractfile(m).read()
    assert p.wait()==0 and out
    return out
if __name__=='__main__':
    original,en,es,dest=map(Path,sys.argv[1:])
    port=get_original(original) if original.suffix=='.ipk' else original.read_bytes()
    result,info=merge(port,en.read_bytes(),es.read_bytes())
    # Stop an unusable or mismatched locale rather than risk a broken UI.
    assert info['matched_percent']>=90,info
    dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(result)
    print(json.dumps(info,indent=2))
