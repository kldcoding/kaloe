// Sprog. Dansk er kilden: den danske tekst er selv nøglen i sprog/de.json, fr.json og en.json. Mangler en oversættelse, vises den danske tekst.
// Startsproget vælges i index.html: ?sprog=de i adressen, ellers sidste valg, ellers browserens sprog.
export const SPROG = { da: 'Dansk', de: 'Deutsch', fr: 'Français', en: 'English' };
const filer = { da: {} }, lyttere = [], INDI = new Set(['CITE', 'BR', 'B']), SPRING = new Set(['SCRIPT', 'STYLE', 'SELECT', 'CANVAS']);
let valgt = 'da', ord = {};
export const mangler = new Set(), sprog = () => valgt, vedSprog = f => { lyttere.push(f); };
export function tr(s, felter, stille) {
  let v = s; if (valgt !== 'da' && s) { v = ord[s]; if (v === undefined) { if (!stille) mangler.add(s); v = s; } }
  return felter ? v.replace(/\{(\w)\}/g, (_, k) => felter[k]) : v;
}
// Vilfred Friborg Hansens navn og hans bog bliver til links alle steder, også i oversættelserne
const NY = 'target="_blank" rel="noopener"'; export const medLinks = h => h.replace(/Vilfred Friborg Hansen/g, `<a href="http://friborghansen.dk/" ${NY}>$&</a>`).replace(/(<cite>)?Kalø, slottet og godset i 700 år(<\/cite>)?/g, `<a href="https://boggalleriet.dk/shop/kaloe-slottet-og-19318p.html" ${NY}>$&</a>`);
export const tal = (n, d = 0) => n.toLocaleString(valgt, { minimumFractionDigits: d, maximumFractionDigits: d });
// den faste tekst i siden samles én gang, før app.js rører den, og skrives igen ved hvert skift
const faste = [];
(function saml(e) {
  if (SPRING.has(e.tagName) || e.id === 'hent-tekst') return;
  for (const a of ['aria-label', 'title']) { const s = e.getAttribute(a); if (s) faste.push(() => e.setAttribute(a, tr(s))); }
  if (e.tagName.toLowerCase() === 'svg') return;
  const tekst = [...e.childNodes].filter(n => n.nodeType === 3 && /\p{L}/u.test(n.data));
  if (tekst.length && e.children.length && [...e.children].every(k => INDI.has(k.tagName))) { const s = e.innerHTML.trim(); faste.push(() => { e.innerHTML = medLinks(tr(s)); }); return; }
  for (const n of tekst) { const [, a, s, b] = n.data.match(/^(\s*)([^]*?)(\s*)$/); faste.push(() => { const v = tr(s); n.data = v && a + v + b; }); }
  for (const k of e.children) saml(k);
})(document.body);
let nr = 0;
export async function saetSprog(k, gem) {
  if (!SPROG[k]) k = 'da'; const min = ++nr;
  try { filer[k] ??= await (await fetch(`./sprog/${k}.json`)).json(); } catch { k = 'da'; }
  if (min !== nr) return; valgt = k; ord = filer[k]; document.documentElement.lang = k; if (gem) try { localStorage.setItem('kalo-sprog', JSON.stringify(k)); } catch { /* uden lager */ }
  faste.forEach(f => f()); lyttere.forEach(f => f());
}
const vaelger = document.getElementById('sprog'); let mus = false; vaelger.onpointerdown = () => { mus = true; }; vaelger.onkeydown = () => { mus = false; };
vaelger.onchange = () => { saetSprog(vaelger.value, true); if (mus) vaelger.blur(); };
vedSprog(() => { vaelger.value = valgt; });
await saetSprog(window.kaloSprog);
