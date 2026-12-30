// Besøgstal med GoatCounter (kaloeslot.goatcounter.com): uden cookies, og kun de navne, der står i denne fil og i kald til maal(). Alt, hvad gæsterne selv skriver, bliver på deres egen telefon.
// Hver ting tælles højst én gang pr. indlæsning, så tallet svarer til, hvor mange der har brugt den. Vil du ikke tælles med selv, så åbn https://kaloeslot.dk/?tael=nej (og ?tael=ja for at fortryde).
const KODE = 'kaloeslot', skole = location.pathname.includes('/skole'), q = new URLSearchParams(location.search).get('tael'); let nej = false;
try { if (q === 'nej') localStorage.setItem('kalo-tael', 'nej'); if (q === 'ja') localStorage.removeItem('kalo-tael'); nej = localStorage.getItem('kalo-tael') === 'nej'; } catch { /* uden lager */ }
const til = location.hostname === 'kaloeslot.dk' && !nej, koe = [], sendt = new Set(); let sidst = 0, ur = 0, doed = false;
if (q && location.hostname === 'kaloeslot.dk') setTimeout(() => alert(nej ? 'Dine besøg bliver ikke talt med på denne enhed.' : 'Dine besøg bliver talt med igen.'), 300);
function toem() {                                              // højst tre om sekundet, for GoatCounter afviser flere
  clearTimeout(ur); ur = 0; if (!koe.length || doed || !window.goatcounter?.count) return; const v = sidst + 340 - Date.now(); if (v > 0) { ur = setTimeout(toem, v); return; }
  sidst = Date.now(); try { window.goatcounter.count(koe.shift()); } catch { /* tælleren må aldrig stoppe siden */ } if (koe.length) ur = setTimeout(toem, 350);
}
const ind = o => { if (!til || doed) return; koe.push(o); toem(); };
export function maal(navn, titel) { if (sendt.has(navn)) return; sendt.add(navn); if (window.kaloMaalt) window.kaloMaalt.push(navn); ind({ path: navn, title: titel ?? navn, event: true }); }
if (til) { window.goatcounter = { no_onload: true, endpoint: `https://${KODE}.goatcounter.com/count` }; const s = document.createElement('script'); s.async = true; s.src = 'https://gc.zgo.at/count.v5.js'; s.crossOrigin = 'anonymous'; s.integrity = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';      // en fast udgave, som browseren kontrollerer, så ingen kan ændre den undervejs
  s.onload = toem; s.onerror = () => { doed = true; koe.length = 0; }; document.head.append(s); }
ind(skole ? { path: '/skole', title: 'Til skoler' } : { path: '/', title: 'Kalø Slot' });

// ---------- knapper: id i index.html og det navn, den får i statistikken ----------
const KNAP = {
  'doer-kaloe': ['indgang-kaloe', 'Forside: Jeg er på Kalø'], 'doer-hjemme': ['indgang-hjemme', 'Forside: Jeg er hjemme'], 'doer-spil': ['indgang-spil', 'Forside: Vi vil spille'], 'drone-pause': ['forside-stop-drone', 'Forside: Stop dronen'], 'start-om': ['om-siden', 'Om siden'], 'side-knap': ['om-siden', 'Om siden'],
  udforsk: ['menu-udforsk', 'Menu: Udforsk'], spilknap: ['menu-spil', 'Menu: Spil'], kam: ['menu-kamera', 'Menu: Kamera'], visning: ['menu-mere', 'Menu: Mere'], sted: ['stednavn', 'Stednavnet øverst'],
  cmp: ['foer-og-nu', 'Før og nu'], del: ['del-knap', 'Del-knappen'], udloes: ['kamera-udloeser', 'Kamera: udløseren'], again: ['kamera-ret-ind', 'Kamera: Ret ind'], fri: ['kamera-gaa-frit', 'Kamera: Gå frit til eller fra'], 'kaloe-start': ['kamera-aabn', 'Kamera: Åbn kameraet'], 'hent-ned': ['uden-net-tryk', 'Uden net: trykket'],
  gaa: ['bevaeg-gaa', 'Bevægelse: Gå'], lob: ['bevaeg-loeb', 'Bevægelse: Løb'], flyv: ['bevaeg-flyv', 'Bevægelse: Flyv'], skift: ['bevaeg-skift', 'Bevægelse: skift på telefon'], mere: ['laes-mere', 'Læs mere ved en person'],
  ved: ['hvad-er-gaet', 'Hvad er gæt?'], 'skilt-ved': ['hvad-er-gaet', 'Hvad er gæt?'], 'ved-mere': ['hvad-bygger-det-paa', 'Hvad bygger det på?'], nat: ['nat', 'Nat'], vinter: ['vinter', 'Vinter'], musik: ['musik', 'Musik'], 'mu-naeste': ['musik-naeste', 'Musik: næste stykke'], 'hjaelp-igen': ['hjaelp-igen', 'Vis hjælpen igen'], 'til-start': ['til-forsiden', 'Til forsiden'],
  'kv-fuld': ['kvalitet-fuld', 'Kvalitet: Fuld'], 'kv-let': ['kvalitet-let', 'Kvalitet: Let'], 'hint-ja': ['kvalitet-let-forslag', 'Hakker billedet: skift til let'], 'ov-klods': ['klodsmodel', 'Klodsmodel'], 'liv-fra': ['folk-stille', 'Folk og dyr: Stille'], 'is-fra': ['fortaellere-skjul', 'Folk, der fortæller: Skjul'],
  turknap: ['flyveture', 'Flyveture: åbnet'], 'fort-naeste': ['rundtur-naeste', 'Rundtur: Næste'], 'fort-pause': ['rundtur-pause', 'Rundtur: Pause'], 'fort-lyd': ['rundtur-stemme', 'Rundtur: stemme til eller fra'],
  'foto-del': ['foto-del', 'Foto: Del billedet'], 'foto-gem': ['foto-gem', 'Foto: Gem billedet'], 'foto-link': ['foto-link', 'Foto: Kopiér link'],
};
document.addEventListener('click', e => {
  const b = e.target.closest?.('button,a,svg.map'); if (!b) return; const k = KNAP[b.id], h = b.getAttribute('href') ?? ''; if (k) maal(...k);
  else if (b.classList.contains('map')) maal('kort-tryk', 'Tryk på kortet'); else if (h.includes('boggalleriet')) maal('link-bogen', 'Link: bogen'); else if (h.includes('friborghansen')) maal('link-vilfred', 'Link: Vilfred Friborg Hansen'); else if (h === 'skole/') maal('link-skoler', 'Link: Til skoler');
  else if (skole && h.endsWith('.pdf')) maal('laererark-' + h.replace(/^laererark-|\.pdf$/g, ''), 'Skole: lærer-ark ' + h.replace(/^laererark-|\.pdf$/g, '')); else if (skole && h.includes('spil=')) maal('skole-start-' + h.split('spil=')[1], 'Skole: start spillet ' + h.split('spil=')[1]);
}, true);

// ---------- hvor længe siden er fremme på skærmen ----------
if (!skole) { let s = 0; const T = [30, 60, 180, 300, 600, 1200], i = setInterval(() => { if (document.hidden) return; s += 5; const m = T.indexOf(s); if (m >= 0) maal('tid-paa-siden-' + (T[m] < 60 ? '00-30s' : String(T[m] / 60).padStart(2, '0') + '-min'), `Tid på siden: mindst ${T[m] < 60 ? T[m] + ' sekunder' : T[m] === 60 ? '1 minut' : T[m] / 60 + ' minutter'}`); if (s >= 1200) clearInterval(i); }, 5000); }
