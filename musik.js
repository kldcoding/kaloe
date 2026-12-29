// Musik fra tiden. Hvert stykke er en mp3-fil i mappen musik og hentes først, når musikken bliver tændt.
// Melodierne er 500-700 år gamle, og indspilningen er lavet til siden af frie lydoptagelser (CC0). Alt må bruges frit.
import { tr, vedSprog } from './sprog.js';
const $ = id => document.getElementById(id);
export const STYKKER = {
  droemde: ['Drømde mik en drøm i nat', 'Dansk, nedskrevet med runer omkring år 1300'],
  estampie: ['La quinte estampie real', 'Fransk hofmusik, omkring år 1300'],
  lamento: ['Lamento di Tristano', 'Italiensk, 1300-tallet'],
  stella: ['Stella splendens', 'Pilgrimssang fra Montserrat i Spanien, 1399'],
  spring: ['Ich spring an diesem Ringe', 'Tysk dansevise, omkring 1452'],
  innsbruck: ['Innsbruck, ich muss dich lassen', 'Heinrich Isaac, omkring 1485'],
};
// hvad der spilles i de tre årstal. Ingen stykker er yngre end det årstal, der vises
const LISTE = { 1313: ['droemde', 'estampie'], 1400: ['droemde', 'lamento', 'stella', 'estampie'], 1500: ['spring', 'innsbruck', 'droemde', 'stella'] };
const STYRKE = .6, PAUSE = 3500;

export function lavMusik({ store, aar }) {
  let til = false, nu = '', nr = 0, a = null, ur = 0, ton = 0, fejl = false, venter = false;
  const liste = () => LISTE[aar()];
  function tegn() {
    const k = $('musik'); k.setAttribute('aria-pressed', til); k.title = tr(til ? 'Slå musikken fra' : 'Slå musikken til');
    $('mu-til').setAttribute('aria-pressed', til); $('mu-fra').setAttribute('aria-pressed', !til); $('mu-naeste').hidden = !til || fejl;
    $('mu-nu').textContent = fejl ? tr('Musikken kunne ikke hentes. Prøv igen om lidt.') : til && nu ? `${STYKKER[nu][0]}. ${tr(STYKKER[nu][1])}` : tr('Melodier fra borgens tid, spillet på harpe, fløjte, fiddel, psalter og tromme.');
  }
  function ton_(maal, ms, saa) {                                  // toner lyden op eller ned. iPhone styrer selv lydstyrken og springer det over
    clearInterval(ton); const fra = a.volume, t0 = performance.now();
    ton = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / ms); a.volume = fra + (maal - fra) * u; if (u === 1) { clearInterval(ton); saa?.(); } }, 40);
  }
  function lyd() {
    if (a) return; a = new Audio(); a.preload = 'auto';
    a.onended = () => { ur = setTimeout(() => { nr++; spil(); }, PAUSE); };
    a.onerror = () => { if (!til || !a.getAttribute('src')) return; fejl = true; til = false; tegn(); };
  }
  function spil() {
    if (!til) return; lyd(); clearTimeout(ur); clearInterval(ton); const l = liste(); nu = l[nr % l.length]; a.src = `./musik/${nu}.mp3`; a.volume = STYRKE; tegn(); start();
  }
  function start() {
    a.play().then(() => { venter = false; }).catch(e => { if (e.name === 'NotAllowedError') vent(); });
  }
  function vent() {                                              // browsere spiller først efter et tryk
    if (venter) return; venter = true;
    const f = () => { removeEventListener('pointerup', f, true); removeEventListener('keyup', f, true); venter = false; if (til && a.paused) start(); };
    addEventListener('pointerup', f, true); addEventListener('keyup', f, true);
  }
  function saet(v, gem = true) {
    if (v === til) return; til = v; fejl = false; if (gem) store.set('kalo-musik', v); clearTimeout(ur);
    if (!v) { if (a) ton_(0, 500, () => a.pause()); tegn(); return; }
    if (a && nu && liste().includes(nu) && !a.ended && a.currentTime > 0) { a.volume = 0; start(); ton_(STYRKE, 700); tegn(); } else spil();
  }
  $('musik').onclick = $('mu-til').onclick = $('mu-fra').onclick = e => saet(e.currentTarget.id === 'musik' ? !til : e.currentTarget.id === 'mu-til');
  $('mu-naeste').onclick = () => { nr++; spil(); };
  document.addEventListener('visibilitychange', () => { if (!a || !til || window.kalo?.vr?.aktiv) return; if (document.hidden) { clearTimeout(ur); a.pause(); } else if (a.ended) { nr++; spil(); } else start(); });
  vedSprog(tegn); tegn(); if (store.get('kalo-musik')) saet(true, false);
  return {
    saet, skift: () => saet(!til), get til() { return til; }, get nu() { return nu; }, get lyd() { return a; },
    nytAar() { const l = liste(); if (l.includes(nu)) { nr = l.indexOf(nu); return; } nr = 0; if (til) { clearTimeout(ur); ton_(0, 900, spil); } else nu = ''; },
  };
}
