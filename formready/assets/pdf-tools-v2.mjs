// Browser-only PDF tools. The large PDF engine is imported only after a file is selected.
const definitions = [
  ["merge","Merge PDFs|PDF जोड़ें","Combine files in order.|फ़ाइलें क्रम से जोड़ें।"],
  ["split","Split PDF|PDF बाँटें","Extract page ranges.|पेजों की सीमा अलग करें।"],
  ["reorder","Reorder pages|पेजों का क्रम बदलें","Move pages up or down.|पेज ऊपर या नीचे करें।"],
  ["delete","Delete pages|पेज हटाएँ","Remove unwanted pages.|अनचाहे पेज हटाएँ।"],
  ["rotate","Rotate pages|पेज घुमाएँ","Turn pages in 90° steps.|पेज 90° तक घुमाएँ।"],
  ["images","Images to PDF|चित्र से PDF","Turn JPG/PNG into a PDF.|JPG/PNG को PDF बनाएँ।"],
  ["extract","PDF to images|PDF से चित्र","Export pages as JPG or PNG.|पेज JPG या PNG में सेव करें।"],
  ["numbers","Page numbers|पेज नंबर","Number every page.|हर पेज पर नंबर जोड़ें।"],
  ["watermark","Watermark|वॉटरमार्क","Add a text watermark.|टेक्स्ट वॉटरमार्क जोड़ें।"],
  ["compress","Compress PDF|PDF छोटा करें","Fit a size limit locally.|आकार सीमा के अनुसार छोटा करें।"]
];
const engine = () => import("./pdf-engine-v2.mjs");
const el = (tag, text, cls) => {
  const e=document.createElement(tag); if(text!==undefined)e.textContent=text; if(cls)e.className=cls; return e;
};
export function parseRanges(text, count) {
  if(!text.trim() || !Number.isInteger(count) || count<1) throw Error("Invalid page ranges");
  const used=new Set();
  return text.split(",").map(part=>{
    const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if(!m)throw Error("Invalid page ranges");
    const a=Number(m[1]),b=Number(m[2]||m[1]);
    if(a<1||b<a||b>count)throw Error("Invalid page ranges");
    const pages=[];
    for(let n=a;n<=b;n++){if(used.has(n))throw Error("Duplicate page");used.add(n);pages.push(n-1);}
    return pages;
  });
}
export function displayPoint(x,y,w,h,rotation) {
  switch(((rotation%360)+360)%360) {
    case 90:return {x:w-y,y:x};
    case 180:return {x:w-x,y:h-y};
    case 270:return {x:y,y:h-x};
    default:return {x,y};
  }
}
export function mountPdfCatalog(article,tr) {
  if(article.querySelector(".pdf-catalog"))return;
  const section=article.querySelector(":scope > section");
  if(!section)return;
  const catalog=el("div",undefined,"pdf-catalog");
  const heading=el("h2",tr("PDF tools|PDF टूल"));
  const intro=el("p",tr("Choose a tool. Files stay on this device.|टूल चुनें। फ़ाइलें इसी डिवाइस पर रहती हैं।"),"pdf-catalog-intro");
  const cards=el("div",undefined,"pdf-cards");
  catalog.append(heading,intro,cards);
  section.before(catalog); section.hidden=true;
  const back=el("button",tr("Back to PDF tools|PDF टूल पर वापस"),"pdf-back");
  back.type="button";back.hidden=true;section.before(back);
  back.onclick=()=>{section.hidden=true;back.hidden=true;catalog.hidden=false;};
  definitions.forEach(([id,title,desc])=>{
    const b=el("button",undefined,"pdf-card");b.type="button";
    b.append(el("strong",tr(title)),el("small",tr(desc)));
    b.onclick=()=>{
      if(id==="compress"){catalog.hidden=true;section.hidden=false;back.hidden=false;section.querySelector("#choose").click();}
      else openTool(id,title,tr);
    };
    cards.append(b);
  });
}
function openTool(kind,title,tr) {
  const dialog=el("dialog",undefined,"pdf-workbench");
  dialog.setAttribute("aria-labelledby","pdf-workbench-title");
  document.body.append(dialog);
  let pages=[], busy=false, urls=[], disposed=false;
  const docs=new Set();
  const multi=kind==="merge"||kind==="images";
  const imageInput=kind==="images";
  const revoke=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[];};
  function release() {
    docs.forEach(d=>d.loadingTask.destroy().catch(()=>{}));docs.clear();
    pages=[];revoke();
  }
  function status(message,error=false) {
    const s=dialog.querySelector(".pdf-status");
    if(s){s.textContent=message;s.classList.toggle("is-error",error);}
  }
  function clearOutput() {
    revoke();dialog.querySelector(".pdf-results")?.replaceChildren();
  }
  function close() {if(!busy)dialog.close();}
  dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
  dialog.addEventListener("close",()=>{disposed=true;release();dialog.remove();});
  async function run(action) {
    if(busy||disposed)return;
    busy=true;dialog.setAttribute("aria-busy","true");
    status(tr("Processing on your device…|आपके डिवाइस पर प्रक्रिया जारी है…"));
    try {await action();} catch(e) {
      const message=e?.message==="Invalid page ranges"||e?.message==="Duplicate page"
        ?tr("Check the page ranges. Use valid, non-overlapping pages.|पेज सीमा जाँचें। सही और अलग-अलग पेज चुनें।")
        :e?.message||tr("Could not process the file.|फ़ाइल पर प्रक्रिया नहीं हो सकी।");
      status(message,true);
    } finally {busy=false;dialog.removeAttribute("aria-busy");}
  }
  const t=(en,hi)=>tr(en+"|"+hi);
  dialog.innerHTML='<div class="pdf-head"><h2 id="pdf-workbench-title"></h2><button type="button" data-act="close">'+t("Close","बंद करें")+'</button></div>'+
    '<label class="pdf-file-label">'+(imageInput?t("Choose JPG/PNG images","JPG/PNG चित्र चुनें"):t("Choose PDF files","PDF फ़ाइलें चुनें"))+
    '<input type="file" class="pdf-file" '+(multi?'multiple ':'')+'accept="'+(imageInput?"image/jpeg,image/png":".pdf,application/pdf")+'"></label>'+
    '<div class="pdf-config"></div><ol class="pdf-pages"></ol><div class="pdf-actions"></div>'+
    '<p class="pdf-status" role="status" aria-live="polite"></p><div class="pdf-results"></div>';
  dialog.querySelector("h2").textContent=tr(title);
  const config=dialog.querySelector(".pdf-config"), list=dialog.querySelector(".pdf-pages"),
    actions=dialog.querySelector(".pdf-actions"), file=dialog.querySelector(".pdf-file"),results=dialog.querySelector(".pdf-results");
  if(kind==="split") {
    config.innerHTML='<label>'+t("Page ranges (e.g. 1-3, 4-6)","पेज सीमा (जैसे 1-3, 4-6)")+'<input class="pdf-ranges" type="text" placeholder="1-3, 4-6"></label>';
  } else if(kind==="extract") {
    config.innerHTML='<label>'+t("Image format","चित्र फ़ॉर्मेट")+'<select class="pdf-format"><option>PNG</option><option>JPG</option></select></label>';
  } else if(kind==="numbers") {
    config.innerHTML='<label>'+t("First page number","पहला पेज नंबर")+'<input class="pdf-start" type="number" min="1" max="9999" step="1" value="1"></label>';
  } else if(kind==="watermark") {
    config.innerHTML='<label>'+t("Watermark text","वॉटरमार्क टेक्स्ट")+'<input class="pdf-watermark" maxlength="80" type="text" placeholder="Draft / मसौदा"></label>'+
      '<label>'+t("Opacity (%)","अपारदर्शिता (%)")+'<input class="pdf-opacity" type="range" min="10" max="80" value="30"></label>';
  }
  if(kind!=="extract") {
    const b=el("button",t("Prepare download","डाउनलोड तैयार करें"),"primary");
    b.type="button";b.dataset.act="prepare";actions.append(b);
  }
  function renderPages() {
    list.replaceChildren();
    pages.forEach((p,i)=>{
      const li=el("li"), thumb=el("div",undefined,"pdf-thumb");
      if(p.thumb)thumb.append(p.thumb);
      const info=el("div",undefined,"pdf-page-info");
      info.append(el("strong",t("Page","पेज")+" "+(i+1)),el("small",p.f.name+(p.turn?" · "+p.turn+"°":"")));
      const controls=el("div",undefined,"pdf-page-actions");
      function control(label,act,disabled=false) {
        const b=el("button",label);b.type="button";b.dataset.act=act;b.dataset.index=String(i);b.disabled=disabled;controls.append(b);
      }
      if(["merge","reorder","images"].includes(kind)) {
        control(t("Up","ऊपर"),"up",i===0);control(t("Down","नीचे"),"down",i===pages.length-1);
      }
      if(kind==="rotate")control(t("Rotate 90°","90° घुमाएँ"),"rotate");
      if(kind==="delete")control(t("Delete","हटाएँ"),"delete",pages.length===1);
      if(kind==="extract")control(t("Download page","पेज डाउनलोड करें"),"image");
      li.append(thumb,info,controls);list.append(li);
    });
  }
  async function load(files) {
    const selected=[...files];
    if(!selected.length)return;
    await run(async()=>{
      release();list.replaceChildren();results.replaceChildren();
      if((!multi&&selected.length!==1)||selected.length>40||selected.reduce((a,f)=>a+f.size,0)>20*1024*1024)
        throw Error(t("Choose the allowed files, up to 20 MB total.","20 MB तक सही फ़ाइलें चुनें।"));
      const m=await engine();
      try {
        for(const f of selected) {
          const b=new Uint8Array(await f.slice(0,8).arrayBuffer());
          const pdf=String.fromCharCode(...b).startsWith("%PDF-");
          const img=(b[0]===255&&b[1]===216&&b[2]===255)||b.join(",")==="137,80,78,71,13,10,26,10";
          if(imageInput?!img:!pdf)throw Error(t("Unsupported file type.","फ़ाइल का प्रकार सही नहीं है।"));
          if(pages.length>=40)throw Error(t("Use at most 40 pages.","अधिकतम 40 पेज रखें।"));
          const added=await m.read(f,pdf,40-pages.length);
          added.forEach(p=>{if(p.doc)docs.add(p.doc);});
          pages.push(...added.map(p=>({...p,turn:0})));
        }
        if(!pages.length)throw Error(t("No pages found.","कोई पेज नहीं मिला।"));
        if(kind==="split")dialog.querySelector(".pdf-ranges").value=pages.length===1?"1":"1-"+Math.ceil(pages.length/2)+","+(Math.ceil(pages.length/2)+1)+"-"+pages.length;
        renderPages();status(t("Files ready on this device.","फ़ाइलें इस डिवाइस पर तैयार हैं।"));
      } catch(e) {release();list.replaceChildren();throw e;}
    });
  }
  async function base(selected) {
    const m=await engine();
    return m.buildPages(selected,0,.94);
  }
  function linkBlob(blob,name,label) {
    const u=URL.createObjectURL(blob);urls.push(u);
    const a=el("a",label||t("Download","डाउनलोड"));a.href=u;a.download=name;a.className="pdf-download";return a;
  }
  function direct(blob,name) {
    const u=URL.createObjectURL(blob),a=el("a");a.href=u;a.download=name;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
  }
  async function stamp(text) {
    if(/[\u0900-\u097f]/.test(text)) {
      const face=new FontFace("FormReady Devanagari","url("+new URL("./noto-sans-devanagari.ttf",import.meta.url).href+")");
      await face.load();document.fonts.add(face);
    }
    const canvas=document.createElement("canvas");canvas.width=1400;canvas.height=180;
    let ctx=canvas.getContext("2d"),size=110;
    const font=()=>size+'px "FormReady Devanagari", sans-serif';
    ctx.font=font();while(ctx.measureText(text).width>1320&&size>22){size-=2;ctx.font=font();}
    const width=Math.min(1400,Math.ceil(ctx.measureText(text).width+48));
    canvas.width=Math.max(80,width);canvas.height=180;
    ctx=canvas.getContext("2d");ctx.font=font();ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle="#275c4b";ctx.fillText(text,canvas.width/2,90);
    return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Image encoding failed")),"image/png"));
  }
  async function transformed() {
    const m=await engine(),blob=await base(pages);
    const doc=await m.PDFDocument.load(await blob.arrayBuffer());
    let watermark=null;
    if(kind==="watermark") {
      const value=dialog.querySelector(".pdf-watermark").value.trim();
      if(!value)throw Error(t("Enter watermark text.","वॉटरमार्क टेक्स्ट भरें।"));
      watermark=await doc.embedPng(await (await stamp(value)).arrayBuffer());
    }
    const start=Number(dialog.querySelector(".pdf-start")?.value||1);
    if(kind==="numbers"&&(!Number.isInteger(start)||start<1||start>9999))
      throw Error(t("Enter a valid starting number.","सही पहला नंबर भरें।"));
    const output=doc.getPages();
    for(let i=0;i<output.length;i++) {
      const page=output[i],original=page.getRotation().angle||0;
      const rot=(original+(pages[i].turn||0))%360;
      if(pages[i].turn)page.setRotation({type:"degrees",angle:rot});
      if(kind!=="numbers"&&kind!=="watermark")continue;
      const image=watermark||await doc.embedPng(await (await stamp(String(start+i))).arrayBuffer());
      const {width:w,height:h}=page.getSize(),dw=rot%180?h:w,dh=rot%180?w:h;
      const scale=kind==="numbers" ? .1 : Math.min(1/3,dw*.72/image.width,dh*.2/image.height);
      const iw=image.width*scale,ih=image.height*scale;
      const pt=displayPoint((dw-iw)/2,kind==="numbers"?12:(dh-ih)/2,w,h,rot);
      page.drawImage(image,{x:pt.x,y:pt.y,width:iw,height:ih,rotate:{type:"degrees",angle:rot},
        opacity:kind==="watermark"?Number(dialog.querySelector(".pdf-opacity").value)/100:1});
    }
    return new Blob([await doc.save()],{type:"application/pdf"});
  }
  async function prepare() {
    if(!pages.length){status(t("Choose a file first.","पहले फ़ाइल चुनें।"),true);return;}
    clearOutput();
    await run(async()=>{
      if(kind==="split") {
        const groups=parseRanges(dialog.querySelector(".pdf-ranges").value,pages.length);
        groups.forEach((indices,i)=>{
          const b=el("button",t("Download part","भाग डाउनलोड करें")+" "+(i+1)+" ("+indices.map(n=>n+1).join(", ")+")");
          b.type="button";b.onclick=()=>run(async()=>{direct(await base(indices.map(n=>pages[n])),"FormReady-part-"+(i+1)+".pdf");status(t("Download prepared.","डाउनलोड तैयार है।"));});
          results.append(b);
        });
      } else {
        const blob=await transformed();
        results.append(linkBlob(blob,"FormReady-"+kind+".pdf",t("Download PDF","PDF डाउनलोड करें")));
      }
      status(t("Downloads ready.","डाउनलोड तैयार हैं।"));
    });
  }
  dialog.addEventListener("click",e=>{
    const b=e.target.closest("[data-act]");if(!b)return;
    const act=b.dataset.act,i=Number(b.dataset.index);
    if(act==="close"){close();return;}
    if(busy)return;
    if(act==="prepare"){prepare();return;}
    if(act==="image"){
      run(async()=>{
        const m=await engine(),canvas=await m.renderPage(pages[i],1800);
        const fmt=dialog.querySelector(".pdf-format").value.toLowerCase(),mime=fmt==="jpg"?"image/jpeg":"image/png";
        const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Encoding failed")),mime,.92));
        canvas.width=canvas.height=0;direct(blob,"FormReady-page-"+(i+1)+"."+fmt);
        status(t("Page download prepared.","पेज डाउनलोड तैयार है।"));
      });return;
    }
    clearOutput();
    if(act==="up"&&i>0)[pages[i-1],pages[i]]=[pages[i],pages[i-1]];
    if(act==="down"&&i<pages.length-1)[pages[i+1],pages[i]]=[pages[i],pages[i+1]];
    if(act==="rotate")pages[i].turn=(pages[i].turn+90)%360;
    if(act==="delete"&&pages.length>1)pages.splice(i,1);
    renderPages();
  });
  file.addEventListener("change",()=>{const f=[...file.files];file.value="";load(f);});
  dialog.addEventListener("input",e=>{if(e.target!==file)clearOutput();});
  dialog.addEventListener("dragover",e=>{e.preventDefault();e.stopPropagation();});
  dialog.addEventListener("drop",e=>{e.preventDefault();e.stopPropagation();if(!busy)load(e.dataTransfer.files);});
  dialog.showModal();
}

