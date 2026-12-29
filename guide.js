// Velkomstskærmen, der kommer frem hver gang, siden åbnes, og guiden, der viser knapperne bagefter. Ret teksterne i TRIN. mål: knapper, der lyses op. menu: trinnet vises inde i menuen på telefon.
import { tr, sprog, saetSprog, vedSprog, SPROG } from './sprog.js';
const $ = id => document.getElementById(id), IKON = '<span class="g-i" aria-hidden="true">i</span>';
const TRIN = t => [
  t.stik ? { mål: ['stick'], navn: 'Gå rundt', tekst: 'Skub cirklen i den retning, du vil gå. Træk et andet sted på billedet for at se dig om.' }
    : { mål: ['how'], navn: 'Gå rundt', tekst: 'Brug piletasterne eller W, A, S og D, og træk med musen for at se dig om. Her vælger du, om du vil gå, løbe eller flyve.' },
  { mål: ['skift'], navn: 'Gå, løb eller flyv', tekst: 'Tryk for at skifte. Når du flyver, kommer der knapper frem til op og ned.' },
  { mål: ['go'], navn: 'Vælg et sted', tekst: t.lille ? 'Her står, hvor du er. Tryk for at hoppe til et rum, et tårn eller et udsigtspunkt.' : 'Her står, hvor du er. Tryk på navnet for at se alle steder, eller brug pilene til at gå til det næste.' },
  { mål: ['mini'], navn: 'Kortet', tekst: 'Den blå pil er dig. Tryk på kortet for at vælge et nyt sted.' },
  { mål: t.skyder ? ['cmp', 'knob'] : ['cmp'], hver: true, navn: 'Før og nu', tekst: 'Sammenlign borgen med ruinen i dag. Træk i den hvide skyder for at se mere af den ene eller den anden. Virker udendørs og i hovedtårnet.' },
  { ikon: true, navn: 'Folk med gul kant', tekst: 'Tryk på en person med gul kant for at høre, hvad stedet blev brugt til, hvad vi ved, og hvad der er gæt.' },
  { mål: ['visning'], navn: 'Menu', tekst: t.lille ? 'Resten af knapperne ligger her. Vi åbner menuen og ser på dem.' : 'Her kan du vælge en lettere udgave, hvis billedet hakker, skjule folkene med gul kant og læse mere om styringen.' },
  { mål: ['spilknap'], menu: true, navn: 'Spil', tekst: 'Fem spil for børn fra 4 til 15 år. Find geden, saml mønter, planlæg en flugt, forsvar borgen, eller afslør en falskner.' },
  { mål: ['aarvalg'], menu: true, navn: 'Tre årstal', tekst: 'Se den første borg fra 1313, eller se borgen i 1400-tallet og omkring 1500.' },
  { mål: ['kam'], menu: true, navn: 'Kamera', tekst: 'Til dig, der står på Kalø med telefonen. Borgen bliver lagt oven på det, kameraet ser. Du kan gå frit rundt imens. Din placering bliver på telefonen.' },
  { mål: ['turknap'], menu: true, navn: 'Flyveture', tekst: 'Fem ture, der flyver af sig selv rundt om og ind i borgen. Bare læn dig tilbage.' },
  { mål: ['nat', 'vinter'], menu: true, hver: true, navn: 'Nat og vinter', tekst: 'Tænd faklerne, eller læg sne og is over det hele. Tryk igen for at skifte tilbage.' },
  { mål: t.lille ? ['mu-til', 'mu-fra'] : ['musik'], menu: true, hver: true, navn: 'Musik', tekst: 'Tænd for melodier fra borgens tid. De skifter, når du vælger et andet årstal.' },
  { navn: 'Så er du klar', tekst: 'Guiden ligger i menuen, hvis du vil se den igen. Hold øjnene åbne undervejs. God fornøjelse!' },
];
export function lavGuide({ lille, touch, foer }) {
  const d = $('guide'), kort = $('guide-kort'), huller = $('guide-huller'); let liste = [], n = 0, skift = false, aaben = false;
  const ses = id => { const e = $(id); if (!e || e.closest('[hidden]')) return false; if (lille() && $('vis').contains(e)) return true; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden'; };
  const lav = () => TRIN({ lille: lille(), stik: touch && ses('stick'), skyder: ses('knob') }).map((s, i) => ({ ...s, id: i, mål: s.mål?.filter(ses) })).filter(s => !s.mål || s.mål.length);
  const plads = () => {                                        // kortet lægges, hvor det dækker mindst af det, der forklares
    const s = liste[n], W = innerWidth, H = innerHeight, rs = (s.mål ?? []).map(id => $(id).getBoundingClientRect()); huller.replaceChildren(); const b = rs.length ? { l: Math.min(...rs.map(r => r.left)), t: Math.min(...rs.map(r => r.top)), r: Math.max(...rs.map(r => r.right)), b: Math.max(...rs.map(r => r.bottom)) } : null, felter = s.hver ? rs.map(r => ({ l: r.left, t: r.top, r: r.right, b: r.bottom })) : b ? [b] : [];
    const M = 7, sti = felter.map(q => { const x = q.l - M, y = q.t - M, w = q.r - q.l + 2 * M, h = q.b - q.t + 2 * M, c = Math.min(14, w / 2, h / 2), e = document.createElement('i'); e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${c}px`; huller.append(e); return `M${x + c} ${y}h${w - 2 * c}a${c} ${c} 0 0 1 ${c} ${c}v${h - 2 * c}a${c} ${c} 0 0 1 ${-c} ${c}h${2 * c - w}a${c} ${c} 0 0 1 ${-c} ${-c}v${2 * c - h}a${c} ${c} 0 0 1 ${c} ${-c}z`; });
    $('guide-slor').setAttribute('viewBox', `0 0 ${W} ${H}`); $('guide-sti').setAttribute('d', `M0 0h${W}v${H}h${-W}z` + sti.join('')); const w = kort.offsetWidth, h = kort.offsetHeight, G = 12, kl = (v, a, z) => Math.max(a, Math.min(z, v)); let bedst = [(W - w) / 2, (H - h) / 2];
    if (b) { const mx = (b.l + b.r) / 2 - w / 2, my = (b.t + b.b) / 2 - h / 2; let m = 1e9; for (const [x, y] of [[mx, b.b + M + G], [mx, b.t - M - G - h], [b.r + M + G, my], [b.l - M - G - w, my], [(W - w) / 2, (H - h) / 2], [G, H], [W, H], [mx, H], [G, G], [W, G], [mx, G], [G, my], [W, my]]) { const X = kl(x, G, W - w - G), Y = kl(y, G, H - h - G), daek = felter.reduce((a, q) => a + Math.max(0, Math.min(X + w, q.r + M) - Math.max(X, q.l - M)) * Math.max(0, Math.min(Y + h, q.b + M) - Math.max(Y, q.t - M)), 0); if (daek < m - 1) { m = daek; bedst = [X, Y]; } } }
    kort.style.left = bedst[0] + 'px'; kort.style.top = bedst[1] + 'px';
  };
  const vis = (i, bliv) => {
    n = Math.max(0, Math.min(liste.length - 1, i)); const s = liste[n], iMenu = !!s.menu && lille();
    if (iMenu !== $('vis').open) { skift = true; if (d.open) d.close(); iMenu ? $('vis').showModal() : $('vis').close(); d.showModal(); } else if (!d.open) d.showModal();      // guiden skal ligge over menuen
    if (iMenu) $(s.mål[0]).scrollIntoView({ block: innerHeight < 420 ? 'start' : 'center' }); $('guide-navn').innerHTML = tr(s.navn) + (s.ikon ? ' ' + IKON : ''); $('guide-tekst').textContent = tr(s.tekst); $('guide-tal').textContent = tr('{a} ud af {b}', { a: n + 1, b: liste.length }); $('guide-bar').style.width = (n + 1) / liste.length * 100 + '%';
    $('guide-forrige').disabled = n === 0; $('guide-naeste').textContent = tr(n === liste.length - 1 ? 'Færdig' : 'Næste'); plads(); if (!bliv) $('guide-naeste').focus({ preventScroll: true });
  };
  const luk = () => { aaben = false; if (d.open) d.close(); if ($('vis').open) $('vis').close(); };
  $('guide-naeste').onclick = () => n === liste.length - 1 ? luk() : vis(n + 1); $('guide-forrige').onclick = () => vis(n - 1); $('guide-luk').onclick = luk;
  d.addEventListener('cancel', e => { e.preventDefault(); luk(); }); d.addEventListener('close', () => { if (skift) skift = false; else if (aaben && !d.open) luk(); });
  d.addEventListener('keydown', e => { if (e.key === 'ArrowRight' && n < liste.length - 1) vis(n + 1); else if (e.key === 'ArrowLeft' && n) vis(n - 1); else return; e.preventDefault(); });
  let vent = 0; addEventListener('resize', () => { if (!aaben) return; clearTimeout(vent); vent = setTimeout(() => { if (!aaben) return; const id = liste[n].id; liste = lav(); let k = liste.findIndex(s => s.id >= id); vis(k < 0 ? liste.length - 1 : k); }, 150); });
  const start = () => { foer?.(); if ($('vis').open) $('vis').close(); requestAnimationFrame(() => requestAnimationFrame(() => { liste = lav(); aaben = true; vis(0); })); };
  return { start, tegn: () => { if (aaben) vis(n, true); }, get aaben() { return aaben; } };
}

// velkomstskærmen: sprogvalg, ideen bag siden og derefter guiden. Teksterne står i index.html
export function lavVelkomst({ guide }) {
  const d = $('velkomst'), luk = () => { if (d.open) d.close(); };
  const tegn = () => { $('velk-maeh').textContent = tr('Mæh!'); for (const b of $('velk-sprog').children) b.setAttribute('aria-pressed', b.lang === sprog()); };
  for (const k in SPROG) { const b = document.createElement('button'); b.lang = k; b.textContent = SPROG[k]; b.onclick = () => saetSprog(k, true); $('velk-sprog').append(b); }
  $('velk-guide').onclick = () => { luk(); guide.start(); }; $('velk-luk').onclick = luk; vedSprog(tegn); tegn();
  return { vis() { d.showModal(); $('velk-guide').focus({ preventScroll: true }); d.querySelector('.v-ind').scrollTop = 0; } };
}
