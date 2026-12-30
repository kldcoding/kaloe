// Den fortalte rundtur: fem af borgens folk fortæller, og kameraet flyver selv fra den ene til den næste. Tekst og tider ligger i tale/tale.json, stemmerne i tale/<sprog>/. Kan stemmen ikke afspilles, kører underteksterne videre alene.
import { tr, sprog, vedSprog } from './sprog.js';
import { maal } from './maal.js';
const $ = id => document.getElementById(id), HVEM = ['Broen', 'Smedjen', 'Bageriet', 'Den store sal', 'Udkigsposten'];
export function lavRundtur({ store, plads, rejs, begynd, slut, musik }) {
  let data = null, n = 0, t = 0, igang = false, spiller = false, fremme = false, lyd = store.get('kalo-stemme') ?? true, a = null, talt = false, vist = '', gammel = '';
  const L = () => data[sprog()] ?? data.da, S = () => L()[n];
  const lydfil = () => { const s = `./tale/${sprog()}/${n + 1}.mp3`; if (a.dataset.s !== s) { a.dataset.s = s; a.src = s; } };
  const tal = () => { if (!igang || !fremme || !spiller || !lyd) return; lydfil(); if (Math.abs(a.currentTime - t) > .6) try { a.currentTime = t; } catch { /* ikke hentet endnu */ } a.play().then(() => { talt = true; }, () => { talt = false; }); }, ti = () => { a?.pause(); talt = false; };
  function tegn() {
    if (!igang) return; $('fort-navn').textContent = S().navn; $('fort-tal').textContent = tr('{a} af {b}', { a: n + 1, b: HVEM.length }); $('fort-pause').textContent = tr(spiller ? 'Pause' : 'Fortsæt'); $('fort-lyd').textContent = tr(lyd ? 'Stemme: til' : 'Stemme: fra'); $('fort-lyd').setAttribute('aria-pressed', lyd); $('fort-naeste').hidden = n === HVEM.length - 1; vist = '';
  }
  function hen(i) { n = i; t = 0; fremme = false; ti(); if (lyd) lydfil(); $('fort-tekst').textContent = ''; tegn(); rejs(plads(HVEM[n]), () => { fremme = true; maal('rundtur-del-' + (n + 1), 'Rundtur: nåede til del ' + (n + 1) + ' af 5'); tal(); }); }
  function stop(faerdig) { if (!igang) return; igang = false; ti(); $('fortael').hidden = true; document.body.classList.remove('fortaeller'); musik(1); if (faerdig) maal('rundtur-hele', 'Rundtur: hørt til ende'); slut(faerdig); }
  async function start() {
    if (igang) return; if (!a) { a = new Audio(); a.preload = 'auto'; a.onerror = () => { talt = false; }; } a.src = a.dataset.s = `./tale/${sprog()}/1.mp3`; a.muted = true; a.play().then(() => { if (!talt) a.pause(); a.muted = false; }, () => { a.muted = false; });      // iPhone tillader kun lyd, der begynder i selve trykket
    try { data ??= await (await fetch('./tale/tale.json')).json(); } catch { return; } await begynd(); igang = true; spiller = true; gammel = sprog(); $('fortael').hidden = false; document.body.classList.add('fortaeller'); musik(.2); hen(0);
  }
  $('fort-pause').onclick = () => { spiller = !spiller; spiller ? tal() : ti(); tegn(); }; $('fort-lyd').onclick = () => { lyd = !lyd; store.set('kalo-stemme', lyd); lyd ? tal() : ti(); tegn(); }; $('fort-naeste').onclick = () => { spiller = true; hen(n + 1); }; $('fort-stop').onclick = () => stop(false);
  document.addEventListener('visibilitychange', () => { if (igang && document.hidden && spiller) { spiller = false; ti(); tegn(); } }); vedSprog(() => { if (igang && gammel !== sprog()) { gammel = sprog(); t = 0; ti(); tegn(); tal(); } });
  return {
    start, stop, get igang() { return igang; }, get n() { return n; },
    tick(dt) {
      if (!igang || !fremme || !spiller) return; const s = S(); t = talt && !a.paused && a.currentTime > 0 ? a.currentTime : t + dt; let i = s.tid.findLastIndex(q => q <= t + .1); i = Math.max(0, i);
      if (vist !== n + '/' + i) { vist = n + '/' + i; $('fort-tekst').textContent = s.linjer[i]; } $('fort-bar').firstElementChild.style.width = Math.min(100, t / s.slut * 100) + '%'; if (t > s.slut + .5) { n < HVEM.length - 1 ? hen(n + 1) : stop(true); }
    },
  };
}
