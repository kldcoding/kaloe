// Åbningen: titlen, sprogvalget og de tre indgange. Ligger i sin egen fil, så den virker, mens borgen bliver hentet. Vælger man en indgang før tid, går den ind, så snart borgen er klar.
import { tr, sprog, saetSprog, vedSprog, SPROG } from './sprog.js';
import { maal } from './maal.js';
const $ = id => document.getElementById(id), d = $('start'), DOERE = { kaloe: 'doer-kaloe', hjemme: 'doer-hjemme', spil: 'doer-spil' };
const VAEGT = { kode: .14, lys: .5, billeder: .28, byg: .08 }, nu = { kode: 0, lys: 0, billeder: 0, byg: 0 }; let valg = null, ind = null, fejl = false;
const tekst = () => { $('hent-tekst').textContent = tr(fejl ? 'Borgen kunne ikke hentes. Tjek forbindelsen, og genindlæs siden.' : valg ? 'Vi går ind, så snart borgen er hentet' : 'Henter borgen'); };
for (const k in SPROG) { const b = document.createElement('button'); b.lang = k; b.textContent = k.toUpperCase(); b.ariaLabel = SPROG[k]; b.onclick = () => saetSprog(k, true); $('start-sprog').append(b); }
const tegn = () => { for (const b of $('start-sprog').children) b.setAttribute('aria-pressed', b.lang === sprog()); tekst(); }; vedSprog(tegn); tegn();
for (const k in DOERE) $(DOERE[k]).onclick = () => { if (ind) return ind(k); valg = k; for (const q in DOERE) $(DOERE[q]).classList.toggle('venter', q === k); tekst(); };
$('start-om').onclick = () => { $('side').showModal(); $('side').scrollTop = 0; }; $('side-luk').onclick = () => $('side').close();
export const aabning = {
  frem(del, v) { nu[del] = Math.max(nu[del], v); let s = 0; for (const k in nu) s += nu[k] * VAEGT[k]; $('hentning').querySelector('b').style.width = Math.max(3, s * 100) + '%'; },
  fejl() { if (!fejl) maal('fejl-indlaesning', 'Fejl: borgen kunne ikke hentes'); fejl = true; tekst(); },
  klar(f) { ind = f; const s = performance.now() / 1000; maal('hentet', 'Borgen er hentet'); maal('hentet-' + (s < 5 ? '1-under-5s' : s < 10 ? '2-5-10s' : s < 20 ? '3-10-20s' : s < 40 ? '4-20-40s' : '5-over-40s'), 'Ventetid: ' + (s < 5 ? 'under 5 sekunder' : s < 10 ? '5-10 sekunder' : s < 20 ? '10-20 sekunder' : s < 40 ? '20-40 sekunder' : 'over 40 sekunder')); maal('sprog-' + sprog(), 'Sprog: ' + SPROG[sprog()]); d.classList.add('klar'); if (valg) { const k = valg; valg = null; for (const q in DOERE) $(DOERE[q]).classList.remove('venter'); f(k); } },
  luk() { d.classList.add('ud', 'klar'); document.body.classList.remove('aabner'); setTimeout(() => { if (d.classList.contains('ud')) d.hidden = true; }, 500); }, vis() { d.hidden = false; void d.offsetWidth; d.classList.remove('ud'); document.body.classList.add('aabner'); },
};
addEventListener('error', e => { if (!ind && e.message) aabning.fejl(); }); addEventListener('unhandledrejection', () => { if (!ind) aabning.fejl(); });
