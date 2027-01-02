// Theme preference is the only value stored locally. No file data is stored.
(function(){
  const root=document.documentElement,key="formready-theme";
  const media=window.matchMedia("(prefers-color-scheme: dark)");
  let preference="system";
  try {const saved=localStorage.getItem(key);if(["system","light","dark"].includes(saved))preference=saved;}catch{}
  function apply(){
    root.dataset.theme=preference==="system"?(media.matches?"dark":"light"):preference;
    const select=document.getElementById("theme-select");
    if(select)select.value=preference;
  }
  apply();
  media.addEventListener("change",()=>{if(preference==="system")apply();});
  function init(){
    const select=document.getElementById("theme-select");
    if(!select)return;
    function labels(){
      const hi=root.lang==="hi";
      select.setAttribute("aria-label",hi?"थीम":"Theme");
      const names=hi?["सिस्टम","हल्की","गहरी"]:["System","Light","Dark"];
      [...select.options].forEach((o,i)=>o.textContent=names[i]);
    }
    select.addEventListener("change",()=>{
      preference=select.value;
      try{localStorage.setItem(key,preference);}catch{}
      apply();
    });
    new MutationObserver(labels).observe(root,{attributes:true,attributeFilter:["lang"]});
    labels();apply();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();

