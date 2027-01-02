// Simple, local-only image size controls. The encoder still enforces its safety limit.
export const MAX_PIXELS = 8_000_000;
export const MAX_SIDE = 8192;
export function dimensions(w, h, unit = "px", dpi = 300) {
  const factor = unit === "cm" ? dpi / 2.54 : 1;
  return [Math.round(w * factor), Math.round(h * factor)];
}
export function validSize(w, h) {
  return Number.isInteger(w) && Number.isInteger(h) && w >= 1 && h >= 1 &&
    w <= MAX_SIDE && h <= MAX_SIDE && w * h <= MAX_PIXELS;
}
export function fitSize(w, h) {
  if (!(w > 0 && h > 0 && Number.isFinite(w) && Number.isFinite(h))) return null;
  const factor = Math.min(1, MAX_SIDE / w, MAX_SIDE / h, Math.sqrt(MAX_PIXELS / (w * h)));
  const x = Math.max(1, Math.floor(w * factor)), y = Math.max(1, Math.floor(h * factor));
  return validSize(x, y) ? [x, y] : null;
}
export function mountEasySize(editor, tr, sourceWidth, sourceHeight) {
  const find = id => editor.querySelector("#" + id);
  const width = find("w"), height = find("h"), unit = find("unit"), dpi = find("dpi");
  if (!width || !height || !unit || !dpi) return;
  const preview = [...editor.querySelectorAll("button")].find(b => b.classList.contains("primary"));
  const box = document.createElement("section");
  box.className = "easy-size";
  box.innerHTML = '<h3></h3><p class="easy-help"></p><label class="easy-label"></label>' +
    '<select class="easy-choice"></select><p class="easy-readout" role="status" aria-live="polite"></p>' +
    '<button type="button" class="easy-fix"></button><button type="button" class="easy-advanced" aria-expanded="false"></button>';
  const label = box.querySelector(".easy-label"), select = box.querySelector("select"),
    readout = box.querySelector(".easy-readout"), fix = box.querySelector(".easy-fix"),
    advanced = box.querySelector(".easy-advanced");
  box.querySelector("h3").textContent = tr("Easy size|आसान आकार");
  box.querySelector(".easy-help").textContent = tr("Choose a size or use advanced settings. Files stay on your device.|आकार चुनें या उन्नत सेटिंग खोलें। फ़ाइलें डिवाइस पर रहती हैं।");
  label.textContent = tr("Output size|आउटपुट आकार");
  select.setAttribute("aria-label", label.textContent);
  const choices = [
    ["original", tr("Original proportions (safe size)|मूल अनुपात (सुरक्षित आकार)")],
    ["reel", tr("Story / Reel · 1080 × 1920|स्टोरी / रील · 1080 × 1920")],
    ["portrait", tr("Portrait · 1080 × 1350|पोर्ट्रेट · 1080 × 1350")],
    ["custom", tr("Custom size|अपना आकार")]
  ];
  for (const [value, title] of choices) {
    const opt = document.createElement("option"); opt.value = value; opt.textContent = title; select.append(opt);
  }
  fix.textContent = tr("Fit within safe limit|सुरक्षित सीमा में रखें");
  advanced.textContent = tr("Advanced settings|उन्नत सेटिंग");
  // Insert before the crop controls. Keep size limit fields visible in both modes.
  const cropRow = find("rotate")?.parentElement;
  const cropGrid = find("c0")?.closest(".grid");
  const unitRow = unit.parentElement;
  const dimsGrid = width.closest(".grid");
  const padRow = find("pad")?.parentElement?.parentElement;
  const advancedNodes = [cropRow, cropGrid, unitRow, width.closest("label"), height.closest("label"), padRow].filter(Boolean);
  const anchor = cropRow || dimsGrid;
  if (!anchor) return;
  anchor.before(box);
  let expanded = false, applying = false;
  const setExpanded = value => {
    expanded = value;
    for (const node of advancedNodes) node.classList.toggle("fr-size-hidden", !value);
    advanced.setAttribute("aria-expanded", String(value));
    advanced.textContent = value ? tr("Hide advanced settings|उन्नत सेटिंग छिपाएँ") : tr("Advanced settings|उन्नत सेटिंग");
  };
  const current = () => dimensions(+width.value, +height.value, unit.value, +dpi.value);
  const emit = el => el.dispatchEvent(new Event("input", {bubbles:true}));
  function apply(pair) {
    if (!pair) return;
    applying = true;
    if (unit.value !== "px") { unit.value = "px"; emit(unit); }
    width.value = String(pair[0]); emit(width);
    height.value = String(pair[1]); emit(height);
    applying = false; refresh();
  }
  function refresh() {
    const [w,h] = current();
    const ok = validSize(w,h);
    readout.textContent = !Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1
      ? tr("Enter a positive width, height and DPI.|चौड़ाई, ऊँचाई और DPI धनात्मक रखें।")
      : ok ? w + " × " + h + " px · " + (w*h/1e6).toFixed(2) + " MP"
      : tr("Too large: |बहुत बड़ा: ") + w + " × " + h + " px · " + (w*h/1e6).toFixed(2) + " MP. " +
        tr("Maximum 8 MP and 8192 px per side. Use Fit below.|अधिकतम 8 MP और हर तरफ़ 8192 px। नीचे सुरक्षित आकार चुनें।");
    box.classList.toggle("size-warning", !ok);
    fix.hidden = ok || !fitSize(w,h);
    return ok;
  }
  select.addEventListener("change", () => {
    if (select.value === "custom") { setExpanded(true); width.focus(); return; }
    const pair = select.value === "reel" ? [1080,1920] : select.value === "portrait" ? [1080,1350] : fitSize(sourceWidth,sourceHeight);
    apply(pair);
    // Presets preserve the entire photo instead of silently cropping it.
    const pad = find("pad"), shouldPad = select.value !== "original";
    if (pad && pad.checked !== shouldPad) { pad.checked = shouldPad; emit(pad); }
  });
  advanced.addEventListener("click", () => { setExpanded(!expanded); });
  fix.addEventListener("click", () => { select.value = "custom"; apply(fitSize(...current())); });
  editor.addEventListener("input", event => {
    if (["w","h","unit","dpi"].includes(event.target.id)) {
      if (!applying) select.value = "custom";
      refresh();
    }
  });
  if (preview) preview.addEventListener("click", event => {
    if (!refresh()) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (fix.hidden) setExpanded(true);
      (fix.hidden ? width : fix).focus();
    }
  }, true);
  // An untouched original that exceeds the encoder limit is fitted automatically.
  const [w,h] = current();
  if (unit.value === "px" && w === sourceWidth && h === sourceHeight && !validSize(w,h)) {
    apply(fitSize(w,h));
  } else if (w !== sourceWidth || h !== sourceHeight) select.value = "custom";
  setExpanded(false); refresh();
}

