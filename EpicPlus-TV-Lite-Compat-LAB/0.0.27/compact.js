'use strict';
const fs=require('fs'),path=require('path'),terser=require('../lg-official-lab/cli/node_modules/@webos-tools/cli/node_modules/terser');
(async()=>{
 const dir=path.join(__dirname,'source');
 let input=fs.readdirSync(dir).filter(x=>x.endsWith('.js.part')).sort().map(x=>fs.readFileSync(path.join(dir,x),'utf8')).join('');
 // Reversible dictionary applied only to the static TV CSS string fragments.
 const begin=input.indexOf("A = '/* Own TV-only styling"),end=input.indexOf("var z = 0",begin);
 if(begin<0||end<0)throw Error('CSS boundary not found');
 const original=input.slice(begin,end),dictionary=[],literals=[];
 // Tokenize only JS string literals of the existing CSS block; never replace code.
 const strings=/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g;
 const raw=original.replace(strings,lit=>{literals.push(require('vm').runInNewContext(lit));return '\u0001'+(literals.length-1)+'\u0002';});
 if(literals.some(x=>/[\uE000-\uE0ff]/.test(x)))throw Error('CSS marker collision');
 const exact=literals.slice(), marker=/[\uE000-\uE0ff]/g;
 // Bounded greedy dictionary; later tokens may refer only to earlier tokens.
 for(let round=0;round<240;round++){
   const counts=new Map();
   for(const str of literals)for(const len of [3,4,5,6,7,8,10,12,14,16,20,24,28,32,40,48,56,64,80,96])
     for(let i=0;i+len<=str.length;i++){const word=str.slice(i,i+len);counts.set(word,(counts.get(word)||0)+1);}
   const ranked=[];for(const [word,n] of counts){const g=(word.length-1)*n-JSON.stringify(word).length-1;if(g>=3)ranked.push([word,g]);}
   ranked.sort((a,b)=>b[1]-a[1]);
   const token=String.fromCharCode(0xe000+dictionary.length);
   let best='',replaced=null,gain=2;
   for(const [word,estimate] of ranked){if(estimate<=gain)break;const next=literals.map(x=>x.split(word).join(token));
      const actual=literals.reduce((a,x,i)=>a+x.length-next[i].length,0)-JSON.stringify(word).length-1;
      if(actual>gain){best=word;replaced=next;gain=actual;}}
   if(!best)break;
   dictionary.push(best);for(let i=0;i<literals.length;i++)literals[i]=replaced[i];
 }
 const expanded=[];for(const word of dictionary)expanded.push(word.replace(marker,k=>expanded[k.charCodeAt(0)-0xe000]));
 if(literals.some((v,i)=>v.replace(marker,k=>expanded[k.charCodeAt(0)-0xe000])!==exact[i]))throw Error('CSS dictionary mismatch');
 const compact=raw.replace(/\u0001(\d+)\u0002/g,(_,i)=>JSON.stringify(literals[Number(i)]));
 input=input.slice(0,begin)+compact+'var cssDict='+JSON.stringify(dictionary)+';cssDict.forEach(function(v,i){cssDict[i]=v.replace(/[\uE000-\uE0ff]/g,function(k){return cssDict[k.charCodeAt(0)-57344];});});A=A.replace(/[\uE000-\uE0ff]/g,function(k){return cssDict[k.charCodeAt(0)-57344];});cssDict=null;\n        '+input.slice(end);
 const result=await terser.minify(input,{ecma:2017,compress:{passes:5,unsafe:false},mangle:{properties:{regex:/^g(?:RecoveryCount|V|Src|Attr|Stream|Time|Now|Advanced|Moving|Start|Still|Buffered|Confirmed|Record|Channel|Terminal|Recover|Drift|Frames|Ahead|Reported|Seek|Root|Badge|Id)$/}},format:{comments:false}});
 result.code=require('./pool')(result.code);
 if(!result.code||result.code.length+400>98304)throw Error('Compatibility source exceeds safe budget '+result.code.length);
 for(const file of ['stage/service/early-script.js','stage/app/webOSUserScripts/userScript.js'])fs.writeFileSync(path.join(__dirname,file),result.code+'\n');
 console.log('CSS dictionary:',dictionary.length,'tokens');
 console.log('Compatibility JS:',input.length,'→',result.code.length,'UTF-16 units');
})().catch(err=>{console.error(err);process.exitCode=1;});
