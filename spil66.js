// Spillet "De 66 mønter" (7-9 år). Syv steder med en opgave, tre gemte mønter og et spor, og til sidst en finale i tårnet. 7 x 8 + 10 = 66 mønter.
// Pungen med de 66 mønter er et rigtigt fund fra 1904. Personerne og deres forklaringer er opfundet, og det får børnene at vide til sidst.
import { tr, tal } from './sprog.js';
import { THREE, V3 } from './model.js';
import { mk, knap, l, h3, raekke, liste } from './spil.js';
const IKON = {
  smed: '<path d="M6 11h17v7H6zM23 12l4 2.5-4 2.5M13 18h4v14h-4z"/>', kok: '<path d="M10 7c0 5 1 6 5 6s5-1 5-6zM15 13v19"/>', koeb: '<path d="M16 6v24M7 11h18M7 11l-4 9h8zM25 11l-4 9h8zM11 31h10"/>',
  praest: '<path d="M16 5v26M9 13h14"/>', skriv: '<path d="M27 5C15 8 10 16 8 29M27 5c0 9-6 15-16 16"/>',
};
const MISTAENKTE = [
  { id: 'smed', navn: 'Smeden', nej: 'Smedens fingre er altid sorte af sod. Men pungen er helt ren for sod. Prøv igen.' },
  { id: 'kok', navn: 'Kokken', nej: 'Kokken æltede dej ved midnat, og alle i køkkenet så hende. Prøv igen.' },
  { id: 'koeb', navn: 'Købmanden', nej: 'Købmanden red hjem, før porten blev låst. Men pungen faldt ved midnat. Prøv igen.' },
  { id: 'praest', navn: 'Præsten', nej: 'Præsten holdt messe ved midnat, og kapellet var fuldt af folk. Prøv igen.' },
  { id: 'skriv', navn: 'Skriveren' },
];
const TRIN = [
  { sted: 'Porttårnets vagtrum', hvem: 'Vagten', vej: 'Gå over den korte træbro, og stil jer ved porten.', sagt: '"Stop! Hvem der? Nå, det er jer. Den pung har jeg aldrig set før. Men jeg hørte noget den nat."',
    sp: 'Hvordan kunne vagten holde fjender ude?', svar: ['Han kunne trække broen op', 'Han kunne slukke solen', 'Han kunne gemme sig i en tønde'], ret: 0, hj: 'Tænk på den vej, alle skal bruge for at komme ind.', ja: 'Ja! Det inderste stykke af broen kunne trækkes op.',
    krop: 'Stil jer på hver sin side af porten som to vagter. Råb: "Hvem der?"', spor: 'Porten blev låst, da solen gik ned. Ved midnat lød der et KLONK i tårnet. Det var pungen, der faldt.' },
  { sted: 'Smedjen', hvem: 'Smeden', vej: 'Gå ind i forgården. Smedjen lå i venstre side.', sagt: '"Goddag! Jeg kan ikke give hånden. Mine fingre er kulsorte. Alt, hvad jeg rører ved, bliver sort."',
    sp: 'Hvorfor lå smedjen for sig selv?', svar: ['Fordi smeden snorkede højt', 'Fordi ilden var farlig for husene', 'Fordi hestene var bange for smeden'], ret: 1, hj: 'Kig ind i smedjen. Hvad er det varmeste, I kan se?', ja: 'Ja! Mange huse var af træ og strå, og en gnist var nok til en brand.',
    krop: 'Slå ti slag i luften med en usynlig hammer. Tæl højt sammen.', spor: 'I kigger nøje på pungen. Der er ikke en eneste plet af sod på den.' },
  { sted: 'Borggården', hvem: 'Købmanden', vej: 'Gå gennem den indre port ved tårnet, og stil jer i borggården.', sagt: '"Sikke fine mønter! Mange af dem er fra byer langt væk. Men jeg red hjem, før porten blev låst."',
    sp: 'Der er 66 mønter i pungen. 12 af dem er danske. Hvor mange er fra andre lande?', svar: ['44', '78', '54'], ret: 2, hj: 'Tag først 10 fra 66. Tag så 2 mere fra.', ja: 'Ja! 66 minus 12 er 54. Mange af dem kom fra tyske handelsbyer.',
    krop: 'Kig rundt i gården. Peg alle sammen på det sted, hvor I ville stille jeres bod.', spor: 'Købmanden red ud ad porten, før solen gik ned.' },
  { sted: 'Køkkenet', hvem: 'Kokken', vej: 'Gå over til den lange fløj i venstre side af gården. I kan se de lave mure.', sagt: '"Pas på gryden! Ved midnat? Der æltede jeg dej til brødet. Spørg bare køkkenpigerne, de hjalp mig."',
    sp: 'Hvad drak de fleste på borgen hver dag?', svar: ['Tyndt øl', 'Varm kakao', 'Sodavand'], ret: 0, hj: 'Det blev brygget her i samme hus. Spørg personen med gul kant.', ja: 'Ja! Øllet var tyndt og svagt, og det blev brygget her i køkkenfløjen.',
    krop: 'Køkkenfløjen var 38 meter lang. Gå langs de lave mure, og tæl jeres skridt. Gå ikke oppe på murene.', spor: 'Køkkenpigerne nikker. Kokken var i køkkenet hele natten.' },
  { sted: 'Kapellet', hvem: 'Præsten', vej: 'Gå over i højre side af gården, tæt på tårnet. Her lå kapellet.', sagt: '"Fred være med jer. Den nat holdt jeg messe, netop da klokken slog midnat. Kapellet var fuldt af folk."',
    sp: 'Hvad er en messe?', svar: ['Et marked med boder', 'En gudstjeneste', 'En kamp på heste'], ret: 1, hj: 'Se jer omkring. Hvad brugte man rummet til?', ja: 'Ja! En messe er en gudstjeneste. Borgen havde sit eget kapel.',
    krop: 'Stå helt stille med lukkede øjne i 20 sekunder. Hvad kan I høre?', spor: 'Alle i kapellet så præsten ved midnat.' },
  { sted: 'Lensmandens stue', hvem: 'Skriveren', vej: 'Gå tilbage mod den indre port. Huset lå lige ved siden af porten.', sagt: '"En p-p-pung? Nej, den har jeg aldrig set! Jeg har travlt. Jeg skriver ned, hvad bønderne betaler til kongen."',
    sp: 'Hvad betalte bønderne ofte med?', svar: ['Kartofler og tomater', 'Papirpenge', 'Korn og smør'], ret: 2, hj: 'Kartofler, tomater og papirpenge kom først til Danmark længe efter.', ja: 'Ja! Bønderne betalte med korn, smør og nogle gange mønter. Skriveren holdt styr på det hele.',
    krop: 'Skriv jeres navn i luften med den hånd, I ikke plejer at bruge.', spor: 'Nede i pungen ligger en lille seddel med tal på. Den, der ejer pungen, kan både skrive og regne.' },
  { sted: 'Hovedtårnet, 1. etage', hvem: null, vej: 'Gå ind i tårnet sammen med en voksen. Hold i gelænderet på trappen.', sagt: 'Her er mørkt og stille. Under jer er en lem ned til kælderen. Det må være her, pungen faldt.',
    sp: 'Hvorfor sad tårnets dør så højt oppe?', svar: ['Så den var svær at angribe', 'Så man kunne hoppe ud i vandet', 'Fordi tårnet var bygget på hovedet'], ret: 0, hj: 'Forestil jer, at I er fjender uden en stige.', ja: 'Ja! Når døren var lukket, kunne nogle få folk holde tårnet alene.',
    krop: 'Tårnets mure er 3 meter tykke. Hvor mange af jer skal stå skulder ved skulder for at fylde 3 meter?', spor: 'På kanten af lemmen er der en blå plet. Det er blæk!' },
];
const FINALE = { sted: 'Tårnets underetage', vej: 'Bliv inde i tårnet, og find et sted, hvor I kan se ned mod bunden. Her blev pungen fundet.' };

export const spil66 = C => {
  const { A, ind } = C; let vaeksle = false;
  // ---------- mønterne i modellen
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#f2b81f'; x.fillRect(0, 0, 128, 128); x.lineWidth = 7; x.strokeStyle = '#a86a08'; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke(); x.fillStyle = '#a86a08'; x.beginPath(); x.moveTo(36, 86); x.lineTo(32, 48); x.lineTo(50, 63); x.lineTo(64, 38); x.lineTo(78, 63); x.lineTo(96, 48); x.lineTo(92, 86); x.fill();
  const billede = new THREE.CanvasTexture(c); billede.colorSpace = THREE.SRGBColorSpace; const flade = new THREE.MeshBasicMaterial({ map: billede, toneMapped: false }), kant = new THREE.MeshBasicMaterial({ color: '#c98a10', toneMapped: false }), form = new THREE.CylinderGeometry(.17, .17, .035, 28).rotateX(Math.PI / 2);
  const moenter = [0, 1, 2].map(i => { const m = new THREE.Mesh(form, [kant, flade, flade]); m.userData.i = i; m.visible = false; g.add(m); return m; }); C.g.add(g);
  let lagt = -1; const pladser = {};
  function find(i) {                                           // tre frie pladser i rummet med god afstand til hinanden
    if (pladser[i]) return pladser[i]; const r = A.sted(TRIN[i].sted), ude = !r.q, o = ude ? r.at : r.pos, z = ude ? 0 : r.z, l = [], fri = (a, b) => [[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35]].every(([u, v]) => !A.blocked(a + u, b + v, z) && (ude ? A.iGaard(a + u, b + v) : A.inside([a + u, b + v], r.q))) && Math.abs(A.support(a, b, z) - z) < .2;
    const [x0, y0, x1, y1] = ude ? [o[0] - 13, o[1] - 13, o[0] + 13, o[1] + 13] : [r.x0, r.y0, r.x1, r.y1], t = ude ? 1.3 : .45; for (let a = x0; a <= x1; a += t) for (let b = y0; b <= y1; b += t) if (Math.hypot(a - o[0], b - o[1]) > (ude ? 4 : 1) && fri(a, b)) l.push([a, b]);
    const ud = []; while (ud.length < 3 && l.length) { let bedst = l[0], m = -1; for (const p of l) { const q = Math.min(Math.hypot(p[0] - o[0], p[1] - o[1]) * 1.2, ...ud.map(u => Math.hypot(p[0] - u[0], p[1] - u[1]))); if (q > m) { m = q; bedst = p; } } ud.push(bedst); }
    return pladser[i] = ud.map(([a, b]) => [a, b, A.support(a, b, z)]);
  }
  function laeg() {                                            // viser de mønter, der hører til det sted, man er nået til eller er vendt tilbage til
    const S = C.S, i = !vaeksle ? -1 : S.jagt ?? (S.fase === 'moenter' ? S.trin : -1); lagt = i; if (i >= 0) { const p = find(i); moenter.forEach((m, k) => { m.visible = !!p[k] && !(S.fundet[i] >> k & 1); if (p[k]) m.position.copy(V3(p[k][0], p[k][1], p[k][2] + .75)); }); } A.tegn();
  }
  const S = new Proxy({}, { get: (_, k) => C.S[k], set: (_, k, v) => { C.S[k] = v; return true; }, deleteProperty: (_, k) => delete C.S[k] }), { vis, luk, kort, gem, pling } = { vis: C.vis, luk: C.luk, kort: C.kort, gem: C.gem, pling: C.pling };
  const bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1), antal = () => S.fundet.reduce((a, n) => a + bits(n), 0) + S.loest.filter(Boolean).length * 5 + (S.slut ? 10 : 0);
  function tag(k) { const i = lagt; if (i < 0 || S.fundet[i] >> k & 1) return; S.fundet[i] |= 1 << k; moenter[k].visible = false; gem(); pling(); C.bar(); C.hop(); A.tegn();
    if (S.fundet[i] === 7) setTimeout(() => { if (!vaeksle || C.aabent) return; if (S.jagt !== undefined) { delete S.jagt; gem(); laeg(); antal() === 66 ? vis(diplom) : vis(sporbog); } else if (S.fase === 'moenter') faerdigMedMoenter(); }, 650); }
  const klar = () => S.trin >= TRIN.length, her = () => klar() ? FINALE : TRIN[S.trin];
  const ude = C.ude, hoved = m => { const s = mk('span', 'hoved'); s.innerHTML = `<svg viewBox="0 0 32 36" aria-hidden="true">${IKON[m.id]}</svg>`; return s; };
  function intro() {
    kort(tr('En pung med 66 mønter'), l(tr('I har fundet en lille læderpung på bunden af tårnet. Der er 66 tynde mønter i den.')), l(tr('Nu rejser I tilbage til 1400-tallet. Pungen har I med. Fem personer på borgen kan have tabt den.')), folk(false), l(tr('Vis pungen til dem, saml spor, og find den rigtige ejer.')),
      ude() && mk('p', 'pas l', tr('En voksen skal være med hele vejen. Gå ikke op på murene, og hold god afstand til skrænterne og vandet.')), raekke(knap(tr('Start'), () => vis(vej))));
  }
  const folk = streg => { const r = mk('div', 'folk'); for (const m of MISTAENKTE) { const b = mk(streg ? 'button' : 'div', 'person'); if (streg) { b.type = 'button'; b.setAttribute('aria-pressed', S.ud.includes(m.id)); b.onclick = () => { S.ud = S.ud.includes(m.id) ? S.ud.filter(i => i !== m.id) : [...S.ud, m.id]; gem(); b.setAttribute('aria-pressed', S.ud.includes(m.id)); }; } b.append(hoved(m), mk('b', '', tr(m.navn))); r.append(b); } return r; };
  const gaa = i => A.gaa(A.sted((i === undefined ? her() : TRIN[i]).sted));
  function vej() {
    const t = her(), n = tr(t.sted); S.fase = 'vej'; gem(); laeg();
    kort(klar() ? tr('Sidste sted: {x}', { x: n }) : tr('Sted {a} af {b}: {x}', { a: S.trin + 1, b: TRIN.length, x: n }), l(ude() ? tr(t.vej) : klar() ? tr('Nu skal gåden løses. Gå ned på bunden af tårnet, hvor pungen blev fundet.') : t.hvem ? tr('Her venter: {x}. Vis pungen frem.', { x: tr(t.hvem) }) : tr('Nu skal I se det sted, hvor pungen faldt.')),
      ude() ? null : l(tr('I skal selv finde vej. Går I i stå, så tryk på Ledetråd.')), raekke(ude() ? knap(tr('Vi er her'), fremme) : knap(tr('Af sted'), luk)));
    if (!ude()) C.find({ sted: t.sted, ved: fremme });
  }
  function fremme() { if (ude()) gaa(); if (klar()) { S.fase = 'finale'; gem(); vis(finale); } else { S.fase = 'opgave'; S.forsoeg = 0; gem(); vis(opgave); } }
  function opgave() {
    const t = TRIN[S.trin], ud = mk('p', 'dom l'); ud.setAttribute('role', 'status'); const liste = mk('div', 'svarliste');
    const rigtigt = () => { ud.className = 'dom ja l'; ud.textContent = tr(t.ja); [...liste.children].forEach((b, i) => { b.disabled = true; if (i === t.ret) b.classList.add('rigtig'); }); const n = [ud]; n.push(mk('p', 'penge', tr('+5 mønter'))); if (ude()) { const k = mk('div', 'krop'); k.append(mk('h3', '', tr('Nu skal I bruge kroppen')), l(tr(t.krop))); n.push(k); } n.push(l(tr('Der er gemt 3 mønter her på stedet. Kig jer omkring i billedet, og tryk på dem.')), ...(ude() ? [] : [l(tr('I skal gå helt hen til dem.'))]), raekke(knap(tr('Find mønterne'), () => { luk(); }))); const s = mk('div', 'efter'); s.append(...n); ind.querySelector('.efter')?.remove(); ud.remove(); ind.append(s); };
    t.svar.forEach((s, i) => liste.append(knap(tr(s), e => { if (i === t.ret) { if (!S.forsoeg) S.foerste++; S.loest[S.trin] = true; S.fase = 'moenter'; gem(); laeg(); C.bar(); pling([784, 988, 1319]); rigtigt(); const s = ind.querySelector('.efter'); s.querySelector('.go').focus({ preventScroll: true }); s.scrollIntoView({ block: 'nearest' }); } else { S.forsoeg++; gem(); e.currentTarget.disabled = true; ud.className = 'dom nej l'; ud.textContent = tr('Ikke helt.') + ' ' + tr(t.hj); ud.scrollIntoView({ block: 'nearest' }); } }, 'svar')));
    const m = MISTAENKTE.find(m => m.navn === t.hvem), tale = mk('div', 'tale'); if (m) tale.append(hoved(m)); tale.append(l(tr(t.sagt))); kort(tr(t.hvem ?? t.sted), tale, l(tr(t.sp), 'fed'), liste, ud); if (S.loest[S.trin]) rigtigt();
  }
  function faerdigMedMoenter() { S.fase = 'spor'; gem(); laeg(); vis(spor); }
  function spor() { const n = bits(S.fundet[S.trin]), sidst = S.trin === TRIN.length - 1; kort(tr('Et nyt spor!'), mk('p', 'penge', n === 3 ? tr('I fandt alle 3 gemte mønter.') : tr('I fandt {x} af 3 gemte mønter. I kan altid komme tilbage efter resten.', { x: n })), l(tr(TRIN[S.trin].spor), 'spor'), l(tr('Kan I strege nogen ud? Tryk på dem, der ikke kan være ejeren.')), folk(true), raekke(knap(sidst ? tr('Til finalen') : tr('Næste sted'), () => { S.trin++; vis(vej); }))); }
  function sporbog() {
    const n = klar() || S.slut ? TRIN.length : S.trin + (S.fase === 'spor' ? 1 : 0), sp = mk('ol', 'sporliste'); TRIN.slice(0, n).forEach(t => sp.append(mk('li', '', tr(t.spor)))); const st = mk('div', 'stedliste');
    TRIN.forEach((t, i) => { if (!S.loest[i]) return; const r = mk('div'), f = bits(S.fundet[i]); r.append(mk('span', '', tr(t.sted)), mk('b', '', tr('{a} af {b}', { a: f + 5, b: 8 }))); if (f < 3 && (i !== S.trin || S.slut)) r.append(knap(tr('Find resten'), () => { S.jagt = i; gem(); if (ude()) gaa(i); else C.find({ sted: TRIN[i].sted }); laeg(); luk(); C.bar(); }, 'tool')); st.append(r); });
    const lyd = C.lydknap();
    kort(tr('Sporbogen'), mk('h3', '', tr('Hvem ejer pungen?')), mk('p', '', tr('Tryk på dem, der ikke kan være ejeren.')), folk(true), mk('h3', '', tr('Jeres spor')), n ? sp : mk('p', '', tr('I har ingen spor endnu.')), st.children.length && mk('h3', '', tr('Mønter')), st.children.length && st, raekke(knap(tr('Tilbage til spillet'), () => { luk(); }), lyd));
  }
  function finale() {
    const ud = mk('p', 'dom l'); ud.setAttribute('role', 'status'); const r = folk(false); [...r.children].forEach((e, i) => { const m = MISTAENKTE[i], b = mk('button', 'person' + (S.ud.includes(m.id) ? ' ude' : '')); b.type = 'button'; b.append(...e.childNodes); b.onclick = () => { if (m.nej) { ud.className = 'dom nej l'; ud.textContent = tr(m.nej); b.disabled = true; ud.scrollIntoView({ block: 'nearest' }); } else { S.slut = true; S.fase = 'slut'; gem(); pling([784, 988, 1175, 1568]); C.fest(); vis(loesning); } }; e.replaceWith(b); });
    const sp = mk('ol', 'sporliste'); TRIN.forEach(t => sp.append(mk('li', '', tr(t.spor)))); const de = mk('details'); de.append(mk('summary', '', tr('Læs sporene igen')), sp); kort(tr('Hvem tabte pungen?'), l(tr('I står på bunden af tårnet. Alle fem er kommet. Tryk på den, I tror ejer pungen.')), r, ud, de);
  }
  function loesning() { kort(tr('Det var skriveren!'), l(tr('Blækket, sedlen med tal og de nervøse svar passer kun på ham.')), l(tr('Skriveren havde talt mønter i tårnet ved midnat. Han fik travlt, og pungen gled ned gennem lemmen. KLONK! Han turde ikke fortælle det til lensmanden.')), mk('p', 'penge', tr('+10 mønter')), raekke(knap(tr('Men er det sandt?'), () => vis(sandt)))); }
  function sandt() { const u = (...s) => { const e = mk('ul'); s.forEach(t => e.append(mk('li', 'l', tr(t)))); return e; }; kort(tr('Hvad er sandt?'), mk('h3', '', tr('Det er sandt')), u('Pungen blev fundet på bunden af tårnet i 1904.', 'Der lå 66 tynde mønter i den. Den slags kaldes hulpenninge.', 'Mønterne er fra kong Erik af Pommerns tid. 12 af dem er danske, og mange af de andre er fra tyske handelsbyer.', 'Pungen blev tabt eller gemt engang efter år 1424.'), mk('h3', '', tr('Det har vi fundet på')), u('De fem personer, og det de siger.', 'Sedlen, blækket og lyden ved midnat.'), l(tr('Ingen ved, hvem der ejede pungen. Hvad tror I selv? Blev den tabt, gemt eller stjålet?'), 'fed'), raekke(knap(tr('Se jeres diplom'), () => vis(diplom)))); }
  function diplom() {
    const n = antal(), k = mk('div', 'diplom'); k.append(mk('small', '', tr('Diplom')), mk('strong', 'l', S.hold || tr('Møntjægerne')), mk('p', 'l', tr('har løst gåden om pungen på Kalø')), mk('p', 'stor l', tr('{x} af 66 mønter', { x: n })), mk('p', '', tr('{x} af 7 opgaver rigtige i første forsøg', { x: S.foerste })));
    kort(n === 66 ? tr('I fandt alle 66 mønter!') : tr('Godt klaret!'), k, n < 66 && l(tr('Der ligger stadig {x} mønter gemt på borgen. I kan se hvor i sporbogen.', { x: 66 - n })), raekke(n < 66 && knap(tr('Find de sidste mønter'), () => vis(sporbog)), knap(tr('Afslut spillet'), C.stop, n < 66 ? 'tool' : 'go')));
  }
  function videre() { if (S.jagt !== undefined) delete S.jagt; if (S.slut) return vis(diplom); if (S.fase !== 'vej') gaa(); laeg(); S.fase === 'opgave' ? vis(opgave) : S.fase === 'moenter' ? luk() : S.fase === 'spor' ? vis(spor) : S.fase === 'finale' ? vis(finale) : vis(vej); C.bar(); }
  const p = new THREE.Vector3(); let sidst = 0;
  return {
    id: '66', v: 1, aar: 1400, navn: 'De 66 mønter', alder: '7-9 år', tid: 'cirka 45 minutter på Kalø, 30 minutter hjemme · 1-4 børn om en telefon', kort: 'Hvem tabte pungen i tårnet? Løs opgaver, og find den skyldige.', om: 'Der er fundet en gammel pung på bunden af tårnet. Hvem har tabt den? Løs syv opgaver, saml mønter, og find ejeren.',
    felter: [['hold', 'Hvad hedder jeres hold? (må gerne være tomt)']], ny: () => ({ hold: '', trin: 0, fase: 'vej', fundet: TRIN.map(() => 0), loest: TRIN.map(() => false), foerste: 0, forsoeg: 0, ud: [] }),
    intro: () => vis(intro), videre, begynd: () => { vaeksle = true; laeg(); }, stop: () => { delete S.jagt; gem(); vaeksle = false; laeg(); }, pladser: find, antal, viser: () => lagt >= 0,
    bar() {
      const j = S.jagt, n = tal(antal()) + '/66', navn = tr('{x} af 66 mønter', { x: antal() }), bog = ['Sporbogen', sporbog], jag = i => tr('Find mønter: {a} af {b}', { a: bits(S.fundet[i]), b: 3 }), b = (status, t, f) => ({ point: n, navn, bog, status, knap: [t, f] });
      if (j !== undefined) return b(jag(j), tr('Videre'), () => { delete S.jagt; C.vej.slip(); gem(); laeg(); vis(sporbog); }); if (S.slut) return b('', tr('Diplom'), () => vis(diplom)); if (S.fase === 'moenter') return b(jag(S.trin), tr('Videre'), faerdigMedMoenter);
      return { opgave: b('', tr('Til opgaven'), () => vis(opgave)), spor: b('', tr('Se sporet'), () => vis(spor)), finale: b('', tr('Til finalen'), () => vis(finale)), vej: b('', tr('Gå til: {x}', { x: tr(her().sted) }), () => vis(vej)) }[S.fase];
    },
    ramt(px, py, tol, kun) {                                   // mønten under fingeren
      if (lagt < 0) return false; let b = null, m = tol; for (const o of moenter) { if (!o.visible) continue; p.copy(o.position); const D = p.distanceTo(A.cam.position); if (D > 40) continue; p.project(A.cam); if (p.z > 1) continue; const R = .17 / D / Math.tan(A.cam.fov * Math.PI / 360) * innerHeight / 2, q = Math.hypot((p.x + 1) / 2 * innerWidth - px, (1 - p.y) / 2 * innerHeight - py) - R; if (q < m && A.fri(o.position)) { m = q; b = o; } }
      if (b && !kun) C.hjemme() && b.position.distanceTo(A.cam.position) > 4.5 ? C.vej.sig(tr('Gå tættere på mønten')) : tag(b.userData.i); return !!b;
    },
    tick(t, me) {
      if (lagt < 0) return; let nogen = false; for (const o of moenter) { if (!o.visible) continue; nogen = true; o.rotation.y = A.rolig ? .4 : t * 2 + o.userData.i; if (!document.querySelector('dialog[open]') && Math.hypot(o.position.x - me.x, -o.position.z - me.y) < .9 && Math.abs(o.position.y - .75 - me.f) < 1.2) tag(o.userData.i); } if (nogen && !A.rolig && t - sidst > .04) { sidst = t; A.tegn(); }
    },
  };
};
