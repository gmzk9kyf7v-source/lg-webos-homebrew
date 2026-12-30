'use strict';
// Build-time exact literal interning, only expression literals. No eval or runtime decompression.
const acorn=require('../lg-official-lab/cli/node_modules/@webos-tools/cli/node_modules/acorn');
module.exports=function(code){
 const ast=acorn.parse(code,{ecmaVersion:2020}),pool=new Map(),names=new Set();
 function walk(n,p){
  if(!n||typeof n!=='object')return;
  if(n.type==='Identifier')names.add(n.name);
  if(n.type==='Literal'&&typeof n.value==='string'&&n.value.length>=3&&p&&
     !(p.type==='Property'&&p.key===n)&&!(p.type==='MemberExpression'&&p.property===n)&&
     !(p.type==='ExpressionStatement'&&p.directive)&&!(p.type==='MethodDefinition'&&p.key===n)){
    const list=pool.get(n.value)||[];list.push({start:n.start,end:n.end,property:false});pool.set(n.value,list);
  }
  // Static property access is equivalent to bracket access with the exact key.
  // Never transform optional chaining, super, private fields, or expressions with trivia.
  if(n.type==='MemberExpression'&&!n.computed&&!n.optional&&n.object.type!=='Super'&&n.property.type==='Identifier'&&n.property.name.length>=5&&code.slice(n.object.end,n.property.start)==='.'){
    const v=n.property.name,list=pool.get(v)||[];list.push({start:n.property.start-1,end:n.property.end,property:true});pool.set(v,list);
  }
  for(const k in n){const x=n[k];if(Array.isArray(x))x.forEach(v=>walk(v,n));else if(x&&typeof x==='object'&&x.type)walk(x,n);}
 }
 walk(ast,null);
 const alphabet='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',ids=[];
 for(const a of '$_')for(const b of alphabet)if(!names.has(a+b))ids.push(a+b);
 for(const a of '$_')for(const b of alphabet)for(const c of alphabet)if(!names.has(a+b+c))ids.push(a+b+c);
 const candidates=Array.from(pool).map(([v,n])=>({v,n,g:n.reduce((a,x)=>a+x.end-x.start-(x.property?4:2),0)-JSON.stringify(v).length-4})).filter(x=>x.g>0).sort((a,b)=>b.g-a.g);
 let defs=[],edits=[];
 for(const item of candidates){const id=ids[defs.length],lit=JSON.stringify(item.v),gain=item.n.reduce((a,x)=>a+x.end-x.start-id.length-(x.property?2:0),0)-lit.length-id.length-2;
  if(gain<=0)continue;defs.push(id+'='+lit);for(const n of item.n){const left=/[\w$]/.test(code[n.start-1]||'')?' ':'',right=/[\w$]/.test(code[n.end]||'')?' ':'';edits.push([n.start,n.end,n.property?'['+id+']':left+id+right]);}
 }
 edits.sort((a,b)=>b[0]-a[0]);let out=code;for(const [a,b,v] of edits)out=out.slice(0,a)+v+out.slice(b);
 out='!function(){var '+defs.join(',')+';'+out+'}();';
 acorn.parse(out,{ecmaVersion:2020});console.log('Exact pooled literals:',defs.length,', saved',code.length-out.length,'UTF-16 units');return out;
};
