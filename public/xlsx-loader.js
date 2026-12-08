// Loads SheetJS on demand, only when someone exports. Pinned version from cdnjs.
let pending = null;
export function loadXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  pending ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    s.crossOrigin = "anonymous"; s.referrerPolicy = "no-referrer";
    s.onload = () => (window.XLSX ? resolve(window.XLSX) : reject(new Error("xlsx_missing")));
    s.onerror = () => { pending = null; reject(new Error("xlsx_load_failed")); };
    document.head.append(s);
  });
  return pending;
}
