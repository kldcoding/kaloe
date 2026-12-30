// Gem siden på telefonen, så den virker på Kalø uden net. filer.json er listen over alt, der skal med (laves af vaerktoej/filer.py). sw.js svarer fra gemmet, når nettet mangler.
import { tr } from './sprog.js';
import { maal } from './maal.js';
const $ = id => document.getElementById(id), GEM = 'kalo';
export function lavOffline({ store }) {
  const k = $('hent-ned'), s = $('hent-status'), kan = 'serviceWorker' in navigator && 'caches' in window && isSecureContext && self === top; let i = false; if (!kan) return { tegn() {} };
  k.hidden = !matchMedia('(pointer:coarse)').matches; const sig = t => { s.hidden = !t; s.textContent = t; }, tegn = () => { if (!i) sig(store.get('kalo-gemt') ? tr('Siden er gemt på telefonen og virker uden net.') : ''); }; tegn();
  if (store.get('kalo-gemt')) navigator.serviceWorker.register('sw.js').catch(() => {});
  k.onclick = async () => {
    if (i) return; i = true; k.disabled = true;
    try {
      const l = await (await fetch('filer.json', { cache: 'no-store' })).json(), ialt = l.reduce((a, f) => a + f[1], 0), c = await caches.open(GEM); let n = 0; const vis = () => sig(tr('Gemmer: {a} af {b} MB', { a: Math.round(n / 1e6), b: Math.round(ialt / 1e6) })); vis();
      const koe = [...l]; await Promise.all(Array.from({ length: 5 }, async () => { for (let f; f = koe.shift();) { const r = await fetch(f[0]); if (!r.ok) throw new Error(f[0]); await c.put(f[0], r); n += f[1]; vis(); } }));
      await navigator.serviceWorker.register('sw.js'); navigator.storage?.persist?.(); store.set('kalo-gemt', true); maal('uden-net-gemt', 'Uden net: siden blev gemt'); i = false; tegn();
    } catch (e) { console.warn('gem', e); i = false; sig(tr('Siden kunne ikke gemmes. Prøv igen, når forbindelsen er bedre.')); } k.disabled = false;
  };
  return { tegn };
}
