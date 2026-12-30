import * as THREE from 'three';
import * as K from './model.js';
import { materials, lavLys, shared, level, flames, halos } from './materials.js';
import { buildSurroundings, buildFoundations, torches, smoke } from './omgivelser.js';
import { buildFolk } from './folk.js';
import { Flok } from './figurer.js';
import { buildMenved } from './borg1313.js';
import { buildNedrivning } from './borg1672.js';
import { buildGed, fyrvaerkeri } from './ged.js';
import { tr, tal, sprog, medLinks, vedSprog, saetSprog, mangler } from './sprog.js';
import { maal } from './maal.js';
import { aabning } from './aabning.js';
import { lavHjaelp } from './hjaelp.js';
import { lavFoto } from './foto.js';
import { lavOffline } from './offline.js';
import { lavRundtur } from './rundtur.js';
import { LINJE, lavGrupper, slug, billede } from './steder.js';
import { lavMusik } from './musik.js';
import { lavVR } from './vr.js';
import { lavSpil } from './spil.js';
import { STANDERE, buildStandere, saetHoejde } from './standere.js';
import { lavFri, lavSkridt } from './fri.js';

let musik = null, vr = null, vrHen = null;                    // vrHen: VR-brugeren skal flyttes hertil
const $ = id => document.getElementById(id), store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* uden lager */ } } };
document.body.classList.toggle('touch', matchMedia('(pointer:coarse)').matches);
const rolig = matchMedia('(prefers-reduced-motion: reduce)').matches; let hvor = null, startet = 0, hjaelp = null, rundtur = null;       // hvor: 'ude' på Kalø eller 'hjemme'. startet: hvornår man gik ind
aabning.frem('kode', 1);
let beskedUr = 0; const besked = t => { const e = $('besked'); clearTimeout(beskedUr); e.textContent = t; e.hidden = !t; if (t) beskedUr = setTimeout(() => { e.hidden = true; }, 3200); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), EYE = 1.65;

// ---------- scene ----------
const gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true });
gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.autoClear = false;
gl.toneMapping = THREE.CustomToneMapping; gl.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 9000); cam.rotation.order = 'YXZ';
const touchy = matchMedia('(pointer:coarse)').matches, sets = {}; let quality = 'let', oensket = store.get('kalo-kvalitet');       // alle begynder med de små billeder. De store kommer til, når de er hentet
const matsFor = k => sets[k] ??= materials(Math.min(8, gl.capabilities.getMaxAnisotropy()), k === 'let', k === 'let' ? v => aabning.frem('billeder', v) : undefined);
let mats = matsFor(quality); const castle = K.buildCastle(mats), bridge = K.buildBridge(mats), bridgeNow = K.buildBridgeNow(mats), ruin = K.buildRuin(mats), lands = {}, outline = K.buildOutline();
const flok = new Flok(mats), kortmure = [...K.solids.castle]; const { gods, gods15, gods14, liv, liv15 } = buildSurroundings(mats), sten = buildFoundations(mats), { borg13, gods13 } = buildMenved(mats), { borg72, gods72 } = buildNedrivning(mats), { folk, folk15, folk14, folk13, folk72 } = buildFolk(mats, smoke, flok), skriver = castle.skriver, istap = [undefined, 1500, 1400, 1313].map(y => K.buildIcicles(mats, y)), flame = flames(K.lights, mats.fire), fakkel = flames(torches, mats.fire), skaer = halos([...torches, ...K.lights], mats.skaer), sne = new THREE.Points(new THREE.BufferGeometry(), mats.snefald); { const r = K.rnd(3), n = 5200; sne.geometry.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, () => r()), 3)); sne.geometry.setAttribute('r', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => r()), 1)); sne.frustumCulled = false; sne.renderOrder = 7; } scene.add(flame, fakkel, skaer, gods, gods15, gods14, liv, liv15, skriver, sten, folk, folk15, folk14, folk13, borg13, gods13, borg72, gods72, folk72, sne, ...istap);
const skilte = buildStandere(K.gp, K.road, flok), ged = buildGed(mats, flok); scene.add(skilte, ged.g); scene.add(castle.body, castle.tower, castle.yard, bridge, bridgeNow, ruin, outline); K.setAar(2026); lands[2026] = K.buildLand(mats); scene.add(lands[2026]); K.setAar(1500);
const sun = new THREE.DirectionalLight('#ffdfb4', 4.4); sun.position.copy(K.V3(-70, -75, 75)); sun.target.position.copy(K.V3(-10, 0, 0)); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 260 }); sun.shadow.normalBias = .03; sun.shadow.bias = -.0009;
const lamp = new THREE.PointLight('#ffd7a6', 0, 14, 1.8);
scene.add(sun, sun.target, lamp); shared.uSun.value.copy(sun.position).sub(sun.target.position).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(7000, 32, 20), mats.sky); sky.renderOrder = -10; scene.add(sky);
const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .5)];

// ---------- tilstand ----------
let mode = 'walk', vp = K.VIEWPOINTS[0], split = .5, brick = store.get('kalo-mursten') ?? true, yaw = 0, pitch = 0, dirty = true, locked = false, flying = false, stream = null;
const me = { x: 0, y: 0, z: EYE, f: 0 }, hoved = new THREE.Vector3();                   // f: fødder                         // position i planens koordinater
const cal = { yaw: 0, dist: 0, up: 0, fov: store.get('kalo-fov') ?? 67 };
const tried = store.get('kalo-indpasning') ?? {};

// hvor sikkert er det? [a, b]: under a er det målt op, mellem a og b er det sandsynligt, over b er det gæt. Se VED i materials.js
let vedLag = false; const MUR = new Set(['brick', 'brick2', 'stone', 'lime', 'white']), INTET = [-99, -99], SIKKER = new Map([[castle.body, [1, 7.6]], [castle.tower, [9.6, 13]], [skriver, [1, 3.4]], [bridge, [-99, 99]], [borg13, [.8, 3]], [borg72, [1, 3]], [gods15, [-99, 99]], [gods14, [-99, -99]]]);
const vedStof = (g, n) => mats.ved(...(MUR.has(n) && SIKKER.get(g) || (g === bridge ? [-99, 99] : INTET)));
function paint() {
  for (const g of [castle.body, castle.tower, skriver, gods, gods15, gods14, liv, liv15, borg13, gods13, borg72, gods72]) g.children.forEach(m => { const n = m.userData.mat; m.material = vedLag && !['fane', 'fire', 'roeg', 'court', 'grus'].includes(n) && m.geometry.attributes.lys ? vedStof(g, n) : brick ? mats[n] : (['dark', 'timber', 'wood', 'cloth'].includes(n) ? mats.greyDark : mats.grey); });
  if (vedLag) bridge.children.forEach(m => { if (m.geometry.attributes.lys) m.material = vedStof(bridge, m.userData.mat); }); for (const g of [castle.yard, ...(vedLag ? [] : [bridge]), bridgeNow, ruin, ...Object.values(lands), sten, folk, folk15, folk14]) g.children.forEach(m => { m.material = mats[m.userData.mat]; });
  flok.mats = mats; for (const g of [folk, folk15, folk14, folk13, folk72, skilte, ged.g]) g.traverse(m => { if (m.userData.mat) m.material = mats[m.userData.mat]; });
  sky.material = mats.sky; for (const g of [flame, fakkel]) g.children.forEach(m => { m.material = mats.fire; }); skaer.material = mats.skaer; sne.material = mats.snefald; istap.forEach(m => { m.material = mats.istap; });
  const on = { 'ov-mur': brick, 'ov-klods': !brick, 'kv-fuld': quality === 'fuld', 'kv-let': quality === 'let', 'liv-til': alive, 'liv-fra': !alive }; for (const k in on) $(k).setAttribute('aria-pressed', on[k]); dirty = true;
}
// fuld: relief, slid og skarpe skygger. let: små billeder uden relief, enklere lysberegning, færre pixels
const maps = {};
function tune() {
  const lite = quality === 'let'; for (const k in maps) { maps[k].dispose(); delete maps[k]; } sun.shadow.map = null; sun.shadow.mapSize.setScalar(lite ? 1024 : touchy ? 2048 : 4096); sun.shadow.normalBias = lite ? .09 : .03;
  gl.shadowMap.type = lite ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; gl.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 2)); for (const b of [...Object.values(lands).flatMap(l => l.children), ...istap]) if (b.isInstancedMesh) { b.userData.all ??= b.count; b.count = lite ? b.userData.all >> 1 : b.userData.all; } sne.geometry.setDrawRange(0, lite ? 1800 : 5200);
}
async function setQuality(k, selv = true) {                     // selv: brugeren har valgt. Ellers er det siden, der skifter op til de store billeder
  if (selv) { oensket = k; store.set('kalo-kvalitet', k); } if (k === quality) return; if (selv) $('kv-note').textContent = tr('Henter overflader …'); const m = matsFor(k); await Promise.race([m.done, new Promise(r => setTimeout(r, 25000))]); if (selv ? oensket !== k : oensket === 'let' || vr?.aktiv) return;
  const saet = (q, n) => { quality = q; mats = n; gl.shadowMap.type = q === 'let' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; paint(); }, gl0 = [quality, mats]; saet(k, m); const klar = gl.compileAsync(scene, cam); saet(...gl0); try { await Promise.race([klar, new Promise(r => setTimeout(r, 8000))]); } catch { /* oversættes ved første billede */ }      // de nye stoffer oversættes i baggrunden, så billedet ikke hakker
  if (vr?.aktiv && k !== 'let') return; quality = k; mats = m; $('hint').hidden = true; slow = 0; tune(); paint(); resize(); note();
}
const note = () => { $('kv-note').textContent = tr(quality === 'let' ? 'Let: enklere overflader, færre pixels og færre folk på afstand. Til ældre telefoner og langsomt net.' : 'Fuld: relief i overfladerne, slid og skarpe skygger.'); };
const eyeAt = v => v.up !== undefined ? v.up + EYE + (mode === 'ar' ? 0 : .5) : K.ground(...v.at) + EYE;
function aim(from, to) { const dx = to[0] - from.x, dy = to[1] - from.y; yaw = Math.atan2(-dx, dy); pitch = Math.atan2(to[2] - from.z, Math.hypot(dx, dy)); }
let spot = null, moved = false, lift = 0;                      // spot: det valgte sted, indtil man går derfra
let idag = false, drone = null, glid = null, forskyd = 0; let cmp = false, cmpWish = false, cmpKept = false;               // før og nu: vises ved udsigtspunkter, eller når man selv beder om det
const iTaarn = r => !!r && /^(Hovedtårnet|Tårnets)/.test(r.name);
const canCmp = () => mode === 'walk' && (iTaarn(here) && here.z < 9 && !flying || !here) && (flying || me.f < 1.5 || me.f > 7 || iTaarn(here)), cmpOn = () => !tur && (!!drone || !idag && !glid && cmp && canCmp()), kanIdag = () => mode === 'ar' || !!glid || canCmp() || !!here && here.z < 1 && me.f < 1.5;
// hvor stor en del af billedet fra venstre der viser ruinen i dag
const delt = () => mode === 'ar' ? (idag ? 1 : split) : glid?.del ? glid.del * Math.max(0, 1 - glid.t * 2.4) : idag && !tur ? 1 : cmpOn() ? split : 0;
function goto(v) {
  glid = null; if (drone) slutDrone();
  if (K.VIEWPOINTS.includes(v)) vp = v;
  if (mode === 'ar') { me.x = v.at[0]; me.y = v.at[1]; me.z = eyeAt(v); aim(me, v.look); const t = tried[v.id] ?? {}; cal.dist = t.dist ?? 0; cal.up = t.up ?? 0; started = locked = friStart = false; fri.stop(); arValgt = true; adjust(); }
  else { const at = aar === 1672 && v.h72 || aar === 1313 && v.h13 || aar !== 1500 && v.h14 || v.home || v.at; stand(at[0], at[1], v.up ?? 1); lift = v.up > 8 ? 1.2 : 0; me.z += lift; aim(me, v.look); if (cmpWish) { cmp = true; cmpKept = false; setSplit(.5); } }
  spot = v; moved = false; dirty = true;
}
function gotoRoom(r) { stand(...r.pos, r.z + .4, r.aim ?? [r.pos[0], r.pos[1] + 5, r.z + 1.6]); spot = r; moved = false; if (iTaarn(r) && cmpWish) { cmp = true; cmpKept = false; setSplit(.5); } }
const navn = p => aar === 1672 && p.n72 || aar === 1313 && p.n13 || aar === 1400 && p.n14 || p.name, tekst = p => aar === 1672 && p.t72 || aar === 1313 && p.t13 || aar === 1400 && p.t14 || p.text;
const ringIn = K.pt([[236, 305], [1243, 213], [1268, 1062], [1083, 1085], [828, 1172], [272, 1212], [236, 965]]), edgeIn = K.pt(K.PLAN.edge);
function whereAmI() {
  if (drone) return 'Kalø'; if (glid?.navn) return glid.navn; if (mode === 'ar' && !friNu()) return vp.name; if (tur) return here ? here.name : tur.d.navne.findLast(n => n[0] <= tur.t * 10)?.[1] ?? turNu()[tur.i][0]; if (flying) return 'I luften'; if (here) return here.name; if (spot && !moved) return navn(spot); if (me.f > 21) return 'Tårnet'; if (me.f > 12 && me.f < 14) return 'Hjørnetårnet'; if (me.f > 7 && me.f < 8 && me.y > 28) return 'Vægtergangen'; const p = [me.x, me.y];
  return K.inside(p, houses[8]) ? 'Porten' : K.inside(p, ringIn) ? 'Borggården' : K.inside(p, edgeIn) ? 'Forgården' : K.onBridge(...p) ? 'Broen' : K.whereOut(...p);
}
// knapper og tekster følger tilstanden. Kaldes i hvert billede, men rører kun siden, når noget er ændret
let shown = ''; const TIDNAVN = { idag: 'I dag', 1313: 'År 1313', 1400: 'Omkring 1400', 1500: 'Omkring 1520', 1672: 'År 1672' }, tidNu = () => idag ? 'idag' : aar;
function chrome() {
  const ar = mode === 'ar', c = cmpOn(), can = canCmp() && !idag, name = whereAmI(), txt = ar ? (friNu() && locked ? (here ? here.text : friTekst()) : friStart && !started ? 'Du kan begynde, hvor du står. Kig efter tårnruinen.' : !started || locked ? vp.where : '') : drone || glid || idag ? '' : tur && !here ? tur.d.navne.findLast(n => n[0] <= tur.t * 10)?.[2] ?? '' : here ? here.text : spot && !moved && !flying ? tekst(spot) : '', T = taet(), key = [sprog(), mode, c, can, name, txt, flying, run || keys.has('run'), locked, started, friVil, friStart, T?.navn, idag, aar, !!drone, !!glid, spil.igang, rundtur?.igang].join('|');
  if (key === shown) return; shown = key; const B = document.body.classList; B.toggle('ar', ar); B.toggle('maaler', ar && !locked); bredde(); B.remove('tavs'); clearTimeout(tavs); tavs = setTimeout(() => B.add('tavs'), 4500 + tr(txt).length * 55);
  $('navn').textContent = tr(name); $('tidnavn').textContent = tr(TIDNAVN[tidNu()]); $('say').firstElementChild.textContent = tr(txt); $('say').hidden = !txt; $('mere').hidden = !T || ar; if (T) $('mere').textContent = T.navn === name || smaa() ? tr('Læs mere') : tr('Læs om: {x}', { x: tr(T.navn) });
  $('how').hidden = $('skift').hidden = ar; $('again').hidden = !ar || !locked; $('fri').hidden = !ar || !locked || oppe(); $('fri').setAttribute('aria-pressed', friVil); $('udloes').hidden = !ar || !locked; const lob = !flying && (run || keys.has('run')); $('gaa').setAttribute('aria-pressed', !flying && !lob); $('lob').setAttribute('aria-pressed', lob); $('flyv').setAttribute('aria-pressed', flying); const gang = tr(flying ? 'Flyv' : lob ? 'Løb' : 'Gå'); $('skift').textContent = gang; $('skift').setAttribute('aria-label', tr('Bevægelse: {x}. Tryk for at skifte', { x: gang }));
  $('cmp').setAttribute('aria-pressed', c); $('cmp').disabled = !can; $('cmp').title = tr('Sammenlign ruinen i dag med borgen dengang'); $('split').hidden = ar ? !locked || idag : !c;
  $('stick').hidden = ar || !touchy; $('loft').hidden = ar || !flying || !!glid; $('mini').style.display = ar ? 'none' : ''; $('kam').lastElementChild.textContent = tr(ar ? 'Afslut' : 'Kamera');
  for (const [id, v] of [['udforsk', !ar && !spil.igang], ['spilknap', spil.igang && !ar], ['kam', ar]]) { $(id).classList.toggle('paa', v); v ? $(id).setAttribute('aria-current', 'true') : $(id).removeAttribute('aria-current'); } tegnTid();
}
const smaa = () => innerWidth <= 700 || touchy && Math.min(innerWidth, innerHeight) < 600; let tavs = 0;
const bredde = () => document.body.classList.toggle('lille', smaa());
for (const id of ['nat', 'vinter', 'ved', 'vr']) $(id).addEventListener('click', () => $('vis').close(), true);      // luk vinduet, så man ser forandringen
$('skift').onclick = () => { const lob = !flying && run; (flying || lob && spil.laast() ? $('gaa') : lob ? $('flyv') : $('lob')).click(); };

// ---------- tidslinjen: i dag, 1313, 1400, 1520 og 1672 ----------
// 1520-udgaven hedder 1500 inde i koden, i filnavne og i spillene
const visAar = y => y === 1500 ? 1520 : y;
const TIDER = ['idag', 1313, 1400, 1500, 1672], BR_ = 100 / TIDER.length, tidTegnet = { i: -1 }; let skifter = false;
function tegnTid() { const i = TIDER.indexOf(tidNu()); if (tidTegnet.i === i) return; tidTegnet.i = i; $('tid-prik').style.left = BR_ / 2 + i * BR_ + '%'; TIDER.forEach((y, n) => $('aar' + y).setAttribute('aria-pressed', n === i)); }
async function tidTil(y) {                                     // borgen skifter for øjnene af én: det gamle billede tørres væk fra den ene side
  if (y === tidNu() || skifter || spil.igang || glid || drone) return; skifter = true; maal('tidslinje-' + visAar(y), 'Tidslinje: ' + (y === 'idag' ? 'I dag' : visAar(y))); const ny = TIDER.indexOf(y), gl_ = TIDER.indexOf(tidNu()); hjaelp?.gjort('tid');
  try {
    if (y !== 'idag' && !lys.klar(y)) { besked(tr('Henter {x} …', { x: visAar(y) })); await lys.hent(y); besked(''); }
    toer(() => { if (y === 'idag') { const v = kanIdag(); idag = true; vedLag && saetVed(false); if (!v) { besked(tr('Rummet findes ikke mere. Her er borggården i dag.')); goto(K.VIEWPOINTS.find(v => v.id === 'gaard')); idag = true; } } else { idag = false; if (y !== aar) setAar(y); } dirty = true; }, ny > gl_ ? 1 : -1);
  } finally { skifter = false; tegnTid(); }
}
{ const e = $('tid'), prik = $('tid-prik'), hvorhen = x => { const r = e.getBoundingClientRect(); return clamp((x - r.left) / r.width, BR_ / 200, 1 - BR_ / 200); }; let fra = null;
  e.onpointerdown = q => { fra = [q.clientX, false]; }; e.onpointermove = q => { if (!fra || !q.buttons) return; if (!fra[1] && Math.abs(q.clientX - fra[0]) > 6) { fra[1] = true; e.setPointerCapture(q.pointerId); e.classList.add('traek'); } if (fra[1]) prik.style.left = hvorhen(q.clientX) * 100 + '%'; };
  const slip = q => { if (!fra) return; const t = fra[1]; fra = null; e.classList.remove('traek'); if (!t) return; tidTegnet.i = -1; tidTil(TIDER[Math.round((hvorhen(q.clientX) - BR_ / 200) * TIDER.length)]); tegnTid(); }; e.onpointerup = slip; e.onpointercancel = () => { fra = null; e.classList.remove('traek'); tidTegnet.i = -1; tegnTid(); };
  TIDER.forEach((y, i) => { const b = $('aar' + y); b.onclick = () => tidTil(y); b.onkeydown = q => { const d = { ArrowLeft: -1, ArrowRight: 1 }[q.key]; if (d) { q.preventDefault(); q.stopPropagation(); $('aar' + TIDER[clamp(i + d, 0, TIDER.length - 1)]).focus(); tidTil(TIDER[clamp(i + d, 0, TIDER.length - 1)]); } }; }); }
// billedet, som det er lige nu, lægges øverst og toner eller tørres væk, mens det nye tegnes nedenunder
let slorNr = 0;
function kopi() { const c = $('slor'), k = gl.domElement; tegn(); c.width = k.width; c.height = k.height; c.getContext('2d').drawImage(k, 0, 0); c.getAnimations().forEach(a => a.cancel()); c.hidden = false; return ++slorNr; }
function slipKopi(nr, retning) {                               // retning: 0 toner, 1 og -1 tørrer
  dirty = true; let n = 0; const c = $('slor'), l = $('kantlinje'); (function vent() { if (++n < 4) { dirty = true; return requestAnimationFrame(vent); } if (nr !== slorNr) return; const o = { duration: retning ? 900 : 380, easing: retning ? 'cubic-bezier(.5,0,.3,1)' : 'ease', fill: 'forwards' }; let a;
    if (retning && !rolig) { a = c.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: retning > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }], o); l.hidden = false; l.animate(retning > 0 ? [{ transform: 'translateX(0)' }, { transform: 'translateX(100vw)' }] : [{ transform: 'translateX(100vw)' }, { transform: 'translateX(0)' }], o); } else a = c.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: 380 });
    const f = () => { if (nr !== slorNr) return; c.hidden = l.hidden = true; a.cancel(); }; a.onfinish = f; setTimeout(f, o.duration + 300); })();
}
const toer = (f, retning) => { if (vr?.aktiv) return f(); const n = kopi(); f(); slipKopi(n, retning); }, ton = f => toer(f, 0);

// ---------- kameraet glider hen til et sted i stedet for at hoppe ----------
const TAG = 27; function rejs(stil, tilInde, saa, navn_) {      // stil: stiller kameraet på det nye sted. Inde og ude skilles af en blød overtoning over tagene
  const slut = () => { stil(); saa?.(); }; if (rolig || vr?.aktiv || mode === 'ar' || spil?.igang) return ton(slut);
  if (tur) stopTur(); const del = drone ? split : 0, fra = { x: me.x, y: me.y, z: me.z, yaw, pitch, inde: !!here && !flying }, f0 = forskyd, nr = fra.inde ? kopi() : 0; stil(); const til = { x: me.x, y: me.y, z: me.z, yaw, pitch }, dx = til.x - fra.x, dy = til.y - fra.y, D = Math.hypot(dx, dy);
  if (fra.inde && tilInde || D < 3) { if (!nr) { saa?.(); return; } slipKopi(nr, 0); saa?.(); return; }
  const mod = D > 1 ? Math.atan2(-dx, dy) : til.yaw, A = fra.inde ? { ...fra, z: TAG, yaw: mod, pitch: -.6 } : fra, B = tilInde ? { ...til, z: TAG, pitch: -1.1 } : til;
  here = undefined; flying = true; glid = { A, B, t: 0, T: clamp(1 + D / 45, 1.5, 3.8), h: D < 9 ? 1 : clamp(TAG + 2 - Math.max(A.z, B.z), 0, 26), del, f0, navn: navn_, slut: tilInde ? () => ton(slut) : slut }; glidTick(0); if (nr) slipKopi(nr, 0);
}
function glidTick(dt) {
  const g = glid; g.t = Math.min(1, g.t + dt / g.T); const u = g.t, e = u * u * u * (u * (u * 6 - 15) + 10), s = Math.sin(Math.PI * e), L = (a, b) => a + (b - a) * e, v = ((g.B.yaw - g.A.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; me.x = L(g.A.x, g.B.x); me.y = L(g.A.y, g.B.y); me.z = Math.max(L(g.A.z, g.B.z) + g.h * Math.pow(Math.max(0, s), .7), Math.min(L(g.A.z, g.B.z), K.ground(me.x, me.y) + 1.4)); me.f = me.z - EYE; yaw = g.A.yaw + v * e; pitch = L(g.A.pitch, g.B.pitch) - (g.h > 4 ? .3 * Math.max(0, s) : 0); forskyd = g.f0 * (1 - e); dirty = true;
  if (u >= 1) { glid = null; flying = false; forskyd = 0; g.slut(); }
}
// ---------- åbningen: en drone kredser om borgen med ruinen til venstre og borgen til højre ----------
let droneStop = rolig; const hoej = () => innerWidth < innerHeight;
function startDrone() { if (tur) stopTur(); glid = null; drone = { a: drone?.a ?? 3.95, v: 0 }; idag = false; flying = true; here = undefined; spot = null; moved = true; setSplit(.5); droneTick(0); }
function slutDrone() { drone = null; forskyd = 0; flying = false; }
function droneTick(dt) {                                       // én omgang tager halvandet minut
  const d = drone, maal = droneStop || touch.size ? 0 : 1; d.v += (maal - d.v) * Math.min(1, dt * 1.5); d.a += dt * d.v * Math.PI * 2 / 90; const p = hoej(), R = p ? 100 : 82, C = [-14, 9], z = (p ? 37 : 29) + 7 * Math.sin(d.a * 2 + .6); me.x = C[0] + Math.cos(d.a) * R; me.y = C[1] + Math.sin(d.a) * R; me.z = z; me.f = z - EYE; const r = Math.hypot(me.x - C[0], me.y - C[1]); yaw = Math.atan2(-(C[0] - me.x), C[1] - me.y); pitch = Math.atan2(5 - z, r); forskyd = p ? .13 : .03; if (d.v > .002 || !dt) dirty = true;
}
const pauseTekst = () => { $('drone-pause').lastElementChild.textContent = tr(droneStop ? 'Start dronen' : 'Stop dronen'); }; $('drone-pause').onclick = () => { droneStop = !droneStop; pauseTekst(); };
// første blik: hele porttårnet og broen, set fra vejen
const stilStart = () => { const [x, y] = K.lane(-1.2, 34); if (blocked(x, y, support(x, y, 1))) goto(K.VIEWPOINTS[0]); else { stand(x, y, 1, [-17, -20, 4]); spot = null; moved = true; } };
function gaaInd(k) {                                           // en af de tre indgange
  if (k === 'kaloe') { hvor = 'ude'; $('kaloe').showModal(); return; } if (k === 'hjemme') hvor = 'hjemme';
  aabning.luk(); rejs(stilStart, false, () => { startet = performance.now(); }); if (k === 'spil') spil.vaelg();
}
$('til-start').onclick = async () => { $('vis').close(); if (spil.igang) spil.stop(); if (mode === 'ar') await setMode('walk'); startet = 0; ton(() => { startDrone(); aabning.vis(); }); };

// ---------- indpasning på stedet ----------
// gå frit: stedet følger telefonens skridt og GPS, se fri.js. friStart: begyndt, hvor man står, i stedet for ved et udsigtspunkt
const fri = lavFri(); let friVil = store.get('kalo-fri') ?? true, friStart = false, arValgt = false, gpsNr = null, gpsNej = false, skridt = lavSkridt(), skridtT = 0, friYaw = 0, vaagen = null, svagt = 0;
const oppe = () => vp.up !== undefined && !friStart, friNu = () => mode === 'ar' && (friStart || fri.igang), friTekst = () => gpsNej ? 'Gå frit rundt, og se dig for. Siden må ikke bruge din placering, så borgen følger kun dine skridt. Passer den ikke, så stå stille, og tryk Ret ind.' : svagt ? 'GPS-signalet er svagt lige nu. Gå lidt væk fra mure og træer. Passer borgen ikke, så stå stille, og tryk Ret ind.' : 'Gå frit rundt, og se dig for. Borgen følger med. Passer den ikke længere med ruinen, så stå stille, og tryk Ret ind.';
const tid_ = () => performance.now() / 1000;
function startGps() {
  if (gpsNr !== null || !navigator.geolocation) return; gpsNr = navigator.geolocation.watchPosition(p => {
    const c = p.coords, t = tid_(), foer = fri.ref; gpsNej = false; fri.gps(c.latitude, c.longitude, c.accuracy, t); const s = c.accuracy > 20 ? 1 : 0; if (s !== svagt) { svagt = s; dirty = true; }
    if (!foer && fri.ref) gemNulpunkt();
    if (mode === 'ar' && !started && friVil && (friStart || !arValgt)) { const h = fri.her(store.get('kalo-nulpunkt2'), t); if (h && Math.hypot(...h) < 260) { me.x = h[0]; me.y = h[1]; me.z = jordAr(me.x, me.y) + EYE; me.f = me.z - EYE; cal.dist = 0; if (!friStart) { friStart = true; cal.up = 0; here = undefined; moved = true; } adjust(); } }
  }, e => { if (e.code === 1) { gpsNej = true; stopGps(); dirty = true; } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
}
function stopGps() { if (gpsNr !== null) navigator.geolocation.clearWatch(gpsNr); gpsNr = null; }
// planens midte i GPS-tal huskes på telefonen, så man næste gang kan begynde hvor som helst. Kun hvis man faktisk er på Kalø
function gemNulpunkt() { if (!fri.ref || !fri.vedKaloe()) return; const g = store.get('kalo-nulpunkt2'), n = Math.min(g?.[2] ?? 0, 9), r = fri.ref; store.set('kalo-nulpunkt2', g ? [(g[0] * n + r[0]) / (n + 1), (g[1] * n + r[1]) / (n + 1), n + 1] : [...r, 1]); }
const jordAr = (x, y) => { let s = 0; for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) s += K.ground(x + a, y + b); return Math.max(s / 5, K.SEA); };      // jævnet, så en lille GPS-fejl ved graven ikke giver et hop i højden
function onMotion(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x === null) return; const t = tid_(), n = skridt(Math.hypot(a.x, a.y, a.z), t, t - skridtT); skridtT = t; if (!n || !fri.igang || !locked) return;
  fri.gaa(n, -Math.sin(friYaw), Math.cos(friYaw), t);
}
function friLaas() {                                            // borgen er rettet ind: herfra må man gå
  if (!friVil || oppe()) { fri.stop(); return; }
  const t = arTarget(), dx = t[0] - me.x, dy = t[1] - me.y, D = Math.hypot(dx, dy) || 1; me.x += dx / D * cal.dist; me.y += dy / D * cal.dist; cal.dist = 0; me.f = me.z - EYE; moved = true; here = undefined; fri.start(me.x, me.y, tid_()); gemNulpunkt(); startGps();
}
function friTick(dt) {
  if (mode !== 'ar' || !haveQ) return; tmp.set(0, 0, -1).applyQuaternion(devQ); if (Math.hypot(tmp.x, tmp.z) > .3) friYaw = Math.atan2(-tmp.x, -tmp.z) + cal.yaw; if (!locked || !fri.igang) return;
  const d = fri.tick(dt); if (d) { me.x = fri.x; me.y = fri.y; const z = jordAr(me.x, me.y) + EYE; me.z += clamp(z - me.z, -d * .6, d * .6); me.f = me.z - EYE; dirty = true; } indoors(dt);
}
let gpsVist = ''; function visGps() {                           // hvor sikkert borgens plads følger med, når man går
  const v = mode === 'ar' && locked && fri.igang, s = !v ? '' : gpsNej || !fri.fix ? 1 : svagt || fri.usikker > 5 ? 2 : fri.usikker > 2.6 ? 1 : 0, k = v ? [s, gpsNej || !fri.fix, sprog()].join() : ''; if (k === gpsVist) return; gpsVist = k; $('gps').hidden = !v; if (!v) return; $('gps').dataset.s = s; $('gps').textContent = tr(gpsNej || !fri.fix ? 'Følger dine skridt' : ['God placering', 'Nogenlunde placering', 'Usikker placering'][s]);
}
$('fri').onclick = () => { friVil = !friVil; store.set('kalo-fri', friVil); if (friVil) friLaas(); else fri.stop(); dirty = true; };
const hold = async () => { try { vaagen = await navigator.wakeLock?.request('screen'); } catch { vaagen = null; } }; document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'ar') hold(); });
let started = false, devQ = new THREE.Quaternion(), haveQ = false;
const zee = new THREE.Vector3(0, 0, 1), eul = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), upV = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
function onOrient(e) {
  if (e.alpha === null) return; const r = Math.PI / 180, o = (screen.orientation?.angle ?? window.orientation ?? 0) * r;
  eul.set(e.beta * r, e.alpha * r, -e.gamma * r, 'YXZ'); devQ.setFromEuler(eul).multiply(q1).multiply(q0.setFromAxisAngle(zee, -o)); haveQ = true; dirty = true;
}
const heading = () => { tmp.set(0, 0, -1).applyQuaternion(devQ); return Math.atan2(-tmp.x, -tmp.z); };
const arTarget = () => oppe() ? vp.look : [0, 0, 5];     // sigt efter tårnet
function place() { const t = arTarget(), h = Math.atan2(-(t[0] - me.x), t[1] - me.y); cal.yaw = h - heading(); started = true; locked = false; adjust(); }
function adjust() {
  $('adj').hidden = mode !== 'ar' || locked; dirty = true;
  if (mode !== 'ar') return;
  $('adjtext').textContent = tr(!started ? (oppe() ? 'Hold telefonen op mod den modsatte ende af borggården, og tryk på knappen.' : 'Ret kameraet mod tårnruinen, så den står midt i billedet, og tryk på knappen.') : 'Træk det gule omrids hen over tårnruinen. Knib med to fingre, til størrelsen passer. De blå linjer skal følge de lave mure.');
  $('sigt').src = `./billeder/sigt/${friStart ? 'gaard' : vp.id}.webp`; $('lock').textContent = tr(started ? 'Lås borgen fast' : oppe() ? 'Jeg sigter mod gården' : 'Jeg sigter mod tårnet'); $('reset').hidden = $('fovrow').hidden = !started;
  $('read').textContent = started ? tr('Afstand {a} m · højde {b} m · zoom {c}°', { a: tal(cal.dist, 1), b: tal(cal.up, 1), c: tal(cal.fov, cal.fov % 1 ? 1 : 0) }) : '';
  dirty = true;
}
$('lock').onclick = () => { if (!started) { if (haveQ) place(); else $('adjtext').textContent = tr('Telefonen sender ingen bevægelsesdata endnu. Bevæg den lidt, og prøv igen.'); return; } locked = true; maal('kamera-laast', 'Kamera: borgen låst fast'); if (!friStart && !moved) tried[vp.id] = { dist: +cal.dist.toFixed(2), up: +cal.up.toFixed(2) }; store.set('kalo-indpasning', tried); store.set('kalo-fov', cal.fov); setSplit(.0); friLaas(); adjust(); };
$('again').onclick = () => { locked = false; adjust(); };
$('reset').onclick = () => { cal.dist = cal.up = 0; cal.fov = 67; $('fov').value = 67; place(); };
$('fov').value = cal.fov; $('fov').oninput = e => { cal.fov = +e.target.value; adjust(); };

async function startAR() {
  try {
    window.DeviceMotionEvent?.requestPermission?.().catch(() => {});       // skridt. iPhone spørger kun én gang for begge dele
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { if (await DeviceOrientationEvent.requestPermission() !== 'granted') throw new Error('sensor'); }
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('kamera');
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    $('cam').srcObject = stream; $('cam').hidden = false; await $('cam').play(); addEventListener('deviceorientation', onOrient); addEventListener('devicemotion', onMotion); hold(); if (friVil && store.get('kalo-nulpunkt2')) startGps(); store.set('kalo-kamera', true); maal('kamera-i-gang', 'Kamera: gik i gang'); return true;
  } catch (e) { maal('kamera-fejl-' + (e.message === 'sensor' ? 'bevaegelse' : 'kamera'), 'Kamera: fik ikke lov (' + (e.message === 'sensor' ? 'bevægelse' : 'kamera') + ')');
    const closed = !isSecureContext || self !== top || !navigator.mediaDevices; $('noarhead').textContent = tr(closed ? 'Kameraet er ikke tilgængeligt her' : 'Siden mangler din tilladelse');
    $('noartext').textContent = tr(closed ? 'Her er der ikke adgang til kamera og bevægelsessensorer. Åbn kaloeslot.dk i Safari på telefonen.' : e.message === 'sensor' ? 'Siden skal have lov til at bruge telefonens bevægelsessensorer. Luk fanen, åbn siden igen, og tryk Tillad.' : 'Kameraet kunne ikke startes. Giv Safari lov til at bruge kameraet for denne side, og prøv igen.');
    stopAR(); $('noar').showModal(); return false;
  }
}
function stopAR() { stream?.getTracks().forEach(t => t.stop()); stream = null; $('cam').srcObject = null; $('cam').hidden = true; removeEventListener('deviceorientation', onOrient); removeEventListener('devicemotion', onMotion); stopGps(); fri.stop(); friStart = false; vaagen?.release?.(); vaagen = null; haveQ = false; }

// ---------- visninger ----------
async function setMode(m) {
  if (m === 'ar' && mode !== 'ar' && !await startAR()) return;
  if (m !== 'ar') stopAR();
  mode = m; locked = started = false; keys.clear(); if (m === 'ar') setFly(false, true); goto(vp); arValgt = false; adjust(); resize();
}
const aabnKamera = () => { if ($('kaloe').open) $('kaloe').close(); if (rundtur?.igang) rundtur.stop(); stopTur(); if (drone || glid) stilStart(); aabning.luk(); startet ||= performance.now(); setMode('ar'); };
$('kaloe-start').onclick = aabnKamera; $('kaloe-luk').onclick = () => $('kaloe').close(); $('kaloe-note').hidden = touchy; $('kaloe-start').hidden = !touchy;
$('kam').onclick = () => { if (mode === 'ar') setMode('walk'); else if (touchy && store.get('kalo-kamera')) aabnKamera(); else $('kaloe').showModal(); }; $('udforsk').onclick = () => { if (mode === 'ar') setMode('walk'); else openPlaces(); };
 const pace = r => { run = r; if (flying) setFly(false); }; $('gaa').onclick = () => pace(false); $('lob').onclick = () => pace(true); $('flyv').onclick = () => { if (spil.laast()) return nej(); if (!flying) { if (here) { me.z = 24; pitch = -.5; } else me.z += 6; setFly(true); if (!cmpKept) cmp = false; moved = true; } };
$('cmp').onclick = () => { idag = false; cmp = cmpWish = cmpKept = !cmpOn(); if (cmp && (split < .1 || split > .9)) setSplit(.5); dirty = true; };
const setBrick = v => { brick = v; store.set('kalo-mursten', v); paint(); };
$('ov-mur').onclick = () => setBrick(true); $('ov-klods').onclick = () => setBrick(false); $('kv-fuld').onclick = () => setQuality('fuld'); $('kv-let').onclick = $('hint-ja').onclick = () => setQuality('let');
$('hint-nej').onclick = () => { $('hint').hidden = true; store.set('kalo-hint', false); }; $('visning').onclick = () => { menuTekst(); keys.clear(); $('vis').showModal(); }; const menuTekst = () => { $('fps').textContent = fps ? tr('Målt under bevægelse: cirka {x} billeder i sekundet', { x: Math.round(fps) }) : ''; note(); $('styring').textContent = tr(touchy ? 'Bevæg dig med cirklen, og træk på billedet for at se dig om. Løb er cirka tre gange så hurtigt som Gå. Når du flyver, bruger du Op og Ned. Tryk på folk med gul kant for at høre om stedet.' : 'Piletaster eller WASD: gå. R: løb til og fra. Hold Shift nede: løb så længe. Træk med musen: se dig om. F: flyv til og fra. E og Q: op og ned. 1 til 6: udsigtspunkter. M: vælg sted. C: før og nu. N: nat og dag. V: vinter. Y: næste tid. T: flyveture. L: musik. I: læs om stedet.'); }; $('vis-luk').onclick = () => $('vis').close();
$('ved-mere').onclick = () => { $('about').showModal(); $('about').scrollTop = 0; }; $('ved-luk').onclick = () => saetVed(false); function saetVed(v) { vedLag = v; if (v) { idag = false; cmp = false; } $('ved').setAttribute('aria-pressed', v); $('vedboks').hidden = !v; document.body.classList.toggle('vedlag', v); paint(); }
$('ved').onclick = () => { const v = !vedLag; ton(() => saetVed(v)); }; $('close').onclick = () => $('about').close(); $('noarok').onclick = () => $('noar').close();

function setSplit(v) { split = clamp(v, 0, 1); $('split').classList.toggle('kunr', split < .14); $('split').classList.toggle('kunl', split > .86); $('split').style.left = clamp(split * innerWidth, 32, innerWidth - 32) + 'px'; $('knob').setAttribute('aria-valuenow', Math.round(split * 100)); dirty = true; }
$('knob').onpointerdown = e => { e.currentTarget.setPointerCapture(e.pointerId); e.stopPropagation(); };
$('knob').onpointermove = e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) { hjaelp?.gjort('skyder'); setSplit(e.clientX < 40 ? 0 : e.clientX > innerWidth - 40 ? 1 : e.clientX / innerWidth); } };
$('knob').onkeydown = e => { const d = { ArrowLeft: -.05, ArrowRight: .05 }[e.key]; if (d) { setSplit(split + d); e.preventDefault(); e.stopPropagation(); } };

// ---------- fri bevægelse ----------
const keys = new Set(), stick = { x: 0, y: 0 }, RAD = .28; let here;
const bbox = o => { const xs = o.q.map(p => p[0]), ys = o.q.map(p => p[1]); return { ...o, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
const AARENE = [1313, 1400, 1500, 1672], alle = { solid: [...K.solids.castle, ...K.solids.both].map(bbox), floor: K.floors.map(bbox), rooms: K.ROOMS.map(bbox) }; let solid, floor, rooms, aar = AARENE.find(y => y === store.get('kalo-aar')) ?? 1400, frost = store.get('kalo-vinter') ? 1 : 0, frostWish = frost;
const nuFindes = o => K.iAar(o, aar); const udvalg = () => { solid = alle.solid.filter(nuFindes); floor = alle.floor.filter(nuFindes); rooms = alle.rooms.filter(nuFindes); }; udvalg();
// om vinteren bærer isen på vigen og dammene
const jord = (x, y) => { const g = K.ground(x, y); return frostWish ? Math.max(g, K.SEA + .02, K.nyere() && K.PONDS.some(q => K.inside([x, y], q)) ? K.POND + .02 : -99) : g; };
const near = (s, x, y, r) => x > s.x0 - r && x < s.x1 + r && y > s.y0 - r && y < s.y1 + r;
const support = (x, y, f) => { let h = jord(x, y); if (h > f + .6) h = -99; for (const s of floor) if (near(s, x, y, 0) && K.inside([x, y], s.q)) { const z = s.h(x, y); if (z <= f + .8 && z > h) h = z; } return h < -90 ? jord(x, y) : h; };
const blocked = (x, y, f = support(x, y, .3)) => (!frostWish && K.ground(x, y) < K.SEA + .3) || Math.hypot(x, y) > 1900 || solid.some(s => s.z1 > f + .55 && s.z0 < f + 1.8 && near(s, x, y, RAD) && K.polyDist([x, y], s.q) < RAD);
// husenes grundflader: står man på jorden uden for dem, er man ude, uanset hvordan rummene er tegnet
const houses = ['hall', 'chapel', 'frue', 'kitchen', 'scribe', 'house9', 'house8', 'tower', 'gate', 'north'].map(k => K.pt(K.PLAN[k])).concat([K.SMEDJE]), round = K.P(...K.PLAN.round);
const gang = K.pt([[1051, 1010], [1092, 1010], [1092, 1080], [1058, 1080]]), underRoof = (x, y) => houses.some(h => K.inside([x, y], h)) || Math.hypot(x - round[0], y - round[1]) < 2.7;
const roomAt = () => { let b = null; const out = me.f < 1.5 && !underRoof(me.x, me.y); for (const r of rooms) if (!out && me.f > r.z - .5 && me.f < r.z + (r.hoej ??= r.name.startsWith('Hovedtårnet') ? 5.4 : 2.6) && near(r, me.x, me.y, 0) && K.inside([me.x, me.y], r.q) && (!b || r.z > b.z || (r.z === b.z && r.x1 - r.x0 < b.x1 - b.x0))) b = r; if (!b && here && !out && me.f < 21 && (underRoof(me.x, me.y) || K.inside([me.x, me.y], gang))) b = here; return b; };      // i døre, trapper og gange husker man det sidste rum
let run = false;                                                 // løb i stedet for gang
function stand(x, y, f, to) { glid = null; if (drone) slutDrone(); if (tur) stopTur(); setFly(false, true); me.x = x; me.y = y; me.f = support(x, y, f); me.z = me.f + EYE; if (to) aim(me, to); here = undefined; dirty = true; if (vr?.aktiv) vrHen = true; }
function setFly(v, keep) {
  flying = v; dirty = true; if (v || keep || mode !== 'walk') return;
  me.f = support(me.x, me.y, me.z - 1); for (let r = 0; r < 400 && blocked(me.x, me.y, me.f); r++) { const a = r * 2.4, d = Math.sqrt(r) * .3, x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d, f = support(x, y, me.f); if (!blocked(x, y, f)) { me.x = x; me.y = y; me.f = f; } }
}
for (const [id, k] of [['op', 'up'], ['ned', 'down']]) { const b = $(id); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); keys.add(k); hjaelp?.gjort('op'); }; b.onpointerup = b.onpointercancel = () => keys.delete(k); b.onkeydown = e => { if (e.key === 'Enter') keys.add(k); }; b.onkeyup = b.onblur = () => keys.delete(k); }
const CODE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run', KeyE: 'up', Space: 'up', KeyQ: 'down' };
const optaget = () => !!(drone || glid || rundtur?.igang); addEventListener('keydown', e => {
  if (rundtur?.igang && e.code === 'Escape') return rundtur.stop(); if (optaget() || e.repeat || e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || mode !== 'walk') return; if (tur) { if (e.code === 'Escape') stopTur(); else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('tur-spil').click(); } return; } const n = +(e.code.match(/^(?:Digit|Numpad)(\d)$/)?.[1] ?? NaN), b = e.key?.toLowerCase();
  if (spil.laast() && (n >= 1 || 'fty'.includes(b) && b)) nej(); else if (n >= 1 && n <= K.VIEWPOINTS.length) pick(K.VIEWPOINTS[n - 1]); else if (b === 'i') $('mere').click(); else if (b === 'f') flying ? setFly(false) : $('flyv').click(); else if (b === 'r') pace(flying || !run); else if (b === 'c') $('cmp').click(); else if (b === 'n') $('nat').click(); else if (b === 'v') $('vinter').click(); else if (b === 'y') tidTil(TIDER[(TIDER.indexOf(tidNu()) + 1) % 4]); else if (b === 'l') musik.skift(); else if (b === 't') openTure(); else if (b === 'm') { e.preventDefault(); openPlaces(); }
});
addEventListener('keydown', e => { const c = CODE[e.code]; if (c && !optaget() && !['tid', 'nav'].includes(e.target.parentElement?.id) && e.target.tagName !== 'SELECT' && !e.ctrlKey && !e.metaKey && mode === 'walk' && !document.querySelector('dialog[open]') && !(e.code === 'Space' && e.target.tagName === 'BUTTON')) { keys.add(c); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(CODE[e.code])); addEventListener('blur', () => keys.clear());
function walk(dt) {
  const has = k => keys.has(k) ? 1 : 0; let f = has('f') - has('b') - stick.y, s = has('r') - has('l') + stick.x; const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n; }
  const v = (flying ? (16 + Math.max(0, me.z) * .35) * (keys.has('run') ? 2.4 : 1) : run || keys.has('run') ? (here ? 6 : 10) : 3.2) * dt, sn = Math.sin(yaw), cs = Math.cos(yaw), dx = (-sn * f + cs * s) * v, dy = (cs * f + sn * s) * v;
  if (flying) { me.x = clamp(me.x + dx, -1900, 1900); me.y = clamp(me.y + dy, -1900, 1900); me.z = clamp(me.z + (f * Math.sin(pitch) + (has('up') - has('down'))) * v, Math.max(jord(me.x, me.y), K.SEA) + 1.2, 260); }
  else { const st = Math.max(1, Math.ceil(v / .25)); for (let i = 0; i < st; i++) { if (!blocked(me.x + dx / st, me.y, me.f)) me.x += dx / st; if (!blocked(me.x, me.y + dy / st, me.f)) me.y += dy / st; const h = support(me.x, me.y, me.f); me.f = Math.max(h, me.f - Math.max(.25, dt * 5 / st)); } const g = me.f + EYE + lift; me.z += (g - me.z) * Math.min(1, dt * 9); if (Math.abs(g - me.z) > .005) dirty = true; }
  if (f || s || has('up') || has('down')) { dirty = true; if (f || s) { hjaelp?.gjort('gaa'); maal('gik-selv', 'Gik selv rundt'); } if (!moved) { moved = true; lift = 0; if (!cmpKept) cmp = false; } }
  if (idag && !kanIdag()) { besked(tr('Her er intet tilbage i dag. Du ser borgen, som den kan have været.')); ton(() => { idag = false; dirty = true; }); }
}
{ const el = $('stick'), nub = el.firstElementChild, set = (x, y) => { stick.x = x; stick.y = y; nub.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
  const mv = e => { const r = el.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width * .4), y = (e.clientY - r.top - r.height / 2) / (r.width * .4); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } set(x, y); };
  el.onpointerdown = e => { el.setPointerCapture(e.pointerId); mv(e); }; el.onpointermove = e => { if (el.hasPointerCapture(e.pointerId)) mv(e); }; el.onpointerup = el.onpointercancel = () => set(0, 0); }

// ---------- vælg sted ----------
const GROUPS = lavGrupper(alle.rooms), PLACES = GROUPS.flatMap(g => g[1]), isView = p => K.VIEWPOINTS.includes(p), nej = () => spil.sig(tr('I spillet skal I selv gå derhen')), btn = new Map(), oversaet = [];
const pick = (p, saa) => { if ($('steder').open) $('steder').close(); if (spil.laast()) return nej(); maal('sted-' + slug(p.name), 'Sted: ' + p.name); const stil = () => p.at && !p.q ? goto(p) : gotoRoom(p); mode === 'ar' ? stil() : rejs(stil, !!p.q, saa, navn(p)); };
for (const [title, list] of GROUPS) { const g = document.createElement('section'), t = document.createElement('h3'), d = document.createElement('div'); g.className = 'gruppe'; d.className = 'kortgitter'; oversaet.push([t, title]); g.append(t, d); $('liste').append(g);
  for (const p of list) { const b = document.createElement('button'), i = document.createElement('img'), n = document.createElement('b'), s = document.createElement('span'); b.className = 'stedkort'; i.alt = ''; i.loading = 'lazy'; i.width = 320; i.height = 200; b.append(i, n, s); oversaet.push([n, p], [s, LINJE[p.name] ?? '']); b.onclick = () => pick(p); d.append(b); btn.set(p, b); } }
const current = () => mode === 'ar' ? vp : here ?? (moved ? null : spot);
const kortTekst = () => { $('steder-navn').textContent = tr(spil?.laast() ? 'Kort' : mode === 'ar' ? 'Hvor står du?' : 'Hvor vil du hen?'); $('korthint').textContent = tr(spil?.laast() ? 'Den blå pil viser, hvor I er.' : mode === 'ar' ? 'Tallene viser, hvor du skal stille dig.' : 'Tryk på kortet for at stille dig der.'); }, stedTekst = () => oversaet.forEach(([e, p]) => { e.textContent = tr(typeof p === 'string' ? p : navn(p)); });
function openPlaces() { if (optaget()) return; const ar = mode === 'ar', c = current(); hjaelp?.gjort('sted'); hjaelp?.gjort('rundt'); $('steder').classList.toggle('kunkort', spil.laast()); $('vises').hidden = ar || spil.igang; btn.forEach((b, p) => { b.hidden = !nuFindes(p) || ar && !isView(p); const u = billede(p, aar), i = b.firstElementChild; if (!b.hidden && i.getAttribute('src') !== u) i.src = u; b.setAttribute('aria-current', p === c); }); $('liste').querySelectorAll('section').forEach(s => { s.classList.toggle('tom', ![...s.querySelectorAll('button')].some(b => !b.hidden)); }); kortTekst(); keys.clear(); $('steder').showModal(); $('steder').scrollTop = 0; }
$('sted').onclick = openPlaces; $('steder-luk').onclick = () => $('steder').close();
for (const id of ['steder', 'vis', 'about', 'skilt', 'gedboks', 'side', 'kaloe']) $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).close(); });   // tryk ved siden af lukker

// ---------- træk og knib ----------
const touch = new Map();
let ned = null, kigget = 0;
$('gl').onpointerdown = e => { ned = touch.size ? null : [e.clientX, e.clientY, performance.now()]; $('gl').setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); };
$('gl').onpointerup = e => { touch.delete(e.pointerId); if (ned && !optaget() && Math.hypot(e.clientX - ned[0], e.clientY - ned[1]) < 9 && performance.now() - ned[2] < 600 && !(mode === 'walk' && spil.ramt(e.clientX, e.clientY, touchy ? 34 : 18))) { const s = ramt(e.clientX, e.clientY, touchy ? 34 : 22); const G = gedRamt(e.clientX, e.clientY, touchy ? 26 : 14); if (G && (!s || G < Math.hypot(s.at[0] - me.x, s.at[1] - me.y))) spil.egenGed ? spil.nu.gedKlik() : visGed(); else if (s && !spil.egenGed) visSkilt(s); } ned = null; }; $('gl').onpointercancel = e => { touch.delete(e.pointerId); ned = null; };
$('gl').onpointermove = e => {
  const p = touch.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && !optaget()) $('gl').classList.toggle('klik', spil.ramt(e.clientX, e.clientY, 12, true) || !!ramt(e.clientX, e.clientY, 20, true) || !!gedRamt(e.clientX, e.clientY, 8)); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1], k = 2 * Math.tan(cam.fov * Math.PI / 360) / innerHeight;
  if (mode === 'ar') {
    if (started && !locked) { const t = arTarget(), D = Math.max(3, Math.hypot(t[0] - me.x, t[1] - me.y) - cal.dist);
      if (touch.size === 2) { const o = [...touch].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 20 && b > 20) cal.dist = clamp(cal.dist + D * (1 - a / b), -15, Math.min(15, D + cal.dist - 6)); }
      else { cal.yaw += dx * k; cal.up = clamp(cal.up + dy * k * D, -6, 6); }
      adjust(); }
  } else if (drone) { drone.a -= dx * .006; } else if (glid) { /* kameraet flyver selv */ } else if (tur) { glance[0] = clamp(glance[0] + dx * k, -2.4, 2.4); glance[1] = clamp(glance[1] + dy * k, -1, 1); } else { yaw += dx * k; pitch = clamp(pitch + dy * k, -1.45, 1.45); if ((kigget += Math.abs(dx) + Math.abs(dy)) > 90) hjaelp?.gjort('kig'); }
  touch.set(e.pointerId, [e.clientX, e.clientY]); dirty = true;
};

// ---------- infostandere ----------
let visSkilte = store.get('kalo-skilte') ?? true; const proj = new THREE.Vector3(), straale = new THREE.Raycaster();
const skiltFindes = (s, old) => visSkilte && !old && nuFindes(s);        // ruinen i dag er uden folk
function stilSkilte(old) {                                     // inde ses kun rummets eget skilt, ude ses skiltene i nærheden
  for (const s of STANDERE) { const d = Math.hypot(s.at[0] - me.x, s.at[1] - me.y, s.hz - me.z), her = s.inde ? !!here && here.name === s.rum : !here || d < 14; s.o.visible = skiltFindes(s, old) && !drone && her && d < (s.inde ? 14 : mode === 'ar' || tur ? 40 : flying ? 110 : 42); { const k = d < 5 ? .2 + d * .034 : Math.max(.37, Math.min(2, d * .018)); s.skive.scale.setScalar(k); s.skive.position.y = s.hoej + .17 + k * .5; } if (s.F) s.F.g.visible = Math.hypot(s.at[0] - hoved.x, s.at[1] + hoved.z) > .62 || Math.abs(s.gulv + 1 - hoved.y) > 1.6; if (spil?.egenGed) s.o.visible = false; }
}
const taet = () => { if (!visSkilte || idag || optaget() || flying || mode !== 'walk' || tur) return null; let b = null, m = 4.5; for (const s of STANDERE) if (skiltFindes(s, false) && (!s.inde || here?.name === s.rum) && Math.abs(s.hz - me.z) < 1.3) { const d = here && here.name === s.rum ? .1 : Math.hypot(s.at[0] - me.x, s.at[1] - me.y); if ((!here || s.inde) && d < m) { m = d; b = s; } } return b; };
const faste = () => aar === 1313 ? [borg13] : aar === 1672 ? [borg72] : [castle.body, castle.tower, ...(aar === 1500 ? [skriver] : [])];      // det, der kan skjule skilte, ged og mønter
function ramt(x, y, tol, let_) {                               // skiltet under fingeren, hvis der ikke er en mur imellem
  const old = mode === 'ar' ? false : x < delt() * innerWidth; let b = null, m = 1e9; stilSkilte(old);
  for (const s of STANDERE) { if (!s.o.visible) continue; let d = 1e9, dyb = 1; for (const [h, r] of [[s.skive.position.y, s.skive.scale.x / 2], [s.hoej * .9, .16], [s.hoej * .68, .27], [s.hoej * .42, .27], [s.hoej * .16, .24]]) { proj.copy(K.V3(...s.at, s.gulv + h)); const D = proj.distanceTo(cam.position); proj.project(cam); if (proj.z > 1) continue; const px = (proj.x + 1) / 2 * innerWidth, py = (1 - proj.y) / 2 * innerHeight, R = r / D / Math.tan(cam.fov * Math.PI / 360) * innerHeight / 2, e = Math.hypot(px - x, py - y) - R; if (e < d) { d = e; dyb = D; } } if (d < tol) { const v = Math.max(0, d) + dyb * .5; if (v < m) { m = v; b = s; } } }
  if (!b || let_) return b; const til = K.V3(...b.at, b.hz), v = til.sub(cam.position), L = v.length(); straale.set(cam.position, v.normalize()); straale.far = L - .3; const mure = (old ? [ruin] : faste()).flatMap(g => g.children); return straale.intersectObjects(mure, false).length ? null : b;
}
// geden: find hende, og klik
let slukFyr = null, fundet = store.get('kalo-ged') ?? 0;
function gedRamt(x, y, tol) {                                 // afstanden til geden, hvis hun står under fingeren og ikke er skjult
  if (!ged.klar || mode !== 'walk' || x < delt() * innerWidth) return 0; const c = K.V3(ged.x, ged.y, ged.z + .55), D = c.distanceTo(cam.position); if (D > 250) return 0; proj.copy(c).project(cam); if (proj.z > 1) return 0;
  const R = .62 / D / Math.tan(cam.fov * Math.PI / 360) * innerHeight / 2; if (Math.hypot((proj.x + 1) / 2 * innerWidth - x, (1 - proj.y) / 2 * innerHeight - y) > Math.max(R, Math.min(R + tol, tol * 1.6))) return 0;
  straale.set(cam.position, c.sub(cam.position).normalize()); straale.far = D - .7; const ting = [...faste(), ...(aar === 1313 ? [] : [bridge]), lands[aar]].flatMap(g => g.isMesh ? [g] : g.children); return straale.intersectObjects(ting, false).length ? 0 : D;
}
function visGed() {
  fundet++; store.set('kalo-ged', fundet); $('ged-antal').textContent = fundet === 1 ? tr('Første gang du finder hende!') : tr('Du har nu fundet hende {x} gange.', { x: tal(fundet) }); ged.hop = 3; ged.hvil = Math.max(ged.hvil, 3); keys.clear(); if (tur) tur.play = false;
  $('fyr').hidden = false; slukFyr?.(); slukFyr = fyrvaerkeri($('fyr'), matchMedia('(prefers-reduced-motion: reduce)').matches); $('gedboks').showModal(); $('gedboks').scrollTop = 0;
}
$('side-knap').onclick = () => { $('vis').close(); $('side').showModal(); $('side').scrollTop = 0; };
$('ged-luk').onclick = () => $('gedboks').close(); $('gedboks').addEventListener('close', () => { slukFyr?.(); slukFyr = null; $('fyr').hidden = true; ged.hvil = 0; ged.til = 26; ged.flugt = 9; ged.hop = 0; if (tur && !tur.done) tur.play = true; });
const VEDFARVE = { 'Det ved vi': '#1d7f72', 'Det er gæt': 'repeating-linear-gradient(135deg,#efe9dc 0 3px,#b9afa0 3px 5px)' };
function visSkilt(s) {
  hjaelp?.gjort('person'); maal('person-' + slug(s.navn), 'Person: ' + s.navn);
  $('skilt-navn').textContent = tr(s.navn); $('skilt-hvad').textContent = tr(s.hvad); $('skilt-dele').replaceChildren(...[['Det ved vi', s.ved], ['Det er gæt', s.gaet], ['I dag', s.idag]].filter(d => d[1]).flatMap(([h, t]) => { const a = document.createElement('h3'), b = document.createElement('p'); if (VEDFARVE[h]) { const i = document.createElement('i'); i.style.background = VEDFARVE[h]; a.append(i); } a.append(tr(h)); b.textContent = tr(t); return [a, b]; })); $('skilt-kilde').innerHTML = medLinks(tr('Kilder: {x}', { x: s.k.map(k => tr(k, null, true)).join('; ') })); keys.clear(); if (tur) tur.play = false; $('skilt').showModal(); $('skilt').scrollTop = 0;
}
$('skilt-luk').onclick = () => $('skilt').close(); $('skilt-ved').onclick = () => { $('skilt').close(); if (!vedLag) ton(() => saetVed(true)); }; $('skilt').addEventListener('close', () => { if (tur && !tur.done) tur.play = true; }); $('mere').onclick = () => { const s = taet(); if (s) visSkilt(s); };
const setSkilte = v => { visSkilte = v; store.set('kalo-skilte', v); $('is-til').setAttribute('aria-pressed', v); $('is-fra').setAttribute('aria-pressed', !v); dirty = true; }; $('is-til').onclick = () => setSkilte(true); $('is-fra').onclick = () => setSkilte(false); setSkilte(visSkilte);

// ---------- kort ----------
const dots = []; for (const map of [$('mini'), $('stort')]) { const NS = 'http://www.w3.org/2000/svg', mk = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); map.append(e); return e; }, T = 1.42, X = x => 86 + x * T, Y = y => 98 - y * T;
  const poly = (q, f) => mk('polygon', { points: q.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' '), fill: f }), pl = K.PLAN;
  poly(K.pt(pl.edge), '#d9ceb2');  [pl.hall, pl.chapel, pl.frue, pl.kitchen, pl.scribe, pl.house9, pl.house8].forEach(q => poly(K.pt(q), '#c08a6b')); kortmure.filter(s => s.z0 < .5 && s.z1 > 1.3).forEach(s => poly(s.q, '#4d5a5a')); K.solids.both.forEach(s => poly(s.q, '#4d5a5a'));
  K.VIEWPOINTS.forEach((v, i) => { mk('circle', { cx: X(v.at[0]), cy: Y(v.at[1]), r: 6.5, fill: '#ffd23f', stroke: '#10242b' }); const t = mk('text', { x: X(v.at[0]), y: Y(v.at[1]) + 3.6, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#10242b' }); t.textContent = i + 1; });
  const n = mk('g', { transform: `translate(14 17) rotate(${K.PLAN_RIGHT_BEARING - 90 > 0 ? 0 : 90 - K.PLAN_RIGHT_BEARING})` }); n.innerHTML = '<path d="M0-11 5 6 0 3-5 6Z" fill="#10242b"/>';
  const lab = mk('text', { x: 27, y: 16, 'font-size': 11, 'font-weight': 700, fill: '#10242b' }); lab.textContent = 'N';
  const dot = mk('path', { d: 'M0-9 6 6 0 3-6 6Z', fill: '#1277a8', stroke: '#fff', 'stroke-width': 1.5 });
  map.onclick = e => { if (spil.laast()) { $('steder').close(); return nej(); } const m = map.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m), x = (p.x - 86) / T, y = (98 - p.y) / T, v = K.VIEWPOINTS.find(v => Math.hypot(v.at[0] - x, v.at[1] - y) < 5); if (v) goto(v); else if (mode === 'ar') return; else if (flying) { me.x = x; me.y = y; } else { stand(x, y, 1); me.z = 1.2; setFly(false); stand(me.x, me.y, me.f); spot = null; moved = true; if (!cmpKept) cmp = false; } $('steder').close(); dirty = true; };
  dots.push(() => dot.setAttribute('transform', `translate(${X(me.x)} ${Y(me.y)}) rotate(${-yaw * 180 / Math.PI})`)); }
window.moveDot = () => dots.forEach(f => f());

// ---------- rum og lys ----------
let gloom = 0, seen = 3;
function indoors(dt) {
  const r = flying && !tur ? null : roomAt(); if (r !== here) { here = r; dirty = true; }
  if (r) { const part = r.aar === 1313 ? borg13 : r.liv ? liv : r.name.startsWith('Hovedtårnet') || iTaarn(r) ? castle.tower : castle.body; r.lys ??= clamp(.95 / level(part, r), 1.9, 14); r.lysNat ??= clamp(.44 / level(part, r, 1, DAG[1], FAK), 3, 16); const want = r.lys * Math.pow(r.lysNat / r.lys, night); if (Math.abs(seen - want) > .02) { seen += (want - seen) * Math.min(1, gloom < .05 ? 1 : dt * 3); dirty = true; } }
  if (r?.lys) shared.uRum.value.setRGB(1, .88, .70).multiplyScalar(.95 / Math.pow(r.lys, 1 - night) / Math.pow(r.lysNat, night) * 1.25);
  const t = r ? 1 : 0; if (Math.abs(t - gloom) > .004) { gloom += (t - gloom) * Math.min(1, dt * 3); dirty = true; } else gloom = t;
}
function lighting() {
  const g = mode === 'walk' || fri.igang ? gloom : 0, ude = 1.5 * (1 - .24 * frost) * Math.pow(4.4, mode === 'walk' ? night : 0), e = ude * Math.pow(seen / ude, g);                    // e: øjets tilvænning
  sun.intensity = 4.4 * (1 - .42 * frost) * Math.pow(.17 / 4.4, night * night * (3 - 2 * night)) * (1 - .78 * g);           // solpletter indendørs må ikke brænde ud
  gl.toneMappingExposure = e; shared.uExp.value = 1 + g * .35; shared.uMin.value.setRGB(.062, .060, .056).multiplyScalar(1.5 / e * (1 + g * 2.2) * (1 - .55 * night));
  lamp.intensity = g * 7 / e * (1 - .6 * night); lamp.position.copy(hoved); lamp.position.y -= .3;
}

// ---------- flyveture ----------
// ture.json er beregnet af bake/ture.py: plads og blik ti gange i sekundet, udjævnet og prøvet mod murene
let tur = null, ture = null, roll = 0, zoom = 0, glance = [0, 0]; const TURE = [
  ['Ankomsten', 'Fra kysten over dæmningen, forbi ladegården og ridebanen, over broen og ind i borggården.'],
  ['Rundt om borgen', 'I luften om ladegården, voldgravene, murene og tårnene, og til sidst hen over tagene.'],
  ['Livet i gårdene', 'Porttårn, smedje og rundt tårn i forgården. Derefter boder, dyr, småhuse og skriverstue.'],
  ['Østfløjen og hovedtårnet', 'Bøssekælder, stor sal og kapel, og så op gennem tårnet til udkigsposten.'],
  ['Vægtergang, køkken og fruerstue', 'Den overdækkede gang på muren, hjørnetårnet, stegers, brønden og herskabets rum.']];
const TURE13 = [
  ['Ankomsten', 'Fra kysten over dæmningen, forbi forborgen og over træbroen til byggepladsen.'],
  ['Rundt om borgen', 'I luften om graven, ringmuren og de to tårne, og til sidst hen over gården.'],
  ['På byggepladsen', 'Gennem porten, forbi mursten og kalk, ind i begge tårne og op på muren.']], turNu = () => aar === 1672 ? TURE72 : aar === 1313 ? TURE13 : TURE;
const TURE72 = [
  ['Ankomsten', 'Fra kysten over dæmningen, ad den nye vej forbi vognene og ind i slottet, der er ved at blive revet ned.'],
  ['Rundt om borgen', 'I luften om havnen, skibet, de halve mure og tårnet.'],
  ['På byggepladsen', 'Gennem porten og rundt mellem stakkene af rensede sten.']];
const turnavne = () => aar !== 1400 ? turNu() : TURE.map(([n, x]) => [n, x.replace('forbi ladegården og ridebanen', 'op over øen forbi forborgen').replace('I luften om ladegården, voldgravene', 'I luften om forborgen, voldgravene').replace('boder, dyr, småhuse og skriverstue', 'boder, dyr og småhuse')]);
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const turfil = {}, hentTure = async () => { const y = aar; ture = turfil[y] ??= await (await fetch(`./ture${y}.json`)).json(); };
async function openTure() { if (mode === 'ar') await setMode('walk'); await hentTure(); $('turliste').replaceChildren(); if (true) turnavne().forEach(([n, x], i) => { const b = document.createElement('button'); for (const [e, v] of [['i', i + 1], ['b', tr(n)], ['small', mmss(ture[i].n / 10)], ['span', tr(x)]]) { const q = document.createElement(e); q.textContent = v; b.append(q); } b.onclick = () => { $('ture').close(); startTur(i); }; $('turliste').append(b); }); keys.clear(); if (tur) tur.play = false; $('ture').showModal(); }
async function startTur(i) { await hentTure(); maal('flyvetur-' + (i + 1), 'Flyvetur ' + (i + 1)); idag = false; glid = null; if (drone) slutDrone(); tur = { i, d: ture[i], t: 0, play: true }; flying = true; moved = true; here = undefined; lift = 0; glance = [0, 0]; document.body.classList.add('tur'); $('rejse').hidden = false; $('tur-navn').textContent = tr(turNu()[i][0]); ride(0); seen = 3; gloom = 0; dirty = true; }
function stopTur() { if (!tur) return; tur = null; roll = zoom = 0; document.body.classList.remove('tur'); $('rejse').hidden = true; if (me.z - K.ground(me.x, me.y) < 9 || here) { me.z = me.f + EYE; setFly(false); } else flying = true; here = undefined; dirty = true; }
function ride(dt) {                                          // Catmull-Rom mellem ti punkter i sekundet, så bevægelsen er blød ved enhver billedhastighed
  const { d } = tur; if (tur.play) { tur.t += dt; if (tur.t >= (d.n - 1) / 10) { tur.t = (d.n - 1) / 10; tur.play = false; tur.done = true; } } const s = tur.t * 10, k = Math.min(d.n - 2, Math.floor(s)), u = s - k, at = (c, j) => d[c][clamp(j, 0, d.n - 1)], cr = c => { const a = at(c, k - 1), b = at(c, k), e = at(c, k + 1), f = at(c, k + 2); return .5 * (2 * b + (e - a) * u + (2 * a - 5 * b + 4 * e - f) * u * u + (3 * b - a - 3 * e + f) * u * u * u); };
  me.x = cr('x'); me.y = cr('y'); me.z = cr('z'); me.f = me.z - EYE; const drag = touch.size > 0; if (!drag) glance = glance.map(v => v * Math.exp(-dt * 1.6)); yaw = cr('a') + glance[0]; pitch = clamp(cr('b') + glance[1], -1.45, 1.45); roll = cr('r'); zoom = cr('f'); if (tur.play || drag || Math.abs(glance[0]) + Math.abs(glance[1]) > .001) dirty = true;
  if (document.activeElement !== $('tur-pos') || tur.play) $('tur-pos').value = tur.t * 10 / (d.n - 1); const c = tr('{a} af {b}', { a: mmss(tur.t), b: mmss(d.n / 10) }); if ($('tur-tid').textContent !== c) $('tur-tid').textContent = c; const p = tur.done ? '↻' : tur.play ? '❚❚' : '►', q = tr(tur.done ? 'Se turen igen' : tur.play ? 'Pause' : 'Fortsæt'); if ($('tur-spil').textContent !== p) $('tur-spil').textContent = p; if ($('tur-spil').ariaLabel !== q) $('tur-spil').ariaLabel = q;
}
$('turknap').onclick = () => { $('steder').close(); openTure(); }; $('ture-luk').onclick = () => $('ture').close(); $('tur-stop').onclick = stopTur; $('tur-naeste').onclick = () => startTur((tur.i + 1) % turNu().length); $('tur-spil').onclick = () => { if (tur.done) { tur.t = 0; tur.done = false; tur.play = true; } else tur.play = !tur.play; dirty = true; }; $('tur-pos').oninput = e => { tur.t = e.target.value * (tur.d.n - 1) / 10; tur.done = false; ride(0); dirty = true; };
$('ture').addEventListener('click', e => { if (e.target === $('ture')) $('ture').close(); }); $('ture').addEventListener('close', () => { if (tur && !tur.done) tur.play = true; });

// ---------- nat og dag ----------
// månen står, hvor solen stod, så skygger og beregnet lys passer til begge
let night = store.get('kalo-nat') ? 1 : 0, nightWish = night, alive = !matchMedia('(prefers-reduced-motion: reduce)').matches; const sunDay = new THREE.Color('#ffdfb4'), moon = new THREE.Color('#a9c2f0'), DAG = [.034, .050, .082], FAK = .30, vinterSol = new THREE.Color('#f3f1ec');
function dusk() {
  const n = night, k = n * n * (3 - 2 * n), v = frost * frost * (3 - 2 * frost), mix = (a, b) => a * Math.pow(b / a, k); sun.color.copy(sunDay).lerp(vinterSol, v * .7).lerp(moon, Math.min(1, k * 1.6)); shared.uDag.value.setRGB(...DAG.map(q => mix(1, q) * (1 - .12 * v))); shared.uNat.value = k; shared.uSne.value = v; shared.uFak.value = FAK * Math.max(0, k * 1.6 - .6); shared.uDis.value.setRGB(mix(.47 + .16 * v, .0042), mix(.58 + .08 * v, .0062), mix(.64 + .06 * v, .0105));
  const p = (id, on, a, b, t) => { $(id).setAttribute('aria-pressed', on); $(id).lastElementChild.textContent = tr(on ? b : a); $(id).title = tr(t); }; p('nat', nightWish > .5, 'Nat', 'Dag', nightWish > .5 ? 'Skift til dag' : 'Skift til nat'); p('vinter', frostWish > .5, 'Vinter', 'Sommer', frostWish > .5 ? 'Skift til sommer' : 'Skift til vinter med sne og is'); dirty = true;
}
$('vinter').onclick = () => { frostWish = frostWish ? 0 : 1; store.set('kalo-vinter', frostWish > 0); if (!frostWish && !flying && !tur && blocked(me.x, me.y, me.f)) goto(vp); dusk(); };
// ---------- 1400 eller 1500 ----------
const relight = y => { lys.saet(y); if (!lys.klar(y)) lys.hent(y).then(() => { alle.rooms.forEach(r => { r.lys = r.lysNat = undefined; }); dirty = true; }); };
const titler = () => { $('split').children[1].textContent = tr({ 1313: 'År 1313', 1400: '1400-tallet', 1500: 'Omkring 1520', 1672: 'År 1672' }[aar]); stedTekst(); };
function setAar(y) {
  aar = y; idag = false; store.set('kalo-aar', y); musik?.nytAar(); K.setAar(y); shared.uBro.value = y >= 1500 ? 1 : 0; saetHoejde(); ged.hent(y).then(() => dirty = true, () => {}); if (!lands[y]) { lands[y] = K.buildLand(mats); scene.add(lands[y]); tune(); paint(); } udvalg(); relight(y); alle.rooms.forEach(r => { r.lys = r.lysNat = undefined; }); here = undefined;
  const l = [...torches, ...K.lights].filter(nuFindes); skaer.geometry.dispose(); skaer.geometry = halos(l, mats.skaer).geometry; for (const m of [...flame.children, ...fakkel.children]) m.visible = K.iAar(m.userData, y);
  torches.filter(t => !t.lygte && nuFindes(t)).sort((a, b) => Math.hypot(a.at[0] + 14, a.at[1] - 10) - Math.hypot(b.at[0] + 14, b.at[1] - 10)).slice(0, 12).forEach((t, i) => shared.uBaal.value[i].set(t.at[0], t.at[2], -t.at[1], t.r > .2 ? 30 : 17));
  for (const k in maps) { maps[k].dispose(); delete maps[k]; } sun.shadow.map = null; titler();
  if (tur) stopTur(); else if (mode === 'walk' && !flying && !drone) { if (spot && !moved && nuFindes(spot)) { spot.at ? goto(spot) : gotoRoom(spot); } else { me.f = support(me.x, me.y, me.f + 3); if (blocked(me.x, me.y, me.f)) goto(vp); } } dirty = true;
}
$('nat').onclick = () => { nightWish = nightWish > .5 ? 0 : 1; store.set('kalo-nat', nightWish > .5); dusk(); };
function setAlive(v) { alive = v; paint(); }
$('liv-til').onclick = () => setAlive(true); $('liv-fra').onclick = () => setAlive(false);

// ---------- tegning ----------
function resize() { bredde(); gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; setSplit(split); dirty = true; }
addEventListener('resize', resize); screen.orientation?.addEventListener?.('change', resize);
function arFov() { const v = $('cam'), vw = v.videoWidth || 1920, vh = v.videoHeight || 1080, s = Math.max(innerWidth / vw, innerHeight / vh), f = Math.max(vw, vh) * s / 2 / Math.tan(cal.fov * Math.PI / 360); return 2 * Math.atan(innerHeight / 2 / f) * 180 / Math.PI; }
function pose() {
  if (mode === 'ar') {
    const t = arTarget(), dx = t[0] - me.x, dy = t[1] - me.y, L = Math.hypot(dx, dy) || 1, z = oppe() ? vp.upToday + EYE : me.z;
    cam.position.copy(K.V3(me.x + dx / L * cal.dist, me.y + dy / L * cal.dist, z + cal.up)); cam.quaternion.setFromAxisAngle(upV, cal.yaw).multiply(devQ); cam.fov = arFov();
  } else { cam.position.copy(K.V3(me.x, me.y, me.z)); cam.rotation.set(pitch, yaw, roll); cam.fov = (innerWidth < innerHeight ? 78 : 58) + zoom; }
  if (Math.abs(forskyd) > .0005) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * forskyd, innerWidth, innerHeight); else if (cam.view) cam.clearViewOffset();
  cam.updateProjectionMatrix(); hoved.copy(cam.position);
}
function scene_(old) {                                      // hvad der er fremme i billedet. old: i dag
  const ar = mode === 'ar'; const da = !old && !ar, y5 = aar === 1500, y4 = aar === 1400, y3 = aar === 1313, y7 = aar === 1672, yb = !y3 && !y7; castle.body.visible = !old && yb; borg13.visible = !old && y3; borg72.visible = !old && y7; gods72.visible = folk72.visible = da && y7; flame.visible = !old && !ar && mode === 'walk'; castle.tower.visible = !old && yb && !(ar && (oppe() || iTaarn(here))); castle.yard.visible = da && yb; gods.visible = da; liv.visible = folk.visible = da && yb; gods15.visible = liv15.visible = folk15.visible = da && y5; gods14.visible = folk14.visible = da && y4; gods13.visible = folk13.visible = da && y3; skriver.visible = !old && (y5 || falskSkriver) && !(ar && !locked); istap.forEach((m, i) => { m.visible = da && frost > .4 && [yb, y5, y4, y3][i]; }); sne.visible = !ar && frost > .02 && !here; sten.visible = (old || y7) && !ar; fakkel.visible = skaer.visible = !old && !ar && night > .02; ruin.visible = bridgeNow.visible = old && !ar; bridge.visible = da && !y3; for (const y in lands) lands[y].visible = !ar && +y === (old ? 2026 : aar); sky.visible = !ar; outline.visible = ar && !locked && started;
  if (ar && !locked) castle.body.visible = castle.tower.visible = borg13.visible = borg72.visible = false;
  flok.let = quality === 'let'; flok.syn({ x: hoved.x, y: -hoved.z, z: hoved.y }, vr?.aktiv ? 14 : 0); stilSkilte(old); skilte.visible = !ar || locked; ged.g.visible = ged.klar && !old && !ar; scene.userData.spil?.(da);
}
function draw(old, x0, x1) {                               // Billedet tegnes kun mellem x0 og x1
  if (x1 - x0 < 1) return;
  const ar = mode === 'ar'; scene_(old);
  const op = old && here && !flying, gem = [gl.toneMappingExposure, sun.intensity, lamp.intensity, shared.uExp.value]; if (op) { here.lysNu ??= clamp(.8 / level(ruin, here), 1.5, 30); const e = here.lysNu * Math.pow(4.4, night); gl.toneMappingExposure = gem[0] * (1 - gloom) + e * gloom; sun.intensity /= 1 - .78 * gloom; lamp.intensity = 0; shared.uExp.value = 1; }          // ruinen er åben mod himlen, så øjet skal have mindre lys end i det mørke rum
  gl.clippingPlanes = ar ? clip : [];
  const key = old ? 'nu' : 'da', fresh = !maps[key]; sun.shadow.map = maps[key] ?? null; if (fresh) gl.shadowMap.needsUpdate = true;     // skygger tegnes én gang pr. side og genbruges
  gl.setScissorTest(true); gl.setScissor(x0, 0, x1 - x0, innerHeight); gl.render(scene, cam); if (op) [gl.toneMappingExposure, sun.intensity, lamp.intensity, shared.uExp.value] = gem; if (fresh) maps[key] = sun.shadow.map;
}
// skyggerne er skarpe i et felt på 150 m. Går man langt fra borgen, flytter feltet med
let field = [-10, 0]; function follow() { const far = Math.hypot(me.x + 10, me.y) > 95, want = far ? [Math.round(me.x / 40) * 40, Math.round(me.y / 40) * 40] : [-10, 0]; if (far && Math.hypot(me.x - field[0], me.y - field[1]) < 45 && field[0] !== -10) return; if (want[0] === field[0] && want[1] === field[1]) return; field = want; const z = far ? K.ground(...want) : 0; sun.target.position.copy(K.V3(want[0], want[1], z)); sun.position.copy(K.V3(want[0] - 60, want[1] - 75, z + 75)); sun.target.updateMatrixWorld(); for (const k in maps) { maps[k].dispose(); delete maps[k]; } sun.shadow.map = null; dirty = true; }
function tegn() {                                               // ét helt billede
  dirty = false; pose(); lighting(); gl.setScissorTest(false); gl.setClearColor(0, 0); gl.clear(); const x = delt() * innerWidth;
  if (mode === 'ar') draw(false, locked ? x : 0, innerWidth); else { if (x > 0) draw(true, 0, x); draw(false, x, innerWidth); } window.moveDot();
}
let last = performance.now(), flick2 = 0, fps = 0, slow = 0, drew = false, flick = 0;
let hjaelpT = 0; function frame(now) {
  if (vr?.aktiv) return;                                         // VR har sin egen løkke i vr.js
  const raw = (now - last) / 1000, dt = Math.min(.1, raw); last = now;
  if (drew && raw > 0 && raw < 3) { fps = fps ? fps * .94 + .06 / raw : 1 / raw; slow = Math.max(0, slow + (raw > .045 ? raw : -raw * 2)); if (optaget()) slow = 0; if (slow > 3 && quality === 'fuld' && store.get('kalo-hint') !== false) { $('hint').hidden = false; slow = -1e9; } } drew = dirty; if (mode === 'walk') { drone ? droneTick(dt) : glid ? glidTick(dt) : tur ? ride(dt) : rundtur?.igang ? walk(0) : walk(dt); indoors(dt); rundtur?.tick(dt); if (gloom > .5 && K.lights.some(l => Math.hypot(l.at[0] - me.x, l.at[1] - me.y) < 14) && (quality === 'fuld' || now - flick > 90)) { flick = now; shared.uTime.value = now / 1000; const f = .96 + .07 * Math.sin(now * .011) * Math.sin(now * .0043 + 1); shared.uFire.value.setRGB(f, f * .27, f * .05); dirty = true; } }
  if (mode === 'walk') {
    if (Math.abs(night - nightWish) > .001) { night = clamp(night + Math.sign(nightWish - night) * dt / 2.6, 0, 1); dusk(); }
    if (Math.abs(frost - frostWish) > .001) { frost = clamp(frost + Math.sign(frostWish - frost) * dt / 2.6, 0, 1); dusk(); }
    const close = frost > 0 || Math.hypot(me.x - 30, me.y + 50) < 330 && delt() < .98; if ((alive && close || night > 0) && (quality === 'fuld' || now - flick2 > 31)) { flick2 = now; shared.uTime.value = now / 1000; if (alive && close) { folk.userData.tick(now / 1000, me); ged.tick(now / 1000, me); } if (night > 0) { const f = .95 + .07 * Math.sin(now * .011) * Math.sin(now * .0043 + 1); shared.uFire.value.setRGB(f, f * .27, f * .05); } dirty = true; }
    follow(); if (!tur && !optaget()) spil.tick(now / 1000, me);
  }
  friTick(dt); visGps(); chrome(); if (dirty) tegn(); if (now - hjaelpT > 90) { hjaelpT = now; hjaelp?.tick(now / 1000); }
  requestAnimationFrame(frame);
}
// ---------- spillet De 66 mønter ----------
let falskSkriver = false, natFoer = null; const spilgruppe = new THREE.Group(); spilgruppe.visible = false; scene.add(spilgruppe);
const spil = lavSpil({ gruppe: spilgruppe, scene, cam, store, ged, yaw: () => yaw, folkMat: mats.folk, skriver: v => { falskSkriver = v; dirty = true; },
  sigt: (a, b) => { const A = K.V3(...a), v = K.V3(...b).sub(A), L = v.length(); straale.set(A, v.normalize()); straale.far = L; return !straale.intersectObjects(faste().flatMap(g => g.children), false).length; },
  se: (p, look) => { if (tur) stopTur(); stand(p[0], p[1], K.ground(...p) + .4, look); spot = null; moved = true; }, nat: v => { if (v === null) { if (natFoer !== null) nightWish = natFoer; natFoer = null; } else { natFoer ??= nightWish; nightWish = v ? 1 : 0; } dusk(); }, blocked, support, inside: K.inside, rolig: matchMedia('(prefers-reduced-motion: reduce)').matches, aar: () => aar, tegn: () => { dirty = true; }, stopTaster: () => keys.clear(), fyr: c => fyrvaerkeri(c, matchMedia('(prefers-reduced-motion: reduce)').matches),
  sted: n => K.VIEWPOINTS.find(v => v.name === n) ?? K.AROUND.find(v => v.name === n) ?? alle.rooms.find(r => r.name === n), gaa: s => { if (tur) stopTur(); s.q ? gotoRoom(s) : s.look && !s.name ? (stand(...s.at, K.ground(...s.at) + .4, s.look), spot = null, moved = true) : goto(s); }, me: () => me, kort: openPlaces, kig: p => { aim(me, p); dirty = true; }, iSted: s => !flying && (s.q ? here === s : (!here || s.up !== undefined) && Math.hypot(me.x - s.at[0], me.y - s.at[1]) < 9 && (s.up === undefined || Math.abs(me.f - s.up) < 1.5)),
  iGaard: (x, y) => K.inside([x, y], ringIn) && !underRoof(x, y), faste, fri: q => { const v = q.clone().sub(cam.position), L = v.length(); straale.set(cam.position, v.normalize()); straale.far = L - .3; return !straale.intersectObjects(faste().flatMap(g => g.children), false).length; },
  hvor: () => hvor, saetHvor: v => { hvor = v; }, begynd: y => { idag = false; if (vedLag) saetVed(false); if (glid || drone) { stilStart(); } if (tur) stopTur(); if (flying) setFly(false); if (mode === 'ar') setMode('walk'); if (aar !== y) setAar(y); cmp = cmpWish = false; dirty = true; }, stoppet: y => { if (y !== aar) setAar(y); dirty = true; } });
scene.userData.spil = v => { spilgruppe.visible = v && spil.igang && spil.nu.id === '66' && spil.nu.viser(); const f = spil.SPIL.find(s => s.id === 'falsk').ting; f.visible = v && spil.nu?.id === 'falsk'; };
// solide klodser og rum skal være klar, før første visning
const lys = (() => { const l = lavLys({ borg13, gods13, borg72, gods72, skriver, gods15, gods14, liv15, borg: castle.body, taarn: castle.tower, gaard: castle.yard, bro: bridge, bronu: bridgeNow, ruin, gods, liv, sten }), k = new Set(); return { saet: l.saet, klar: y => k.has(y), hent: (y, f) => l.hent(y, f).then(() => k.add(y)) }; })();
const soeg = new URLSearchParams(location.search), nytSkygge = () => { for (const k in maps) { maps[k].dispose(); delete maps[k]; } sun.shadow.map = null; dirty = true; };
{ let y = +soeg.get('aar'); if (y === 1520) y = 1500; if (AARENE.includes(y)) aar = y; }
dusk(); tune(); paint(); await Promise.all([lys.hent(1400, v => aabning.frem('lys', aar === 1400 ? v : v * .7)).then(() => lys.hent(aar)), Promise.race([mats.done, new Promise(r => setTimeout(r, 20000))])]); aabning.frem('lys', 1); aabning.frem('billeder', 1); await setMode('walk'); setAar(aar); startDrone(); tegn(); aabning.frem('byg', 1); requestAnimationFrame(frame);
hjaelp = lavHjaelp({ store, touch: touchy, fortael: () => rundtur.start(), T: () => { const gaar = mode === 'walk' && !flying && !tur && !optaget(); return { t: (performance.now() - startet) / 1000, gaar, flyver: flying && !tur, cmp: cmpOn(), inde: !!here, spil: spil.igang, stille: !startet || optaget() || !!tur || mode === 'ar' || !!vr?.aktiv || !!document.querySelector('dialog[open]') }; },
  person: (() => { let s = null, n = 0; return () => { if (idag || !visSkilte || spil.egenGed) return null; if (++n % 5 === 1 || !s?.o.visible) { let m = 17; s = null; for (const q of STANDERE) { if (!q.o.visible) continue; const d = Math.hypot(q.at[0] - me.x, q.at[1] - me.y); if (d < m && d > 1.5) { proj.copy(K.V3(...q.at, q.hz)).project(cam); if (proj.z < 1 && Math.abs(proj.x) < .8 && Math.abs(proj.y) < .7) { const v = K.V3(...q.at, q.hz).sub(cam.position), L = v.length(); straale.set(cam.position, v.normalize()); straale.far = L - .4; if (!straale.intersectObjects(faste().flatMap(g => g.children), false).length) { m = d; s = q; } } } } } if (!s) return null; proj.copy(K.V3(...s.at, s.gulv + s.skive.position.y + s.skive.scale.x * .55)).project(cam); return proj.z < 1 && Math.abs(proj.x) < .95 && Math.abs(proj.y) < .9 ? { x: (proj.x + 1) / 2 * innerWidth, y: (1 - proj.y) / 2 * innerHeight } : null; }; })() });
$('hjaelp-igen').onclick = () => { $('vis').close(); hjaelp.igen(); startet = performance.now(); };
musik = lavMusik({ store, aar: () => aar });
// ---------- links til steder, billeder og siden uden net ----------
const link = () => { const n = whereAmI(), p = current() ?? PLACES.find(p => navn(p) === n), q = new URLSearchParams(); if (p && PLACES.includes(p)) q.set('sted', slug(p.name)); q.set('aar', tidNu()); return 'https://kaloeslot.dk/?' + q; };
const foto = lavFoto({ gl, tegn, besked, link, tilstand: () => { const n = tr(whereAmI()); return { ar: mode === 'ar', del: delt(), navn: mode === 'ar' ? 'Kalø Slot' : n, tid: tr(TIDNAVN[tidNu()]) }; } }); $('udloes').onclick = $('del').onclick = () => foto.tag(); const offline = lavOffline({ store });
// ---------- den fortalte rundtur ----------
rundtur = lavRundtur({ store, musik: v => { if (musik.lyd) musik.lyd.volume = .6 * v; }, rejs: (p, saa) => rejs(p.stil, p.inde, saa),
  async begynd() { if ($('steder').open) $('steder').close(); if (spil.igang) spil.stop(); if (mode === 'ar') await setMode('walk'); if (tur) stopTur(); if (vedLag) saetVed(false); idag = false; cmp = false; keys.clear(); if (aar !== 1400) ton(() => setAar(1400)); if (!visSkilte) setSkilte(true); },
  slut(faerdig) { if (glid) { const g = glid; glid = null; forskyd = 0; g.slut(); } startet = performance.now(); if (faerdig) hjaelp.gjort('rundt'); dirty = true; },
  plads(n) {                                                   // stil kameraet foran personen, hvor der er frit udsyn
    const s = STANDERE.find(s => s.navn === n && nuFindes(s)), rum = s.rum && alle.rooms.find(r => r.name === s.rum), mod = rum ? rum.pos : [-14, 20], a0 = n === 'Broen' ? -1.9 : n === 'Udkigsposten' ? -2.3 : n === 'Den store sal' ? 1.45 : Math.atan2(mod[1] - s.at[1], mod[0] - s.at[0]); let b = null, m = 1e9;
    for (const r of [2.7, 2.2, 3.2, 1.8]) for (let i = 0; i < 24; i++) { const v = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .262, x = s.at[0] + Math.cos(a0 + v) * r, y = s.at[1] + Math.sin(a0 + v) * r, f = support(x, y, s.gulv + .3); if (Math.abs(f - s.gulv) > .5 || blocked(x, y, f) || rum?.q && !K.inside([x, y], rum.q)) continue; const A = K.V3(x, y, f + EYE), w = K.V3(...s.at, s.gulv + 1.4).sub(A), L = w.length(); straale.set(A, w.normalize()); straale.far = L - .3; if (straale.intersectObjects(faste().flatMap(g => g.children), false).length) continue; const p = Math.abs(v) + Math.abs(r - 2.7) * .8; if (p < m) { m = p; b = [x, y, f]; } }
    b ??= [s.at[0] + 2, s.at[1], s.gulv]; return { inde: !!s.rum, stil: () => { stand(b[0], b[1], b[2] + .2, [...s.at, s.gulv + (smaa() && hoej() ? .95 : 1.25)]); spot = null; moved = true; } };
  } });
$('fort-start').onclick = () => rundtur.start();
// ---------- ind: med link direkte til et sted eller et spil, ellers gennem åbningen ----------
{ const q = soeg.get('spil'), s = soeg.get('sted'), p = s && PLACES.find(p => slug(p.name) === s && nuFindes(p)); if (q !== null || p || soeg.has('aar') || soeg.has('tur')) { p ? (p.at && !p.q ? goto(p) : gotoRoom(p)) : stilStart(); startet = performance.now(); if (soeg.get('aar') === 'idag' && kanIdag()) idag = true; aabning.klar(gaaInd); aabning.luk(); dirty = true; if (q !== null) spil.start(q); if (soeg.has('tur')) openPlaces(); } else aabning.klar(gaaInd); }
// ---------- VR-briller ----------
const landLet = new Set(['kampe', 'fjern', 'bush', 'trae', 'grass', 'landevej']); let foerVR = null, vrTid = 0;
vr = lavVR({
  gl, scene, cam, me, blocked, support, mur: (x, y, z) => solid.some(s => z > s.z0 && z < s.z1 && near(s, x, y, 0) && K.inside([x, y], s.q)),
  hen: () => { if (!vrHen) return null; vrHen = null; return { yaw }; }, flyttet: () => { moved = true; spot = null; here = undefined; },
  async begynd() { aabning.luk(); if (rundtur.igang) rundtur.stop(); if (vedLag) saetVed(false); idag = false; startet = performance.now(); foerVR = { quality, cmp, cmpWish }; document.querySelectorAll('dialog[open]').forEach(d => d.close()); if (tur) stopTur(); if (spil.igang) spil.stop?.(); if (flying) setFly(false); if (mode === 'ar') await setMode('walk'); await setQuality('let', false); cmp = cmpWish = false; gl.autoClear = true; gl.setScissorTest(false); goto(K.VIEWPOINTS.find(v => v.name === 'Borggården') ?? vp); cmp = false; vrHen = true; },     // borggården er lettest at tegne, for murene skjuler landskabet
  slut() { gl.autoClear = false; cmpWish = foerVR.cmpWish; cmp = false; for (const y in lands) lands[y].children.forEach(m => { m.visible = true; }); tune(); const k = foerVR.quality; last = performance.now(); pitch = 0; stand(me.x, me.y, me.f); vrHen = null; resize(); if (k !== quality) setQuality(k, false); dirty = true; requestAnimationFrame(frame); },
  trin(now, dt, retning, h, n) {
    yaw = retning; hoved.copy(h); indoors(dt); if (Math.abs(night - nightWish) > .001) { night = clamp(night + Math.sign(nightWish - night) * dt / 2.6, 0, 1); dusk(); } if (Math.abs(frost - frostWish) > .001) { frost = clamp(frost + Math.sign(frostWish - frost) * dt / 2.6, 0, 1); dusk(); }
    shared.uTime.value = now / 1000; vrTid += dt; if (n % 2) { const f = .95 + .07 * Math.sin(now * .011) * Math.sin(now * .0043 + 1); shared.uFire.value.setRGB(f, f * .27, f * .05); if (alive) { folk.userData.tick(now / 1000, me); ged.tick(now / 1000, me); } }
    follow(); scene_(false); const bag = me.f < 4 && K.inside([me.x, me.y], ringIn); lands[aar].children.forEach(m => { m.visible = !(bag || here) || !landLet.has(m.userData.mat); if (m.isInstancedMesh && m.userData.all) m.count = m.userData.all >> 2; });      // bag murene ses landskabet ikke
    if (!bag && !here && me.f < 4) { const ude = Math.hypot(me.x + 10, me.y - 10) > 58; for (const g of [gods, liv]) g.visible = g.visible && !ude; if (aar === 1500) liv15.visible = liv15.visible && !ude; }      // inventaret i gården skjules, når man står uden for borgen
    lighting(); gl.clippingPlanes = []; const fresh = !maps.da; sun.shadow.map = maps.da ?? null; if (fresh) { gl.shadowMap.needsUpdate = true; Promise.resolve().then(() => { maps.da = sun.shadow.map; }); }
  },
  figur(o, d) {                                                 // den person (eller ged), en stråle fra hånden rammer
    let b = null, m = 1e9; const maal = (c, r, ud) => { const v = c.sub(o), t = v.dot(d); if (t < .3 || t > 30) return; const e = Math.sqrt(Math.max(0, v.lengthSq() - t * t)) - r - t * .018; if (e < 0 && t < m) { m = t; b = { ...ud, L: t }; } };
    for (const s of STANDERE) if (s.o.visible) for (const [h, r] of [[s.skive.position.y, s.skive.scale.x / 2], [s.hoej * .9, .16], [s.hoej * .65, .27], [s.hoej * .4, .27], [s.hoej * .16, .24]]) maal(K.V3(...s.at, s.gulv + h), r, { s }); if (ged.klar) maal(K.V3(ged.x, ged.y, ged.z + .55), .5, { ged: true }); return b;
  },
  fri(o, f) { const v = (f.ged ? K.V3(ged.x, ged.y, ged.z + .55) : K.V3(...f.s.at, f.s.hz)).sub(o), L = v.length(); straale.set(o, v.normalize()); straale.far = L - .4; return !straale.intersectObjects(faste().flatMap(g => g.children), false).length; },
  fandtGed: () => { fundet++; store.set('kalo-ged', fundet); ged.hop = 3; ged.hvil = Math.max(ged.hvil, 3); },
  status: () => ({ aar, nat: nightWish > .5, vinter: frostWish > .5, musik: musik.til }), steder: () => PLACES.filter(nuFindes).map(p => ({ navn: navn(p), p })), aar: y => { if (y !== aar) { spot = null; moved = true; setAar(y); vrHen = true; } }, nat: () => $('nat').click(), vinter: () => $('vinter').click(), musik: () => musik.skift(), gaa: p => pick(p),
});
const gaaVR = () => vr.begynd().then(() => maal('vr', 'VR startet')).catch(e => { console.warn('vr', e); $('noarhead').textContent = tr('VR kunne ikke startes'); $('noartext').textContent = tr('Prøv at genindlæse siden i brillernes browser, og giv den lov til at bruge VR.'); $('noar').showModal(); });
vr.findes().then(v => { $('vr').hidden = $('velk-vr').hidden = !v; if (v) matsFor('let'); }); $('vr').onclick = $('velk-vr').onclick = gaaVR;
vedSprog(() => { spil.tekst(); shown = ''; chrome(); dusk(); titler(); menuTekst(); kortTekst(); adjust(); hjaelp.tegn(); pauseTekst(); offline.tegn(); gpsVist = ''; if (tur) $('tur-navn').textContent = tr(turNu()[tur.i][0]); dirty = true; });
// resten hentes, mens man ser på: først folkene, så de store billeder (hvis telefonen kan følge med), og til sidst lyset til de andre årstal
flok.hent().then(() => { nytSkygge(); saetHoejde(); }, e => console.warn('figurer', e)).then(async () => { if (oensket === 'fuld' || oensket !== 'let' && !(fps && fps < 20)) await setQuality('fuld', false); for (const y of [1313, 1500, 1672]) await lys.hent(y); });
window.kalo = { vis: ([x, y, z, a, b, c], nu = false) => { stand(x, y, z, [a, b, c]); setFly(true, true); me.x = x; me.y = y; me.z = z; aim(me, [a, b, c]); idag = nu; cmp = cmpWish = false; dirty = true; return [me.x, me.y, me.z]; }, drone: () => drone, glid: () => glid, tidTil, hjaelp, rundtur, startDrone, stilStart, foto, link, PLACES, slug, saetVed, tegn, lys, pick, delt, klar: () => quality, vr, fri, musik, flok, STANDERE, parts: { borg13, gods13, borg72, gods72, borg: castle.body, taarn: castle.tower, gaard: castle.yard, bro: bridge, bronu: bridgeNow, ruin, land: lands[2026], skriver, gods, gods15, gods14, liv, liv15, sten }, lands, folk: [folk, folk15, folk14, folk13, folk72], setAar, setFrost: v => { frost = frostWish = v; dusk(); }, solid: () => solid, fakler: torches, tur: (i, s) => startTur(i).then(() => { tur.t = s; tur.play = false; ride(0); }), setNight: v => { nightWish = v; night = v; dusk(); }, setAlive, cmpOff: () => { cmp = cmpWish = false; dirty = true; }, setBrick, setQuality, quality: () => quality, fps: () => fps, info: gl.info, ildsteder: K.lights, me, cal, goto: id => goto(K.VIEWPOINTS.find(v => v.id === id)), state: () => ({ mode, cmp: cmpOn(), navn: whereAmI(), split, yaw, pitch, flying, run, locked, started }), look: (y, p) => { yaw = y; pitch = p; dirty = true; }, blocked, support, stand, get rooms() { return rooms; }, get aar() { return aar; }, roomAt, exposure: () => gl.toneMappingExposure, skilte: STANDERE, ramt, visSkilt, cam, gotoRoom, ged, gedRamt, visGed, spil };
