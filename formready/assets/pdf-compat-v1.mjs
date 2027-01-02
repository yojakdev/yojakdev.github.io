// Compatibility for typed-array methods used by the bundled PDF engine.
if (!Uint8Array.prototype.toHex) Object.defineProperty(Uint8Array.prototype,"toHex",{value:function(){
  let s="";for(const b of this)s+=b.toString(16).padStart(2,"0");return s;
}});
if (!Uint8Array.fromHex) Object.defineProperty(Uint8Array,"fromHex",{value:function(s){
  s=String(s);if(s.length%2||/[^0-9a-f]/i.test(s))throw new SyntaxError("Invalid hex");
  const out=new Uint8Array(s.length/2);for(let i=0;i<out.length;i++)out[i]=parseInt(s.slice(i*2,i*2+2),16);return out;
}});
if (!Uint8Array.prototype.toBase64) Object.defineProperty(Uint8Array.prototype,"toBase64",{value:function(options={}){
  let s="";for(const b of this)s+=String.fromCharCode(b);s=btoa(s);
  if(options.alphabet==="base64url")s=s.replaceAll("+","-").replaceAll("/","_");
  return options.omitPadding?s.replace(/=+$/,""):s;
}});
if (!Uint8Array.fromBase64) Object.defineProperty(Uint8Array,"fromBase64",{value:function(s,options={}){
  s=String(s);if(options.alphabet==="base64url")s=s.replaceAll("-","+").replaceAll("_","/");
  return Uint8Array.from(atob(s),c=>c.charCodeAt(0));
}});

for (const C of [Map,WeakMap]) {
  if (!C.prototype.getOrInsert) Object.defineProperty(C.prototype,"getOrInsert",{value:function(key,value){
    if(!this.has(key))this.set(key,value);return this.get(key);
  }});
  if (!C.prototype.getOrInsertComputed) Object.defineProperty(C.prototype,"getOrInsertComputed",{value:function(key,make){
    if(!this.has(key)){const value=make(key);if(!this.has(key))this.set(key,value);}return this.get(key);
  }});
}
