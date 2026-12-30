// Rammen om spillene: vælg spil, start, gem, stop, kort, højtlæsning og lyd. Selve spillene ligger i spil66.js, spil_andrea.js, spil_flugt.js, spil_belejring.js og spil_falsk.js.
import { tr, tal, sprog } from './sprog.js';
import { spil66 } from './spil66.js';
import { spilAndrea } from './spil_andrea.js';
import { spilFlugt } from './spil_flugt.js';
import { spilBelejring } from './spil_belejring.js';
import { spilFalsk } from './spil_falsk.js';
import { maal } from './maal.js';
import { lavFind } from './spilvej.js';
const $ = id => document.getElementById(id);
export const mk = (t, kl, tekst) => { const e = document.createElement(t); if (kl) e.className = kl; if (tekst !== undefined) e.textContent = tekst; return e; };
export const knap = (tekst, f, kl = 'go') => { const b = mk('button', kl, tekst); b.type = 'button'; b.onclick = f; return b; };
export const l = (s, kl = '') => mk('p', 'l ' + kl, s), fakta = s => mk('p', 'fakta', s), h3 = s => mk('h3', '', s), raekke = (...k) => { const r = mk('div', 'valg'); r.append(...k.filter(Boolean)); return r; };
export const liste = (a, kl = 'l') => { const u = mk('ul'); a.forEach(t => u.append(mk('li', kl, t))); return u; };

export function lavSpil(A) {
  const d = $('spil'), ind = $('spil-ind'), bar = $('spilbar'), g = A.gruppe; let nu = null, S = null, side = null, gemtAar = 0, varSlut = false, slukFyr = null, lydk = null;
  const C = {                                                 // det, et spil får at arbejde med
    A, g, get S() { return S; }, get igang() { return !!nu; }, get aabent() { return d.open; }, ude: () => S.sted === 'ude', hjemme: () => !!S && S.sted !== 'ude',
    gem: () => { if (S.slut && !varSlut) { varSlut = true; maal('spil-' + nu.id + '-gennemfoert', 'Spil: ' + nu.navn + ', gennemført'); } A.store.set('kalo-spil-' + nu.id, S); }, tegn: () => A.tegn(), bar: () => tegnBar(), vis: f => vis(f), luk: () => luk(), kort: (...a) => kort(...a), stop: () => stop(), gaa: n => A.gaa(typeof n === 'string' ? A.sted(n) : n), ind,
    pling(toner = [988, 1319], type = 'triangle') { if (S && S.lyd === false) return; try { lydk ??= new (window.AudioContext || window.webkitAudioContext)(); lydk.resume(); toner.forEach((f, i) => { const o = lydk.createOscillator(), v = lydk.createGain(), t = lydk.currentTime + i * .09; o.type = type; o.frequency.value = f; v.gain.setValueAtTime(.18, t); v.gain.exponentialRampToValueAtTime(.001, t + .45); o.connect(v).connect(lydk.destination); o.start(t); o.stop(t + .5); }); } catch { /* uden lyd */ } },
    maeh() { if (S && S.lyd === false) return; try { lydk ??= new (window.AudioContext || window.webkitAudioContext)(); lydk.resume(); const o = lydk.createOscillator(), v = lydk.createGain(), m = lydk.createOscillator(), mg = lydk.createGain(), b = lydk.createBiquadFilter(), t = lydk.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(430, t); o.frequency.linearRampToValueAtTime(330, t + .9); m.frequency.value = 9; mg.gain.value = 38; m.connect(mg).connect(o.frequency); b.type = 'bandpass'; b.frequency.value = 1050; b.Q.value = 1.4; v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(.3, t + .08); v.gain.setValueAtTime(.26, t + .6); v.gain.exponentialRampToValueAtTime(.001, t + .95); o.connect(b).connect(v).connect(lydk.destination); o.start(t); m.start(t); o.stop(t + 1); m.stop(t + 1); } catch { /* uden lyd */ } },
    fest() { $('fyr').hidden = false; slukFyr?.(); slukFyr = A.fyr($('fyr')); setTimeout(slukFest, 9000); }, laes: () => laes(),
    lydknap: () => { const b = knap(tr(S.lyd ? 'Lyd: til' : 'Lyd: fra'), () => { S.lyd = !S.lyd; C.gem(); b.textContent = tr(S.lyd ? 'Lyd: til' : 'Lyd: fra'); C.pling(); }, 'tool'); return b; },
    fokus: e => { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); },
  };
  const find = C.vej = lavFind(C); C.find = o => find.find(o);
  const slukFest = () => { slukFyr?.(); slukFyr = null; $('fyr').hidden = true; };
  const SPIL = [spilAndrea, spil66, spilFlugt, spilBelejring, spilFalsk].map(f => f(C));
  // ---------- kort
  const tavs = () => { try { speechSynthesis.cancel(); } catch { /* uden tale */ } };
  function laes() { if (!('speechSynthesis' in window)) return; tavs(); const u = new SpeechSynthesisUtterance([$('spil-navn'), ...ind.querySelectorAll('.l')].map(e => e.textContent).join('. ')); u.lang = { da: 'da-DK', de: 'de-DE', fr: 'fr-FR', en: 'en-GB' }[sprog()]; const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith(sprog())); if (v) u.voice = v; u.rate = .92; speechSynthesis.speak(u); }
  function kort(titel, ...dele) {                              // overskrift og indhold. Tekst med klassen "l" kan læses højt
    tavs(); const h = mk('header'), t = mk('h2', '', titel); t.id = 'spil-navn'; h.append(t); if ('speechSynthesis' in window) { const b = knap('', () => speechSynthesis.speaking ? tavs() : laes(), 'tool laes'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16 9c2 2 2 4 0 6M19 6c4 4 4 8 0 12"/></svg>'; b.setAttribute('aria-label', tr('Læs højt')); b.append(mk('span', '', tr('Læs højt'))); h.append(b); }
    ind.replaceChildren(h, ...dele.flat().filter(Boolean)); d.scrollTop = 0;
  }
  const luk = () => { tavs(); side = null; if (d.open) d.close(); }, vis = f => { side = f; f(); if (!d.open) { A.stopTaster(); d.showModal(); } tegnBar(); const b = ind.querySelector('.go,.svar'); b?.focus({ preventScroll: true }); if (document.activeElement === b) b?.classList.add('stille'); if (nu?.taler) laes(); };
  const hent = s => { const o = A.store.get('kalo-spil-' + s.id); return o?.v === s.v ? o : null; };
  function vaelg() {                                           // spillekassen
    const r = mk('div', 'spilliste'); for (const s of SPIL) { const o = hent(s), b = mk('button', 'spilkort'); b.type = 'button'; b.append(mk('i', '', tr(s.alder)), mk('b', '', tr(s.navn)), mk('span', '', tr(s.kort))); if (o) b.append(mk('small', '', o.slut ? tr('Gennemført') : tr('I gang'))); b.onclick = () => { maal('spil-' + s.id + '-set', 'Spil: ' + s.navn + ', åbnet'); vis(() => forside(s)); }; r.append(b); }
    kort(tr('Vælg et spil'), r, fakta(tr('Spillene gemmer kun på denne telefon eller computer.')), raekke(knap(tr('Luk'), luk, 'tool')));
  }
  function forside(s) {
    const o = hent(s), felter = [], nyt = sted => { A.saetHvor(sted); const n = { v: s.v, sted, lyd: true, slut: false, ...s.ny() }; for (const f of felter) n[f.id] = f.e.value.trim(); begynd(s, n); if (sted !== 'ude') C.gaa('Broen'); s.intro(); };
    const felt = (s.felter ?? []).map(([id, t]) => { const e = mk('input'); e.maxLength = 24; e.value = o?.[id] ?? ''; e.autocomplete = 'off'; e.id = 'spil-' + id; felter.push({ id, e }); const lab = mk('label', 'hold', tr(t)); lab.append(e); return lab; });
    kort(tr(s.navn), l(tr(s.om)), fakta(tr(s.alder) + ' · ' + tr(s.tid)), o ? [raekke(knap(o.slut ? tr('Se resultatet') : tr('Fortsæt spillet'), () => { begynd(s, o); s.videre(); tegnBar(); })), mk('hr'), h3(o.slut ? tr('Spil igen') : tr('Eller start forfra'))] : null, felt, ...(A.hvor() ? [raekke(knap(tr('Start spillet'), () => nyt(A.hvor())), knap(tr(A.hvor() === 'ude' ? 'Vi er hjemme eller i skole' : 'Vi er på Kalø'), () => nyt(A.hvor() === 'ude' ? 'hjemme' : 'ude'), 'svar'))] : [l(tr('Hvor er I lige nu?'), 'fed'), raekke(knap(tr('Vi er på Kalø'), () => nyt('ude')), knap(tr('Vi er hjemme eller i skole'), () => nyt('hjemme')))]), raekke(knap(tr('Alle spil'), () => vis(vaelg), 'tool')));
  }
  function pause() { const s = nu; kort(tr('Vil I stoppe?'), l(tr('Spillet bliver gemt, så I kan fortsætte en anden gang.')), raekke(knap(tr('Spil videre'), luk), knap(tr('Gem og stop'), stop, 'svar')), raekke(knap(tr('Slet spillet, og stop'), () => vis(slet), 'tool'), C.lydknap())); }
  function slet() { kort(tr('Slet spillet?'), l(tr('Så begynder I forfra næste gang.')), raekke(knap(tr('Nej, gå tilbage'), () => vis(pause)), knap(tr('Ja, slet'), () => { const id = nu.id; stop(); A.store.set('kalo-spil-' + id, null); }, 'svar'))); }
  // ---------- start, fortsæt og stop
  function begynd(s, o) { varSlut = !!o.slut; if (!o.slut) { maal('spil-' + s.id + '-startet', 'Spil: ' + s.navn + ', startet'); maal('spil-sted-' + (o.sted === 'ude' ? 'kaloe' : 'hjemme'), 'Spil: ' + (o.sted === 'ude' ? 'på Kalø' : 'hjemme eller i skole')); } gemtAar = A.aar(); nu = s; S = o; document.body.classList.add('spiller'); document.body.dataset.spil = s.id; document.body.classList.toggle('hjemmespil', C.hjemme()); A.begynd(s.aar); C.gem(); s.begynd?.(); knapTekst(); tegnBar(); }
  function stop() { if (!nu) return; const s = nu; find.slip(); C.gem(); s.stop?.(); nu = null; S = null; luk(); slukFest(); document.body.classList.remove('spiller', 'hjemmespil'); delete document.body.dataset.spil; A.stoppet(gemtAar); knapTekst(); tegnBar(); }
  const knapTekst = () => { $('spilknap').lastElementChild.textContent = tr(nu ? 'Stop spil' : 'Spil'); $('spilknap').setAttribute('aria-pressed', !!nu); };
  function tegnBar() {                                         // s.bar(): { point, status, knap: [tekst, funktion], bog }
    bar.hidden = !nu; if (!nu) return; const b = { ...nu.bar(), ...find.bar() }, k = $('spil-nu'); if (!find.maal && find.besked) b.status = find.besked; $('spil-antal').textContent = b.point ?? ''; $('spil-antal').hidden = b.point === undefined; $('spil-antal').className = b.tegn ?? 'moent'; $('spil-antal').setAttribute('aria-label', b.navn ?? b.point ?? ''); $('spil-status').textContent = b.status ?? ''; k.hidden = !b.knap; if (b.knap) { k.textContent = b.knap[0]; k.onclick = b.knap[1]; } $('spil-bog').hidden = !b.bog; if (b.bog) { $('spil-bog').lastElementChild.textContent = tr(b.bog[0]); $('spil-bog').setAttribute('aria-label', tr(b.bog[0])); $('spil-bog').onclick = () => vis(b.bog[1]); } bar.classList.toggle('jagt', !!b.status);
  }
  C.hop = () => { bar.classList.remove('hop'); void bar.offsetWidth; bar.classList.add('hop'); };
  $('spilknap').onclick = () => vis(nu ? pause : vaelg); $('spil-stop').onclick = () => vis(pause); d.addEventListener('close', () => { tavs(); side = null; }); d.addEventListener('click', e => { if (e.target === d) luk(); });
  return {
    g, C, vaelg: () => vis(vaelg), start: id => { const s = SPIL.find(s => s.id === id); s ? vis(() => forside(s)) : vis(vaelg); }, get igang() { return !!nu; }, get S() { return S; }, get nu() { return nu; }, SPIL, stop,
    tekst: () => { knapTekst(); tegnBar(); if (d.open && side) side(); },
    ramt: (x, y, tol, kun) => !!nu?.ramt?.(x, y, tol, kun), get egenGed() { return !!nu?.egenGed; },
    tick: (t, me) => { if (!nu) return; find.tick(t); nu?.tick?.(t, me); },
    laast: () => !!nu && !S.slut && C.hjemme(), sig: t => find.sig(t),       // hjemme skal man selv gå: ingen hop, flyvning eller udsigtspunkter
  };
}
