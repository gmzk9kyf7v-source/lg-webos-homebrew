'use strict';
const fs=require('fs'),path=require('path'),terser=require('terser');
(async()=>{
 const dir=path.join(__dirname,'source');
 let input=fs.readdirSync(dir).filter(x=>x.endsWith('.js.part')).sort().map(x=>fs.readFileSync(path.join(dir,x),'utf8')).join('');
 // Reversible dictionary applied only to the static TV CSS string fragments.
 const begin=input.indexOf("A = '/* Own TV-only styling"),end=input.indexOf("var z = 0",begin);
 if(begin<0||end<0)throw Error('CSS boundary not found');
 const original=input.slice(begin,end),dictionary=['!important', 'html.tele', 'var(--epic-tv-scale,1)', 'var(--epic-tv-text-scale,1)', '@media (min-width:1000px)', 'calc(', 'var(--epic-rep-s)', ' .pn-cover', ' .pn-carta', ' .pn-carril', 'font-size:', 'height:', 'width:', 'px * ', 'display:', 'object-fit:', 'margin:', 'padding:', 'box-sizing:border-box', 'flex:', 'align-items:', ' .rep .rep-', ' #vista-', '[data-epic-', ':not(.pn-sinfin)', ' > .rueda:not(.abierta),', ' .pn-', 'canal', 'inicio .', 'tarjeta', 'buscar .', 'rejilla', ' #tira-envivo', '.tvc .cc', 'outline-offset:', ' .peli'];
 if(original.includes('§'))throw Error('CSS marker collision');
 let compact=original;dictionary.forEach((value,i)=>{compact=compact.split(value).join('§'+i.toString(36));});
 const verify=compact.replace(/§([0-9a-z])/g,(_,i)=>dictionary[parseInt(i,36)]);
 if(verify!==original)throw Error('CSS dictionary mismatch');
 input=input.slice(0,begin)+compact+'A=A.replace(/§([0-9a-z])/g,function(_,i){return '+JSON.stringify(dictionary)+'[parseInt(i,36)];});\n        '+input.slice(end);
 const result=await terser.minify(input,{ecma:2017,compress:{passes:3,unsafe:false},mangle:true,format:{comments:false}});
 if(!result.code||result.code.length+512>98304)throw Error('Compatibility source exceeds safe budget '+result.code.length);
 for(const file of ['service/early-script.js','app/webOSUserScripts/userScript.js'])fs.writeFileSync(path.join(__dirname,file),result.code+'\n');
 console.log('Compatibility JS:',input.length,'→',result.code.length,'UTF-16 units');
})().catch(err=>{console.error(err);process.exitCode=1;});
