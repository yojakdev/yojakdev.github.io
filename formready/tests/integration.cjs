const pathModule=require("node:path");
process.env.NODE_PATH=[pathModule.join(__dirname,"node_modules"),process.env.NODE_PATH||""].filter(Boolean).join(pathModule.delimiter);
require("node:module").Module._initPaths();
const {JSDOM}=require("jsdom");
const {createCanvas,loadImage,DOMMatrix,ImageData,Path2D,GlobalFonts}=require("@napi-rs/canvas");
const {PDFDocument,degrees}=require("pdf-lib");
const fs=require("node:fs");
const {pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
const path=pathModule.resolve(__dirname,"..")+pathModule.sep;
const dom=new JSDOM(fs.readFileSync(path+"index.html","utf8"),{url:"http://localhost/formready/",runScripts:"outside-only",pretendToBeVisual:true});
const win=dom.window;
for(const k of ["window","document","Event","MouseEvent","HTMLElement","HTMLCanvasElement","MutationObserver","localStorage"])global[k]=k==="window"?win:win[k];
Object.assign(global,{DOMMatrix,ImageData,Path2D,requestAnimationFrame:cb=>setTimeout(cb,0)});
win.matchMedia=()=>({matches:false,addEventListener(){}});
global.FontFace=class {async load(){GlobalFonts.registerFromPath(path+"assets/noto-sans-devanagari.ttf","FormReady Devanagari");return this;}};
document.fonts={add(){}};
win.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
win.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new win.Event("close"));};
const canvases=new WeakMap();
function native(el){if(!canvases.has(el)||canvases.get(el).width!==el.width||canvases.get(el).height!==el.height)canvases.set(el,createCanvas(el.width,el.height));return canvases.get(el);}
win.HTMLCanvasElement.prototype.getContext=function(){
 const ctx=native(this).getContext("2d");
 return new Proxy(ctx,{get(t,k){if(k==="drawImage")return (src,...args)=>t.drawImage(src instanceof win.HTMLCanvasElement?native(src):src,...args);const v=t[k];return typeof v==="function"?v.bind(t):v;},set(t,k,v){t[k]=v;return true;}});
};
win.HTMLCanvasElement.prototype.toBlob=function(cb,mime="image/png",quality=.92){
 const b=native(this).toBuffer(mime==="image/jpeg"?"image/jpeg":"image/png",Math.round(quality*100));
 setTimeout(()=>cb(new Blob([b],{type:mime})),0);
};
global.createImageBitmap=async blob=>{const im=await loadImage(Buffer.from(await blob.arrayBuffer()));im.close=()=>{};return im;};
let downloaded=null;
win.HTMLAnchorElement.prototype.click=function(){if(this.download)downloaded={url:this.href,name:this.download};};
const pause=()=>new Promise(r=>setTimeout(r,25));
async function until(fn,label){for(let i=0;i<400;i++){if(fn())return;await pause();}throw Error("Timeout "+label+"; UI: "+document.body.textContent.slice(-500));}
function click(q){const e=document.querySelector(q);assert.ok(e,q);e.click();}
function input(q,v){const e=document.querySelector(q);assert.ok(e,q);e.value=v;e.dispatchEvent(new win.Event("input",{bubbles:true}));}
function files(q,fs){const e=document.querySelector(q);assert.ok(e,q);Object.defineProperty(e,"files",{configurable:true,value:fs});e.dispatchEvent(new win.Event("change",{bubbles:true}));}
async function main(){
 win.eval(fs.readFileSync(path+"assets/theme-v1.js","utf8"));
 await import(pathToFileURL(path+"assets/index-easy-v1.js"));
 await until(()=>document.querySelector("#pick"),"initial app");
 const png=createCanvas(320,240);png.getContext("2d").fillRect(20,20,100,80);
 const img=new File([png.toBuffer("image/png")],"image.png",{type:"image/png"});
 const pdf=(await PDFDocument.create());for(let i=0;i<3;i++)pdf.addPage([400,600]).drawRectangle({x:20,y:20,width:80,height:60});
 const pdfFile=new File([await pdf.save()],"test.pdf",{type:"application/pdf"});
 await import(pathToFileURL(path+"assets/pdf-compat-v1.mjs"));
 
 files("#pick",[img]);await until(()=>document.querySelector(".kb-range"),"photo slider");
 assert.ok(document.querySelector(".easy-size"),"easy size controls");
 click(".easy-advanced");assert.equal(document.querySelector(".easy-advanced").getAttribute("aria-expanded"),"true");
 input("#unit","cm");input("#dpi","300");input("#w","18.288");input("#h","32.512");
 assert.equal(document.querySelector(".easy-fix").hidden,false);
 assert.match(document.querySelector(".easy-readout").textContent,/2160 × 3840/);
 click(".easy-fix");assert.equal(document.querySelector(".easy-fix").hidden,true);
 assert.ok(+document.querySelector("#w").value*+document.querySelector("#h").value<=8000000);
 const choice=document.querySelector(".easy-choice");choice.value="reel";choice.dispatchEvent(new win.Event("change",{bubbles:true}));
 assert.equal(document.querySelector("#w").value,"1080");assert.equal(document.querySelector("#h").value,"1920");
 choice.value="original";choice.dispatchEvent(new win.Event("change",{bubbles:true}));
 assert.equal(document.querySelector("#w").value,"320");
 click(".easy-advanced");
 assert.equal(document.querySelector("#min").value,"");assert.match(document.querySelector(".kb-message").textContent,/No size limits/);
 input("#min","10");input("#max","100");
 assert.equal(document.querySelector(".kb-handle input").getAttribute("aria-valuetext"),"10 KB");
 document.querySelector(".kb-handle input").dispatchEvent(new win.KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));
 assert.equal(document.querySelector("#min").value,"11");
 input("#min","500");document.querySelector("#min").dispatchEvent(new win.Event("blur"));
 assert.equal(document.querySelector("#min").value,"500");assert.equal(document.querySelector("#max").value,"500");
 input("#min","");input("#max","");assert.match(document.querySelector(".kb-message").textContent,/No size limits/);
 input("#min","100");input("#max","100");document.querySelector(".kb-handle input").dispatchEvent(new win.KeyboardEvent("keydown",{key:"End",bubbles:true}));
 assert.equal(document.querySelector("#min").value,"100");assert.equal(document.querySelector("#max").value,"100");
 input("#min","");input("#max","");click("#editor button.primary");await until(()=>document.querySelector("#after a[download]"),"photo export");
 click(".tabs button:nth-child(2)");files("#pick",[img]);await until(()=>document.querySelector(".kb-range"),"signature slider");
 click(".tabs button:nth-child(3)");await until(()=>document.querySelector(".pdf-cards"),"PDF cards");
 assert.equal(document.querySelectorAll(".pdf-card").length,10);
 const theme=document.querySelector("#theme-select");theme.value="dark";theme.dispatchEvent(new win.Event("change"));assert.equal(document.documentElement.dataset.theme,"dark");
 theme.value="light";theme.dispatchEvent(new win.Event("change"));assert.equal(document.documentElement.dataset.theme,"light");
 assert.equal(localStorage.getItem("formready-theme"),"light");
 click("#lang");assert.equal(document.documentElement.lang,"hi");await until(()=>document.querySelector(".pdf-catalog h2"),"Hindi catalog");assert.match(document.querySelector(".pdf-catalog h2").textContent,/PDF टूल/);click("#lang");
 await until(()=>[...document.querySelectorAll(".pdf-card")].some(e=>e.textContent.startsWith("Merge PDFs")),"English cards");
 const results=[];
 for(const [label,kind,fs] of [["Merge PDFs","merge",[pdfFile,pdfFile]],["Split PDF","split",[pdfFile]],["Reorder pages","reorder",[pdfFile]],["Delete pages","delete",[pdfFile]],["Rotate pages","rotate",[pdfFile]],["Images to PDF","images",[img,img]],["PDF to images","extract",[pdfFile]],["Page numbers","numbers",[pdfFile]],["Watermark","watermark",[pdfFile]]]){
  const card=[...document.querySelectorAll(".pdf-card")].find(e=>e.textContent.startsWith(label));assert.ok(card,label+" : "+[...document.querySelectorAll(".pdf-card")].map(e=>e.textContent).join(" ; "));card.click();
  let dlg=document.querySelector(".pdf-workbench");assert.ok(dlg,label);
  files(".pdf-file",fs);await until(()=>dlg.querySelectorAll(".pdf-pages li").length>0||dlg.querySelector(".pdf-status").classList.contains("is-error"),label);
  assert.ok(!dlg.querySelector(".pdf-status").classList.contains("is-error"),label+": "+dlg.querySelector(".pdf-status").textContent);
  if(kind==="rotate")dlg.querySelector('[data-act="rotate"]').click();
  if(kind==="delete")dlg.querySelector('[data-act="delete"]').click();
  if(kind==="reorder")dlg.querySelector('[data-act="down"]').click();
  if(kind==="watermark")input(".pdf-watermark","नमस्ते Draft");
  if(kind==="extract"){
   downloaded=null;dlg.querySelector('[data-act="image"]').click();await until(()=>downloaded||dlg.querySelector(".pdf-status").classList.contains("is-error"),label+" export");
   assert.ok(downloaded?.name.endsWith(".png"),dlg.querySelector(".pdf-status").textContent); const bytes=new Uint8Array(await (await fetch(downloaded.url)).arrayBuffer());assert.equal(bytes[0],137);
  }else{
   dlg.querySelector('[data-act="prepare"]').click();
   await until(()=>dlg.querySelector(".pdf-results a,.pdf-results button")||dlg.querySelector(".pdf-status").classList.contains("is-error"),label+" prepare");
   assert.ok(!dlg.querySelector(".pdf-status").classList.contains("is-error"),label+": "+dlg.querySelector(".pdf-status").textContent);
   if(kind==="split"){downloaded=null;dlg.querySelector(".pdf-results button").click();await until(()=>downloaded,label+" part");const part=await PDFDocument.load(await (await fetch(downloaded.url)).arrayBuffer());assert.ok(part.getPageCount()>=1);}
   else{
    const blob=await (await fetch(dlg.querySelector(".pdf-results a").href)).blob();
    const out=await PDFDocument.load(await blob.arrayBuffer());
    const expected=kind==="merge"?6:kind==="images"?2:kind==="delete"?2:3;assert.equal(out.getPageCount(),expected,label);
    if(kind==="rotate")assert.equal(out.getPage(0).getRotation().angle,90);
    if(kind==="numbers"||kind==="watermark")assert.ok(out.getPage(0).node.Resources().has(require("pdf-lib").PDFName.of("XObject")));
   }
  }
  dlg.querySelector('[data-act="close"]').click();assert.equal(document.querySelector(".pdf-workbench"),null);results.push(kind);
 }
 click('.pdf-card:last-child');files("#pick",[pdfFile]);
 await until(()=>document.querySelector(".kb-range"),"PDF size slider");
 input("#min","1");input("#max","5120");click("#editor button.primary");
 await until(()=>document.querySelector("#after a[download]")||document.querySelector("output").textContent.includes("minimum"),"PDF compression");
 assert.ok(document.querySelector("#after a[download]"),document.querySelector("output").textContent);
 console.log(JSON.stringify({slider:"passed",themes:"passed",languages:"passed",pdf:results}));
}
main().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});

