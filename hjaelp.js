// Hjælp, når den skal bruges: ét kort råd ad gangen, ved siden af det, det handler om. Rådet forsvinder, når man har gjort det, og kommer ikke igen.
import { tr } from './sprog.js';
const $ = id => document.getElementById(id), midt = id => { const e = $(id); if (!e || e.closest('[hidden]')) return null; const r = e.getBoundingClientRect(); return r.width > 4 && r.bottom > 0 ? { x: r.left + r.width / 2, y: r.top, b: r.bottom } : null; };
export function lavHjaelp({ store, touch, T, person, fortael }) {
  // naar: hvornår rådet passer. T(): hvad der sker lige nu. t: sekunder, man har været inde i borgen
  const RAAD = [
    { id: 'skyder', naar: s => s.cmp, sted: () => midt('knob'), tekst: () => 'Træk i skyderen' },
    { id: 'op', naar: s => s.flyver && touch, sted: () => midt('loft'), tekst: () => 'Hold for at komme op og ned' },
    { id: 'gaa', gange: 2, naar: s => s.gaar && s.t > .8, sted: () => touch ? midt('stick') : midt('how'), tekst: () => touch ? 'Skub for at gå' : 'Gå med piletasterne' },
    { id: 'kig', naar: s => s.gaar && s.t > 4, sted: () => ({ x: innerWidth / 2, y: innerHeight * .6, fri: true }), tekst: () => 'Træk i billedet for at se dig om' },
    { id: 'person', gange: 3, naar: s => s.gaar && !!person(), sted: () => person(), tekst: () => 'Tryk, og hør om stedet', kl: 'person' },
    { id: 'rundt', senere: true, naar: s => s.gaar && s.t > 9, sted: () => midt('udforsk'), tekst: () => 'Vil du hellere vises rundt?', knap: ['Start', () => fortael()] },
    { id: 'tid', senere: true, naar: s => s.t > 26 && !s.inde, sted: () => midt('tid'), tekst: () => 'Træk for at rejse i tiden' },
    { id: 'sted', senere: true, naar: s => s.t > 60, sted: () => midt('sted'), tekst: () => 'Tryk for at hoppe til et andet sted' },
  ];
  const e = $('tip'); let gjort = new Set(store.get('kalo-hjaelp') ?? []), vist = {}, nu = null, slut = 0, ro = 0;
  const gem = () => store.set('kalo-hjaelp', [...gjort]), luk = t => { nu = null; e.hidden = true; ro = t + 2.2; };
  const plads = () => {
    const p = nu.sted(); if (!p) return false; const w = e.offsetWidth, h = e.offsetHeight, op = !p.fri && p.y - h - 14 < 60, y = p.fri ? p.y : op ? (p.b ?? p.y) + 14 : p.y - h - 14, x = Math.max(12, Math.min(innerWidth - w - 12, p.x - w / 2));
    e.style.left = x + 'px'; e.style.top = Math.min(innerHeight - h - 8, y) + 'px'; e.dataset.pil = p.fri ? '' : op ? 'op' : 'ned'; e.style.setProperty('--px', Math.max(18, Math.min(w - 18, p.x - x)) + 'px'); return true;
  };
  function vis(r, t) {
    nu = r; vist[r.id] = (vist[r.id] ?? 0) + 1; slut = t + (r.id === 'person' ? 14 : 11); const s = document.createElement('span'), x = document.createElement('button'); s.textContent = tr(r.tekst()); x.textContent = '×'; x.ariaLabel = tr('Luk'); x.onclick = () => H.gjort(r.id); e.className = (r.kl ?? '') + (r.senere ? ' senere' : ''); e.replaceChildren(s);
    if (r.knap) { const b = document.createElement('button'); b.className = 'go'; b.textContent = tr(r.knap[0]); b.onclick = () => { H.gjort(r.id); r.knap[1](); }; e.append(b); } e.append(x); e.hidden = false; if (!plads()) { vist[r.id]--; luk(t); ro = t + .5; }
  }
  let sidst = 0; const H = {
    gjort(id) { if (nu?.id === id) luk(sidst); if (gjort.has(id)) return; gjort.add(id); gem(); },
    igen() { gjort = new Set(); vist = {}; gem(); ro = 0; }, get nu() { return nu?.id; },
    tick(t) {
      sidst = t; const s = T(); if (nu) { if (s.stille || t > slut || !nu.naar(s) || !plads()) luk(t); return; }
      if (s.stille || t < ro) return; const r = RAAD.find(r => !gjort.has(r.id) && (vist[r.id] ?? 0) < (r.gange ?? 1) && !(s.spil && r.senere) && r.naar(s)); if (r) vis(r, t);
    },
    tegn() { if (nu) e.firstElementChild.textContent = tr(nu.tekst()); },
  };
  return H;
}
