// Accessible, logarithmic size controls shared by every FormReady tool.
export const MIN_KB = 1;
export const MAX_KB = 5 * 1024;
export const STEPS = 1000;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export function kbToPosition(kb) {
  return Math.round(STEPS * Math.log(clamp(kb, MIN_KB, MAX_KB) / MIN_KB) / Math.log(MAX_KB / MIN_KB));
}
export function positionToKb(position) {
  return clamp(Math.round(MIN_KB * Math.exp(Math.log(MAX_KB / MIN_KB) * clamp(position, 0, STEPS) / STEPS)), MIN_KB, MAX_KB);
}
export function nextKb(value, direction, large = false) {
  const step = large ? Math.max(10, Math.round(value * .1)) : Math.max(1, Math.round(value * .01));
  return clamp(value + direction * step, MIN_KB, MAX_KB);
}
export function mountKbRange(root, translate = s => s.split("|")[0]) {
  const fields = [root.querySelector("#min"), root.querySelector("#max")];
  if (fields.some(f => !f)) return;
  const tr = translate;
  const box = document.createElement("fieldset");
  box.className = "kb-range";
  box.innerHTML = '<legend>' + tr("File size range|फ़ाइल आकार सीमा") + '</legend>' +
    '<p class="kb-help">' + tr("Drag either handle or enter a value. Clear both fields for no limit. 5 MB = 5120 KB.|हैंडल खिसकाएँ या संख्या भरें। कोई सीमा न रखने के लिए दोनों खाली छोड़ें। 5 MB = 5120 KB।") + '</p>' +
    '<div class="kb-surface"><div class="kb-rail"><span class="kb-fill"></span>' +
    ['min','max'].map((key, i) => '<span class="kb-handle"><input type="range" min="0" max="1000" step="1" aria-label="' +
      tr(i ? "Maximum file size|अधिकतम फ़ाइल आकार" : "Minimum file size|न्यूनतम फ़ाइल आकार") +
      '"><span class="kb-thumb" aria-hidden="true"></span></span>').join("") +
    '</div></div><div class="kb-ticks" aria-hidden="true"><span>1 KB</span><span>10</span><span>100</span><span>1 MB</span><span>5 MB</span></div>' +
    '<p class="kb-message" role="status"></p>';
  fields[0].closest(".grid").after(box);
  const surface = box.querySelector(".kb-surface");
  const rail = box.querySelector(".kb-rail");
  const fill = box.querySelector(".kb-fill");
  const handles = [...box.querySelectorAll(".kb-handle")];
  const ranges = handles.map(h => h.querySelector("input"));
  const msg = box.querySelector(".kb-message");
  fields.forEach(f => { f.min = String(MIN_KB); f.max = String(MAX_KB); f.step = "any"; });
  const read = i => fields[i].value === "" ? null : Number(fields[i].value);
  const valid = n => n !== null && Number.isFinite(n) && n >= MIN_KB && n <= MAX_KB;
  const effective = i => valid(read(i)) ? read(i) : i ? MAX_KB : MIN_KB;
  const sync = () => {
    const lo = read(0), hi = read(1);
    const crossed = valid(lo) && valid(hi) && lo > hi;
    const bad = [lo, hi].some(n => n !== null && !valid(n));
    const positions = [0,1].map(i => kbToPosition(effective(i)));
    ranges.forEach((r,i) => {
      const n = read(i);
      r.value = String(positions[i]);
      r.setAttribute("aria-valuetext", n === null
        ? tr(i ? "No maximum set|अधिकतम तय नहीं" : "No minimum set|न्यूनतम तय नहीं")
        : String(n) + " KB");
      handles[i].style.left = (positions[i] / STEPS * 100) + "%";
      fields[i].setAttribute("aria-invalid", String(crossed || (n !== null && !valid(n))));
    });
    fill.style.left = (Math.min(...positions) / STEPS * 100) + "%";
    fill.style.width = (Math.abs(positions[1] - positions[0]) / STEPS * 100) + "%";
    msg.textContent = crossed ? tr("Minimum cannot exceed maximum.|न्यूनतम अधिकतम से अधिक नहीं हो सकता।")
      : bad ? tr("Enter a value from 1 to 5120 KB.|1 से 5120 KB तक भरें।")
      : lo === null && hi === null ? tr("No size limits set.|कोई आकार सीमा तय नहीं है।") : "";
    msg.hidden = !msg.textContent;
  };
  function write(i, n) {
    n = clamp(n, MIN_KB, MAX_KB);
    const other = read(1-i);
    if (valid(other)) n = i ? Math.max(n, other) : Math.min(n, other);
    fields[i].value = String(n);
    fields[i].dispatchEvent(new Event("input", {bubbles:true}));
    sync();
  }
  function commit(i) {
    const n = read(i);
    if (n === null) { sync(); return; }
    if (!Number.isFinite(n)) { fields[i].value = ""; fields[i].dispatchEvent(new Event("input",{bubbles:true})); sync(); return; }
    write(i, n);
  }
  fields.forEach((f,i) => {
    f.addEventListener("input", () => {
      const n=read(i),other=read(1-i);
      if(valid(n)&&valid(other)&&(i?n<other:n>other)){
        fields[1-i].value=f.value;
        fields[1-i].dispatchEvent(new Event("input",{bubbles:true}));
      }
      sync();
    });
    f.addEventListener("change", () => commit(i));
    f.addEventListener("blur", () => commit(i));
  });
  ranges.forEach((r,i) => {
    r.addEventListener("input", e => { e.stopPropagation(); write(i, positionToKb(Number(r.value))); });
    r.addEventListener("keydown", e => {
      const n = effective(i);
      const next = {ArrowRight:nextKb(n,1), ArrowUp:nextKb(n,1),
        ArrowLeft:nextKb(n,-1), ArrowDown:nextKb(n,-1),
        PageUp:nextKb(n,1,true), PageDown:nextKb(n,-1,true),
        Home:MIN_KB, End:MAX_KB}[e.key];
      if (next !== undefined) { e.preventDefault(); e.stopPropagation(); write(i,next); }
    });
  });
  let drag = null;
  function coordinates(e) {
    const rect = rail.getBoundingClientRect();
    const ratio = clamp((e.clientX - rect.left) / Math.max(1,rect.width), 0, 1);
    return {pos:ratio*STEPS, rect};
  }
  surface.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    e.preventDefault();
    const {pos,rect} = coordinates(e);
    const a=kbToPosition(effective(0)), b=kbToPosition(effective(1));
    let i=Math.abs(pos-a) < Math.abs(pos-b) ? 0 : 1;
    const overlap = Math.abs(a-b)/STEPS * rect.width < 24;
    if (overlap && pos < a) i=0;
    drag={id:e.pointerId,i,start:e.clientX,overlap,moved:false};
    surface.setPointerCapture(e.pointerId);
    ranges[i].focus({preventScroll:true});
    if (!overlap) write(i,positionToKb(pos));
  });
  surface.addEventListener("pointermove", e => {
    if (!drag || drag.id!==e.pointerId) return;
    if (drag.overlap && !drag.moved) {
      if (Math.abs(e.clientX-drag.start)<3) return;
      drag.i = e.clientX < drag.start ? 0 : 1;
      ranges[drag.i].focus({preventScroll:true});
      drag.moved=true;
    }
    write(drag.i,positionToKb(coordinates(e).pos));
  });
  function finish(e) {
    if (!drag || drag.id!==e.pointerId) return;
    if (e.type==="pointerup" && drag.overlap && !drag.moved) write(drag.i,positionToKb(coordinates(e).pos));
    drag=null;
  }
  surface.addEventListener("pointerup",finish);
  surface.addEventListener("pointercancel",finish);
  surface.addEventListener("lostpointercapture",finish);
  sync();
}

