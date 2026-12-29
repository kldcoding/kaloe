import * as THREE from 'three';
import * as K from './model.js';
import { materials, applyLight, shared, level, flames, halos } from './materials.js';
import { buildSurroundings, buildFoundations, torches, smoke } from './omgivelser.js';
import { buildFolk } from './folk.js';
import { Flok } from './figurer.js';
import { buildMenved } from './borg1313.js';
import { buildGed, fyrvaerkeri } from './ged.js';
import { tr, tal, sprog, vedSprog, saetSprog, mangler } from './sprog.js';
import { lavGuide, lavVelkomst } from './guide.js';
import { lavMusik } from './musik.js';
import { lavVR } from './vr.js';
import { lavSpil } from './spil.js';
import { STANDERE, buildStandere, saetHoejde } from './standere.js';
import { lavFri, lavSkridt } from './fri.js';

let musik = null, vr = null, vrHen = null;                    // vrHen: VR-brugeren skal flyttes hertil
const $ = id => document.getElementById(id), store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* uden lager */ } } };
document.body.classList.toggle('touch', matchMedia('(pointer:coarse)').matches);
store.known = store.get('kalo-kan') ?? false;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), EYE = 1.65;

// ---------- scene ----------
const gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true });
gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.autoClear = false;
gl.toneMapping = THREE.CustomToneMapping; gl.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 9000); cam.rotation.order = 'YXZ';
const touchy = matchMedia('(pointer:coarse)').matches, sets = {}; let quality = store.get('kalo-kvalitet') === 'let' ? 'let' : 'fuld';
const matsFor = k => sets[k] ??= materials(Math.min(8, gl.capabilities.getMaxAnisotropy()), k === 'let');
let mats = matsFor(quality); const castle = K.buildCastle(mats), bridge = K.buildBridge(mats), bridgeNow = K.buildBridgeNow(mats), ruin = K.buildRuin(mats), lands = { 1500: K.buildLand(mats) }, outline = K.buildOutline();
const flok = new Flok(mats), kortmure = [...K.solids.castle]; const { gods, gods15, gods14, liv, liv15 } = buildSurroundings(mats), sten = buildFoundations(mats), { borg13, gods13 } = buildMenved(mats), { folk, folk15, folk14, folk13 } = buildFolk(mats, smoke, flok), skriver = castle.skriver, istap = [undefined, 1500, 1400, 1313].map(y => K.buildIcicles(mats, y)), flame = flames(K.lights, mats.fire), fakkel = flames(torches, mats.fire), skaer = halos([...torches, ...K.lights], mats.skaer), sne = new THREE.Points(new THREE.BufferGeometry(), mats.snefald); { const r = K.rnd(3), n = 5200; sne.geometry.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, () => r()), 3)); sne.geometry.setAttribute('r', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => r()), 1)); sne.frustumCulled = false; sne.renderOrder = 7; } scene.add(flame, fakkel, skaer, gods, gods15, gods14, liv, liv15, skriver, sten, folk, folk15, folk14, folk13, borg13, gods13, sne, ...istap);
const skilte = buildStandere(K.gp, K.road, flok), ged = buildGed(mats, flok); scene.add(skilte, ged.g); scene.add(castle.body, castle.tower, castle.yard, bridge, bridgeNow, ruin, lands[1500], outline);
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

function paint() {
  for (const g of [castle.body, castle.tower, skriver, gods, gods15, gods14, liv, liv15, borg13, gods13]) g.children.forEach(m => { const n = m.userData.mat; m.material = brick ? mats[n] : (['dark', 'timber', 'wood', 'cloth'].includes(n) ? mats.greyDark : mats.grey); });
  for (const g of [castle.yard, bridge, bridgeNow, ruin, ...Object.values(lands), sten, folk, folk15, folk14]) g.children.forEach(m => { m.material = mats[m.userData.mat]; });
  flok.mats = mats; for (const g of [folk, folk15, folk14, folk13, skilte, ged.g]) g.traverse(m => { if (m.userData.mat) m.material = mats[m.userData.mat]; });
  sky.material = mats.sky; for (const g of [flame, fakkel]) g.children.forEach(m => { m.material = mats.fire; }); skaer.material = mats.skaer; sne.material = mats.snefald; istap.forEach(m => { m.material = mats.istap; });
  const on = { 'ov-mur': brick, 'ov-klods': !brick, 'kv-fuld': quality === 'fuld', 'kv-let': quality === 'let', 'liv-til': alive, 'liv-fra': !alive }; for (const k in on) $(k).setAttribute('aria-pressed', on[k]); dirty = true;
}
// fuld: relief, slid og skarpe skygger. let: små billeder uden relief, enklere lysberegning, færre pixels
const maps = {};
function tune() {
  const lite = quality === 'let'; for (const k in maps) { maps[k].dispose(); delete maps[k]; } sun.shadow.map = null; sun.shadow.mapSize.setScalar(lite ? 1024 : touchy ? 2048 : 4096); sun.shadow.normalBias = lite ? .09 : .03;
  gl.shadowMap.type = lite ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; gl.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 2)); for (const b of [...Object.values(lands).flatMap(l => l.children), ...istap]) if (b.isInstancedMesh) { b.userData.all ??= b.count; b.count = lite ? b.userData.all >> 1 : b.userData.all; } sne.geometry.setDrawRange(0, lite ? 1800 : 5200);
}
async function setQuality(k) {
  if (k === quality) return; $('kv-note').textContent = tr('Henter overflader …'); const m = matsFor(k); await Promise.race([m.done, new Promise(r => setTimeout(r, 25000))]);
  quality = k; mats = m; store.set('kalo-kvalitet', k); $('hint').hidden = true; slow = 0; tune(); paint(); resize(); note();
}
const note = () => { $('kv-note').textContent = tr(quality === 'let' ? 'Let: enklere overflader, færre pixels og færre folk på afstand. Til ældre telefoner og langsomt net.' : 'Fuld: relief i overfladerne, slid og skarpe skygger.'); };
const eyeAt = v => v.up !== undefined ? v.up + EYE + (mode === 'ar' ? 0 : .5) : K.ground(...v.at) + EYE;
function aim(from, to) { const dx = to[0] - from.x, dy = to[1] - from.y; yaw = Math.atan2(-dx, dy); pitch = Math.atan2(to[2] - from.z, Math.hypot(dx, dy)); }
let spot = null, moved = false, lift = 0;                      // spot: det valgte sted, indtil man går derfra
let cmp = true, cmpWish = true, cmpKept = false;               // før og nu: vises ved udsigtspunkter, eller når man selv beder om det
const iTaarn = r => !!r && /^(Hovedtårnet|Tårnets)/.test(r.name);
const canCmp = () => mode === 'walk' && (iTaarn(here) && here.z < 9 && !flying || !here) && (flying || me.f < 1.5 || me.f > 7 || iTaarn(here)), cmpOn = () => !tur && cmp && canCmp();
function goto(v) {
  if (K.VIEWPOINTS.includes(v)) vp = v;
  if (mode === 'ar') { me.x = v.at[0]; me.y = v.at[1]; me.z = eyeAt(v); aim(me, v.look); const t = tried[v.id] ?? {}; cal.dist = t.dist ?? 0; cal.up = t.up ?? 0; started = locked = friStart = false; fri.stop(); arValgt = true; adjust(); }
  else { const at = aar === 1313 && v.h13 || aar !== 1500 && v.h14 || v.home || v.at; stand(at[0], at[1], v.up ?? 1); lift = v.up > 20 ? 1.2 : 0; me.z += lift; aim(me, v.look); if (cmpWish) { cmp = true; cmpKept = false; setSplit(.5); } }
  spot = v; moved = false; dirty = true;
}
function gotoRoom(r) { stand(...r.pos, r.z + .4, r.aim ?? [r.pos[0], r.pos[1] + 5, r.z + 1.6]); spot = r; moved = false; if (iTaarn(r) && cmpWish) { cmp = true; cmpKept = false; setSplit(.5); } }
const navn = p => aar === 1313 && p.n13 || aar === 1400 && p.n14 || p.name, tekst = p => aar === 1313 && p.t13 || aar === 1400 && p.t14 || p.text;
const ringIn = K.pt([[236, 305], [1243, 213], [1268, 1062], [1083, 1085], [828, 1172], [272, 1212], [236, 965]]), edgeIn = K.pt(K.PLAN.edge);
function whereAmI() {
  if (mode === 'ar' && !friNu()) return vp.name; if (tur) return here ? here.name : tur.d.navne.findLast(n => n[0] <= tur.t * 10)?.[1] ?? turNu()[tur.i][0]; if (flying) return 'I luften'; if (here) return here.name; if (spot && !moved) return navn(spot); if (me.f > 21) return 'Tårnet'; if (me.f > 12 && me.f < 14) return 'Hjørnetårnet'; if (me.f > 7 && me.f < 8 && me.y > 28) return 'Vægtergangen'; const p = [me.x, me.y];
  return K.inside(p, houses[8]) ? 'Porten' : K.inside(p, ringIn) ? 'Borggården' : K.inside(p, edgeIn) ? 'Forgården' : K.onBridge(...p) ? 'Broen' : K.whereOut(...p);
}
// knapper og tekster følger tilstanden. Kaldes i hvert billede, men rører kun siden, når noget er ændret
let shown = '';
function chrome() {
  const ar = mode === 'ar', c = cmpOn(), can = canCmp(), name = whereAmI(), txt = ar ? (friNu() && locked ? (here ? here.text : friTekst()) : friStart && !started ? 'Du kan begynde, hvor du står. Kig efter tårnruinen.' : !started || locked ? vp.where : '') : tur && !here ? tur.d.navne.findLast(n => n[0] <= tur.t * 10)?.[2] ?? '' : here ? here.text : spot && !moved && !flying ? tekst(spot) : !store.known ? HINT[flying ? 1 : 0] : '', key = [sprog(), mode, c, can, name, txt, flying, run || keys.has('run'), locked, started, friVil, friStart, taet()?.navn].join('|');
  if (key === shown) return; shown = key; document.body.classList.toggle('ar', ar); bredde(); document.body.classList.remove('tavs'); clearTimeout(tavs); tavs = setTimeout(() => { if (mode !== 'ar' || locked) document.body.classList.add('tavs'); }, 3500 + tr(txt).length * 45);
  $('navn').textContent = tr(name); const p = $('say').firstElementChild, b = document.createElement('b'); b.textContent = tr(name) + '. '; HINT.includes(txt) ? p.replaceChildren(tr(txt)) : p.replaceChildren(b, tr(txt)); $('cmp').textContent = tr(smaa() ? 'I dag' : 'Før og nu'); const t = taet(); $('mere').hidden = !t || ar; if (t) $('mere').textContent = t.navn === name ? tr('Læs mere') : tr('Læs om: {x}', { x: tr(t.navn) }); $('say').hidden = !txt && (!t || ar); p.hidden = !txt;
  $('how').hidden = $('cmp').hidden = ar; $('again').hidden = !ar || !locked; $('fri').hidden = !ar || !locked || oppe(); $('fri').setAttribute('aria-pressed', friVil); const lob = !flying && (run || keys.has('run')); $('gaa').setAttribute('aria-pressed', !flying && !lob); $('lob').setAttribute('aria-pressed', lob); $('flyv').setAttribute('aria-pressed', flying); const gang = tr(flying ? 'Flyv' : lob ? 'Løb' : 'Gå'); $('skift').textContent = gang; $('skift').setAttribute('aria-label', tr('Bevægelse: {x}. Tryk for at skifte', { x: gang }));
  $('cmp').setAttribute('aria-pressed', c); $('cmp').disabled = !can; $('cmp').title = tr(can ? 'Sammenlign ruinen i dag med borgen dengang' : 'Virker udendørs og i hovedtårnet');
  $('split').hidden = ar ? !locked : !c; $('nat').hidden = $('turknap').hidden = $('vinter').hidden = ar; $('stick').hidden = ar || !touchy; $('loft').hidden = ar || !flying; $('mini').style.display = ar ? 'none' : ''; $('kam').setAttribute('aria-pressed', ar); $('kam').lastElementChild.textContent = tr(ar ? 'Afslut' : 'Kamera');
}
const HINT = touchy ? ['Gå med cirklen, og træk på billedet for at se dig om.', 'Flyv med cirklen, og brug Op og Ned. Træk på billedet for at se dig om.'] : ['Gå med piletasterne eller WASD, og træk med musen for at se dig om.', 'Flyv med piletasterne eller WASD. E er op, Q er ned. Træk med musen for at se dig om.'];

// telefon: værktøjerne flytter ned i menuen, og teksten forsvinder selv efter lidt tid
const smaa = () => innerWidth <= 700 || touchy && Math.min(innerWidth, innerHeight) < 600; let tavs = 0;
function bredde() {
  const l = smaa(), ar = mode === 'ar'; document.body.classList.toggle('lille', l); const top = document.querySelector('.top'), m = $('mobil');
  if (l) { for (const id of ['spilknap', 'aarvalg', 'kam', 'turknap', 'nat', 'vinter', 'musik', 'sprogvalg']) if ($(id).parentNode !== m && !(id === 'kam' && ar)) m.append($(id)); if (ar && $('kam').parentNode !== top) top.prepend($('kam')); }
  else if ($('nat').parentNode === m) top.prepend($('spilknap'), $('kam')), top.append($('turknap'), $('nat'), $('vinter'), $('musik'), $('aarvalg'), $('sprogvalg'));
}
$('mobil').addEventListener('click', e => { if (e.target.closest('button')) $('vis').close(); }, true);
$('skift').onclick = () => { const lob = !flying && run; (flying || lob && spil.laast() ? $('gaa') : lob ? $('flyv') : $('lob')).click(); };

// ---------- indpasning på stedet ----------
// gå frit: stedet følger telefonens skridt og GPS, se fri.js. friStart: begyndt, hvor man står, i stedet for ved et udsigtspunkt
const fri = lavFri(); let friVil = store.get('kalo-fri') ?? true, friStart = false, arValgt = false, gpsNr = null, gpsNej = false, skridt = lavSkridt(), skridtT = 0, friYaw = 0, vaagen = null, svagt = 0;
const oppe = () => vp.up !== undefined && !friStart, friNu = () => mode === 'ar' && (friStart || fri.igang), friTekst = () => gpsNej ? 'Gå frit rundt, og se dig for. Siden må ikke bruge din placering, så borgen følger kun dine skridt. Passer den ikke, så stå stille, og tryk Justér.' : svagt ? 'GPS-signalet er svagt lige nu. Gå lidt væk fra mure og træer. Passer borgen ikke, så stå stille, og tryk Justér.' : 'Gå frit rundt, og se dig for. Borgen følger med. Passer den ikke længere med ruinen, så stå stille, og tryk Justér.';
const tid_ = () => performance.now() / 1000;
function startGps() {
  if (gpsNr !== null || !navigator.geolocation) return; gpsNr = navigator.geolocation.watchPosition(p => {
    const c = p.coords, t = tid_(), foer = fri.ref; gpsNej = false; fri.gps(c.latitude, c.longitude, c.accuracy, t); const s = c.accuracy > 20 ? 1 : 0; if (s !== svagt) { svagt = s; dirty = true; }
    if (!foer && fri.ref) gemNulpunkt();
    if (mode === 'ar' && !started && friVil && (friStart || !arValgt)) { const h = fri.her(store.get('kalo-nulpunkt'), t); if (h && Math.hypot(...h) < 260) { me.x = h[0]; me.y = h[1]; me.z = jordAr(me.x, me.y) + EYE; me.f = me.z - EYE; cal.dist = 0; if (!friStart) { friStart = true; cal.up = 0; here = undefined; moved = true; } adjust(); } }
  }, e => { if (e.code === 1) { gpsNej = true; stopGps(); dirty = true; } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
}
function stopGps() { if (gpsNr !== null) navigator.geolocation.clearWatch(gpsNr); gpsNr = null; }
// planens midte i GPS-tal huskes på telefonen, så man næste gang kan begynde hvor som helst. Kun hvis man faktisk er på Kalø
function gemNulpunkt() { if (!fri.ref || !fri.vedKaloe()) return; const g = store.get('kalo-nulpunkt'), n = Math.min(g?.[2] ?? 0, 9), r = fri.ref; store.set('kalo-nulpunkt', g ? [(g[0] * n + r[0]) / (n + 1), (g[1] * n + r[1]) / (n + 1), n + 1] : [...r, 1]); }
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
  $('lock').textContent = tr(started ? 'Lås borgen fast' : oppe() ? 'Jeg sigter mod gården' : 'Jeg sigter mod tårnet'); $('reset').hidden = $('fovrow').hidden = !started;
  $('read').textContent = started ? tr('Afstand {a} m · højde {b} m · zoom {c}°', { a: tal(cal.dist, 1), b: tal(cal.up, 1), c: tal(cal.fov, cal.fov % 1 ? 1 : 0) }) : '';
  dirty = true;
}
$('lock').onclick = () => { if (!started) { if (haveQ) place(); else $('adjtext').textContent = tr('Telefonen sender ingen bevægelsesdata endnu. Bevæg den lidt, og prøv igen.'); return; } locked = true; if (!friStart && !moved) tried[vp.id] = { dist: +cal.dist.toFixed(2), up: +cal.up.toFixed(2) }; store.set('kalo-indpasning', tried); store.set('kalo-fov', cal.fov); setSplit(.0); friLaas(); adjust(); };
$('again').onclick = () => { locked = false; adjust(); };
$('reset').onclick = () => { cal.dist = cal.up = 0; cal.fov = 67; $('fov').value = 67; place(); };
$('fov').value = cal.fov; $('fov').oninput = e => { cal.fov = +e.target.value; adjust(); };

async function startAR() {
  try {
    window.DeviceMotionEvent?.requestPermission?.().catch(() => {});       // skridt. iPhone spørger kun én gang for begge dele
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { if (await DeviceOrientationEvent.requestPermission() !== 'granted') throw new Error('sensor'); }
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('kamera');
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    $('cam').srcObject = stream; $('cam').hidden = false; await $('cam').play(); addEventListener('deviceorientation', onOrient); addEventListener('devicemotion', onMotion); hold(); if (friVil && store.get('kalo-nulpunkt')) startGps(); return true;
  } catch (e) {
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
$('kam').onclick = () => { stopTur(); setMode(mode === 'ar' ? 'walk' : 'ar'); }; const pace = r => { run = r; if (flying) setFly(false); }; $('gaa').onclick = () => pace(false); $('lob').onclick = () => pace(true); $('flyv').onclick = () => { if (spil.laast()) return nej(); if (!flying) { if (here) { me.z = 24; pitch = -.5; } else me.z += 6; setFly(true); if (!cmpKept) cmp = false; moved = true; } };
$('cmp').onclick = () => { cmp = cmpWish = cmpKept = !cmpOn(); if (cmp && (split < .1 || split > .9)) setSplit(.5); dirty = true; };
const setBrick = v => { brick = v; store.set('kalo-mursten', v); paint(); };
$('ov-mur').onclick = () => setBrick(true); $('ov-klods').onclick = () => setBrick(false); $('kv-fuld').onclick = () => setQuality('fuld'); $('kv-let').onclick = $('hint-ja').onclick = () => setQuality('let');
$('hint-nej').onclick = () => { $('hint').hidden = true; store.set('kalo-hint', false); }; $('visning').onclick = () => { menuTekst(); $('vis').showModal(); }; const menuTekst = () => { $('fps').textContent = fps ? tr('Målt under bevægelse: cirka {x} billeder i sekundet', { x: Math.round(fps) }) : ''; note(); $('styring').textContent = tr(touchy ? 'Bevæg dig med cirklen, og træk på billedet for at se dig om. Løb er cirka tre gange så hurtigt som Gå. Når du flyver, bruger du Op og Ned. Tryk på folk med gul kant for at høre om stedet.' : 'Piletaster eller WASD: gå. R: løb til og fra. Hold Shift nede: løb så længe. Træk med musen: se dig om. F: flyv til og fra. E og Q: op og ned. 1 til 6: udsigtspunkter. M: vælg sted. C: før og nu. N: nat og dag. V: vinter. Y: årstal. T: flyveture. L: musik. I: læs om stedet.'); }; $('vis-luk').onclick = () => $('vis').close();
$('info').onclick = () => { $('vis').close(); $('about').showModal(); }; $('close').onclick = () => $('about').close(); $('noarok').onclick = () => $('noar').close();

function setSplit(v) { split = clamp(v, 0, 1); $('split').style.left = clamp(split * innerWidth, 32, innerWidth - 32) + 'px'; $('knob').setAttribute('aria-valuenow', Math.round(split * 100)); dirty = true; }
$('knob').onpointerdown = e => { e.currentTarget.setPointerCapture(e.pointerId); e.stopPropagation(); };
$('knob').onpointermove = e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) setSplit(e.clientX < 40 ? 0 : e.clientX > innerWidth - 40 ? 1 : e.clientX / innerWidth); };
$('knob').onkeydown = e => { const d = { ArrowLeft: -.05, ArrowRight: .05 }[e.key]; if (d) { setSplit(split + d); e.preventDefault(); e.stopPropagation(); } };

// ---------- fri bevægelse ----------
const keys = new Set(), stick = { x: 0, y: 0 }, RAD = .28; let here;
const bbox = o => { const xs = o.q.map(p => p[0]), ys = o.q.map(p => p[1]); return { ...o, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
const alle = { solid: [...K.solids.castle, ...K.solids.both].map(bbox), floor: K.floors.map(bbox), rooms: K.ROOMS.map(bbox) }; let solid, floor, rooms, aar = [1313, 1400, 1500].find(y => y === store.get('kalo-aar')) ?? 1400, frost = store.get('kalo-vinter') ? 1 : 0, frostWish = frost;
const nuFindes = o => K.iAar(o, aar); const udvalg = () => { solid = alle.solid.filter(nuFindes); floor = alle.floor.filter(nuFindes); rooms = alle.rooms.filter(nuFindes); }; udvalg();
// om vinteren bærer isen på vigen og dammene
const jord = (x, y) => { const g = K.ground(x, y); return frostWish ? Math.max(g, K.SEA + .02, aar === 1500 && K.PONDS.some(q => K.inside([x, y], q)) ? K.POND + .02 : -99) : g; };
const near = (s, x, y, r) => x > s.x0 - r && x < s.x1 + r && y > s.y0 - r && y < s.y1 + r;
const support = (x, y, f) => { let h = jord(x, y); if (h > f + .6) h = -99; for (const s of floor) if (near(s, x, y, 0) && K.inside([x, y], s.q)) { const z = s.h(x, y); if (z <= f + .8 && z > h) h = z; } return h < -90 ? jord(x, y) : h; };
const blocked = (x, y, f = support(x, y, .3)) => (!frostWish && K.ground(x, y) < K.SEA + .3) || Math.hypot(x, y) > 1900 || solid.some(s => s.z1 > f + .55 && s.z0 < f + 1.8 && near(s, x, y, RAD) && K.polyDist([x, y], s.q) < RAD);
// husenes grundflader: står man på jorden uden for dem, er man ude, uanset hvordan rummene er tegnet
const houses = ['hall', 'chapel', 'frue', 'kitchen', 'scribe', 'house9', 'house8', 'tower', 'gate', 'north'].map(k => K.pt(K.PLAN[k])).concat([K.SMEDJE]), round = K.P(...K.PLAN.round);
const gang = K.pt([[1051, 1010], [1092, 1010], [1092, 1080], [1058, 1080]]), underRoof = (x, y) => houses.some(h => K.inside([x, y], h)) || Math.hypot(x - round[0], y - round[1]) < 2.7;
const roomAt = () => { let b = null; const out = me.f < 1.5 && !underRoof(me.x, me.y); for (const r of rooms) if (!out && me.f > r.z - .5 && me.f < r.z + (r.hoej ??= r.name.startsWith('Hovedtårnet') ? 5.4 : 2.6) && near(r, me.x, me.y, 0) && K.inside([me.x, me.y], r.q) && (!b || r.z > b.z || (r.z === b.z && r.x1 - r.x0 < b.x1 - b.x0))) b = r; if (!b && here && !out && me.f < 21 && (underRoof(me.x, me.y) || K.inside([me.x, me.y], gang))) b = here; return b; };      // i døre, trapper og gange husker man det sidste rum
let run = false;                                                 // løb i stedet for gang
function stand(x, y, f, to) { if (tur) stopTur(); setFly(false, true); me.x = x; me.y = y; me.f = support(x, y, f); me.z = me.f + EYE; if (to) aim(me, to); here = undefined; dirty = true; if (vr?.aktiv) vrHen = true; }
function setFly(v, keep) {
  flying = v; dirty = true; if (v || keep || mode !== 'walk') return;
  me.f = support(me.x, me.y, me.z - 1); for (let r = 0; r < 400 && blocked(me.x, me.y, me.f); r++) { const a = r * 2.4, d = Math.sqrt(r) * .3, x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d, f = support(x, y, me.f); if (!blocked(x, y, f)) { me.x = x; me.y = y; me.f = f; } }
}
for (const [id, k] of [['op', 'up'], ['ned', 'down']]) { const b = $(id); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); keys.add(k); }; b.onpointerup = b.onpointercancel = () => keys.delete(k); b.onkeydown = e => { if (e.key === 'Enter') keys.add(k); }; b.onkeyup = b.onblur = () => keys.delete(k); }
const CODE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run', KeyE: 'up', Space: 'up', KeyQ: 'down' };
addEventListener('keydown', e => {
  if (e.repeat || e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || mode !== 'walk') return; if (tur) { if (e.code === 'Escape') stopTur(); else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('tur-spil').click(); } return; } const n = +(e.code.match(/^(?:Digit|Numpad)(\d)$/)?.[1] ?? NaN), b = e.key?.toLowerCase();
  if (spil.laast() && (n >= 1 || 'fty'.includes(b) && b)) nej(); else if (n >= 1 && n <= K.VIEWPOINTS.length) goto(K.VIEWPOINTS[n - 1]); else if (b === 'i') $('mere').click(); else if (b === 'f') flying ? setFly(false) : $('flyv').click(); else if (b === 'r') pace(flying || !run); else if (b === 'c') $('cmp').click(); else if (b === 'n') $('nat').click(); else if (b === 'v') $('vinter').click(); else if (b === 'y') setAar({ 1313: 1400, 1400: 1500, 1500: 1313 }[aar]); else if (b === 'l') musik.skift(); else if (b === 't') openTure(); else if (b === 'm') { e.preventDefault(); openPlaces(); }
});
addEventListener('keydown', e => { const c = CODE[e.code]; if (c && e.target.tagName !== 'SELECT' && !e.ctrlKey && !e.metaKey && mode === 'walk' && !document.querySelector('dialog[open]') && !(e.code === 'Space' && e.target.tagName === 'BUTTON')) { keys.add(c); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(CODE[e.code])); addEventListener('blur', () => keys.clear());
function walk(dt) {
  const has = k => keys.has(k) ? 1 : 0; let f = has('f') - has('b') - stick.y, s = has('r') - has('l') + stick.x; const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n; }
  const v = (flying ? (16 + Math.max(0, me.z) * .35) * (keys.has('run') ? 2.4 : 1) : run || keys.has('run') ? (here ? 6 : 10) : 3.2) * dt, sn = Math.sin(yaw), cs = Math.cos(yaw), dx = (-sn * f + cs * s) * v, dy = (cs * f + sn * s) * v;
  if (flying) { me.x = clamp(me.x + dx, -1900, 1900); me.y = clamp(me.y + dy, -1900, 1900); me.z = clamp(me.z + (f * Math.sin(pitch) + (has('up') - has('down'))) * v, Math.max(jord(me.x, me.y), K.SEA) + 1.2, 260); }
  else { const st = Math.max(1, Math.ceil(v / .25)); for (let i = 0; i < st; i++) { if (!blocked(me.x + dx / st, me.y, me.f)) me.x += dx / st; if (!blocked(me.x, me.y + dy / st, me.f)) me.y += dy / st; const h = support(me.x, me.y, me.f); me.f = Math.max(h, me.f - Math.max(.25, dt * 5 / st)); } const g = me.f + EYE + lift; me.z += (g - me.z) * Math.min(1, dt * 9); if (Math.abs(g - me.z) > .005) dirty = true; }
  if (f || s || has('up') || has('down')) { dirty = true; if (!moved || !store.known) { moved = true; lift = 0; if (!cmpKept) cmp = false; if (!store.known) { store.known = true; store.set('kalo-kan', true); } } }
}
{ const el = $('stick'), nub = el.firstElementChild, set = (x, y) => { stick.x = x; stick.y = y; nub.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
  const mv = e => { const r = el.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width * .4), y = (e.clientY - r.top - r.height / 2) / (r.width * .4); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } set(x, y); };
  el.onpointerdown = e => { el.setPointerCapture(e.pointerId); mv(e); }; el.onpointermove = e => { if (el.hasPointerCapture(e.pointerId)) mv(e); }; el.onpointerup = el.onpointercancel = () => set(0, 0); }

// ---------- vælg sted ----------
const named = n => alle.rooms.find(r => r.name === n), GROUPS = [['Udsigtspunkter', K.VIEWPOINTS], ['Omgivelserne', K.AROUND], ['Erik Menveds borg', K.ROOMS.filter(r => r.aar === 1313).map(r => named(r.name))], ['Østfløjen', ['Den store sal', 'Kapellet', 'Bøssekælderen'].map(named)], ['Fruerstuefløjen', ['Fruerstuen', 'Lensmandens stue', 'Svendekælderen', 'Brøndkælderen'].map(named)], ['Andre huse', ['Køkkenet', 'Køkkenfolkenes kammer', 'Kornloftet', 'Smedjen', 'Skriverstuen', 'Småhusene'].map(named)], ['Tårne og port', [...['Hovedtårnet, 1. etage', 'Porttårnets vagtrum', 'Det runde tårn', 'Det runde tårn, øverst', 'Hjørnetårnet'].map(named), named('Tårnets underetage'), { name: 'Vægtergangen', at: K.P(840, 268), up: K.H.ringN, look: [...K.P(500, 296), 8.6], text: 'Den overdækkede gang oven på ringmuren, hvor vagterne gik i læ. Vist på tegningerne i bogen.' }]]];
const PLACES = GROUPS.flatMap(g => g[1]), isView = p => K.VIEWPOINTS.includes(p), nej = () => spil.sig(tr('I spillet skal I selv gå derhen')), pick = p => { if (spil.laast()) { $('steder').close(); return nej(); } p.at && !p.q ? goto(p) : gotoRoom(p); $('steder').close(); }, btn = new Map();
const oversaet = []; for (const [title, list] of GROUPS) { const g = document.createElement('section'), t = document.createElement('h3'), d = document.createElement('div'); g.className = 'gruppe'; g.dataset.view = title === 'Udsigtspunkter'; oversaet.push([t, title]); g.append(t, d); $('liste').append(g);
  list.forEach((p, i) => { const b = document.createElement('button'); if (isView(p)) { const n = document.createElement('i'); n.textContent = i + 1; b.append(n); } const t = document.createElement('span'); oversaet.push([t, p]); b.append(t); b.onclick = () => pick(p); d.append(b); btn.set(p, b); }); }
const current = () => mode === 'ar' ? vp : here ?? (moved ? null : spot);
const kortTekst = () => { $('steder-navn').textContent = tr(spil?.laast() ? 'Kort' : 'Vælg et sted'); $('korthint').textContent = tr(spil?.laast() ? 'Den blå pil viser, hvor I er.' : mode === 'ar' ? 'Tallene viser, hvor du skal stille dig.' : 'Tryk på kortet for at stille dig der.'); }, stedTekst = () => oversaet.forEach(([e, p]) => { e.textContent = tr(typeof p === 'string' ? p : navn(p)); });
function openPlaces() { const ar = mode === 'ar', c = current(); $('steder').classList.toggle('kunkort', spil.laast()); $('liste').querySelectorAll('section').forEach(s => { s.hidden = ar && s.dataset.view !== 'true'; }); kortTekst(); btn.forEach((b, p) => b.setAttribute('aria-current', p === c)); keys.clear(); $('steder').showModal(); }
const step = d => { const l = mode === 'ar' ? K.VIEWPOINTS : PLACES.filter(nuFindes), i = l.indexOf(current() ?? spot); pick(l[(i + d + l.length) % l.length]); };
$('sted').onclick = openPlaces; $('prev').onclick = () => step(-1); $('next').onclick = () => step(1); $('steder-luk').onclick = () => $('steder').close();
for (const id of ['steder', 'vis', 'about', 'skilt', 'gedboks', 'side']) $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).close(); });   // tryk ved siden af lukker

// ---------- træk og knib ----------
const touch = new Map();
let ned = null;
$('gl').onpointerdown = e => { ned = touch.size ? null : [e.clientX, e.clientY, performance.now()]; $('gl').setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); };
$('gl').onpointerup = e => { touch.delete(e.pointerId); if (ned && Math.hypot(e.clientX - ned[0], e.clientY - ned[1]) < 9 && performance.now() - ned[2] < 600 && !(mode === 'walk' && spil.ramt(e.clientX, e.clientY, touchy ? 34 : 18))) { const s = ramt(e.clientX, e.clientY, touchy ? 34 : 22); const G = gedRamt(e.clientX, e.clientY, touchy ? 26 : 14); if (G && (!s || G < Math.hypot(s.at[0] - me.x, s.at[1] - me.y))) spil.egenGed ? spil.nu.gedKlik() : visGed(); else if (s && !spil.egenGed) visSkilt(s); } ned = null; }; $('gl').onpointercancel = e => { touch.delete(e.pointerId); ned = null; };
$('gl').onpointermove = e => {
  const p = touch.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') $('gl').classList.toggle('klik', spil.ramt(e.clientX, e.clientY, 12, true) || !!ramt(e.clientX, e.clientY, 20, true) || !!gedRamt(e.clientX, e.clientY, 8)); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1], k = 2 * Math.tan(cam.fov * Math.PI / 360) / innerHeight;
  if (mode === 'ar') {
    if (started && !locked) { const t = arTarget(), D = Math.max(3, Math.hypot(t[0] - me.x, t[1] - me.y) - cal.dist);
      if (touch.size === 2) { const o = [...touch].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 20 && b > 20) cal.dist = clamp(cal.dist + D * (1 - a / b), -15, Math.min(15, D + cal.dist - 6)); }
      else { cal.yaw += dx * k; cal.up = clamp(cal.up + dy * k * D, -6, 6); }
      adjust(); }
  } else if (tur) { glance[0] = clamp(glance[0] + dx * k, -2.4, 2.4); glance[1] = clamp(glance[1] + dy * k, -1, 1); } else { yaw += dx * k; pitch = clamp(pitch + dy * k, -1.45, 1.45); }
  touch.set(e.pointerId, [e.clientX, e.clientY]); dirty = true;
};

// ---------- infostandere ----------
let visSkilte = store.get('kalo-skilte') ?? true; const proj = new THREE.Vector3(), straale = new THREE.Raycaster();
const skiltFindes = (s, old) => visSkilte && !old && nuFindes(s);        // ruinen i dag er uden folk
function stilSkilte(old) {                                     // inde ses kun rummets eget skilt, ude ses skiltene i nærheden
  for (const s of STANDERE) { const d = Math.hypot(s.at[0] - me.x, s.at[1] - me.y, s.hz - me.z), her = s.inde ? !!here && here.name === s.rum : !here || d < 14; s.o.visible = skiltFindes(s, old) && her && d < (s.inde ? 14 : mode === 'ar' || tur ? 40 : flying ? 110 : 42); { const k = d < 5 ? .2 + d * .034 : Math.max(.37, Math.min(2, d * .018)); s.skive.scale.setScalar(k); s.skive.position.y = s.hoej + .17 + k * .5; } if (s.F) s.F.g.visible = Math.hypot(s.at[0] - hoved.x, s.at[1] + hoved.z) > .62 || Math.abs(s.gulv + 1 - hoved.y) > 1.6; if (spil?.egenGed) s.o.visible = false; }
}
const taet = () => { if (!visSkilte || flying || mode !== 'walk' || tur) return null; let b = null, m = 4.5; for (const s of STANDERE) if (skiltFindes(s, false) && (!s.inde || here?.name === s.rum) && Math.abs(s.hz - me.z) < 1.3) { const d = here && here.name === s.rum ? .1 : Math.hypot(s.at[0] - me.x, s.at[1] - me.y); if ((!here || s.inde) && d < m) { m = d; b = s; } } return b; };
const faste = () => aar === 1313 ? [borg13] : [castle.body, castle.tower, ...(aar === 1500 ? [skriver] : [])];      // det, der kan skjule skilte, ged og mønter
function ramt(x, y, tol, let_) {                               // skiltet under fingeren, hvis der ikke er en mur imellem
  const old = (mode === 'ar' ? false : cmpOn() && x < split * innerWidth); let b = null, m = 1e9; stilSkilte(old);
  for (const s of STANDERE) { if (!s.o.visible) continue; let d = 1e9, dyb = 1; for (const [h, r] of [[s.skive.position.y, s.skive.scale.x / 2], [s.hoej * .9, .16], [s.hoej * .68, .27], [s.hoej * .42, .27], [s.hoej * .16, .24]]) { proj.copy(K.V3(...s.at, s.gulv + h)); const D = proj.distanceTo(cam.position); proj.project(cam); if (proj.z > 1) continue; const px = (proj.x + 1) / 2 * innerWidth, py = (1 - proj.y) / 2 * innerHeight, R = r / D / Math.tan(cam.fov * Math.PI / 360) * innerHeight / 2, e = Math.hypot(px - x, py - y) - R; if (e < d) { d = e; dyb = D; } } if (d < tol) { const v = Math.max(0, d) + dyb * .5; if (v < m) { m = v; b = s; } } }
  if (!b || let_) return b; const til = K.V3(...b.at, b.hz), v = til.sub(cam.position), L = v.length(); straale.set(cam.position, v.normalize()); straale.far = L - .3; const mure = (old ? [ruin] : faste()).flatMap(g => g.children); return straale.intersectObjects(mure, false).length ? null : b;
}
// geden: find hende, og klik
let slukFyr = null, fundet = store.get('kalo-ged') ?? 0;
function gedRamt(x, y, tol) {                                 // afstanden til geden, hvis hun står under fingeren og ikke er skjult
  if (!ged.klar || mode !== 'walk' || cmpOn() && x < split * innerWidth) return 0; const c = K.V3(ged.x, ged.y, ged.z + .55), D = c.distanceTo(cam.position); if (D > 250) return 0; proj.copy(c).project(cam); if (proj.z > 1) return 0;
  const R = .62 / D / Math.tan(cam.fov * Math.PI / 360) * innerHeight / 2; if (Math.hypot((proj.x + 1) / 2 * innerWidth - x, (1 - proj.y) / 2 * innerHeight - y) > Math.max(R, Math.min(R + tol, tol * 1.6))) return 0;
  straale.set(cam.position, c.sub(cam.position).normalize()); straale.far = D - .7; const ting = [...faste(), ...(aar === 1313 ? [] : [bridge]), lands[aar]].flatMap(g => g.isMesh ? [g] : g.children); return straale.intersectObjects(ting, false).length ? 0 : D;
}
function visGed() {
  fundet++; store.set('kalo-ged', fundet); $('ged-antal').textContent = fundet === 1 ? tr('Første gang du finder hende!') : tr('Du har nu fundet hende {x} gange.', { x: tal(fundet) }); ged.hop = 3; ged.hvil = Math.max(ged.hvil, 3); keys.clear(); if (tur) tur.play = false;
  $('fyr').hidden = false; slukFyr?.(); slukFyr = fyrvaerkeri($('fyr'), matchMedia('(prefers-reduced-motion: reduce)').matches); $('gedboks').showModal(); $('gedboks').scrollTop = 0;
}
const aabnSide = () => { if ($('vis').open) $('vis').close(); $('side').showModal(); $('side').scrollTop = 0; }; $('side-knap').onclick = $('side-knap2').onclick = aabnSide; $('side-luk').onclick = () => $('side').close();
$('ged-luk').onclick = () => $('gedboks').close(); $('gedboks').addEventListener('close', () => { slukFyr?.(); slukFyr = null; $('fyr').hidden = true; ged.hvil = 0; ged.til = 26; ged.flugt = 9; ged.hop = 0; if (tur && !tur.done) tur.play = true; });
function visSkilt(s) {
  $('skilt-navn').textContent = tr(s.navn); $('skilt-hvad').textContent = tr(s.hvad); $('skilt-dele').replaceChildren(...[['Det ved vi', s.ved], ['Det er gæt', s.gaet], ['I dag', s.idag]].filter(d => d[1]).flatMap(([h, t]) => { const a = document.createElement('h3'), b = document.createElement('p'); a.textContent = tr(h); b.textContent = tr(t); return [a, b]; })); $('skilt-kilde').textContent = tr('Kilder: {x}', { x: s.k.map(k => tr(k, null, true)).join('; ') }); keys.clear(); if (tur) tur.play = false; $('skilt').showModal(); $('skilt').scrollTop = 0;
}
$('skilt-luk').onclick = () => $('skilt').close(); $('skilt').addEventListener('close', () => { if (tur && !tur.done) tur.play = true; }); $('mere').onclick = () => { const s = taet(); if (s) visSkilt(s); };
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
  ['På byggepladsen', 'Gennem porten, forbi mursten og kalk, ind i begge tårne og op på muren.']], turNu = () => aar === 1313 ? TURE13 : TURE;
const turnavne = () => aar !== 1400 ? turNu() : TURE.map(([n, x]) => [n, x.replace('forbi ladegården og ridebanen', 'op over øen forbi forborgen').replace('I luften om ladegården, voldgravene', 'I luften om forborgen, voldgravene').replace('boder, dyr, småhuse og skriverstue', 'boder, dyr og småhuse')]);
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const turfil = {}, hentTure = async () => { const y = aar; ture = turfil[y] ??= await (await fetch(`./ture${y}.json`)).json(); };
async function openTure() { if (mode === 'ar') await setMode('walk'); await hentTure(); $('turliste').replaceChildren(); if (true) turnavne().forEach(([n, x], i) => { const b = document.createElement('button'); for (const [e, v] of [['i', i + 1], ['b', tr(n)], ['small', mmss(ture[i].n / 10)], ['span', tr(x)]]) { const q = document.createElement(e); q.textContent = v; b.append(q); } b.onclick = () => { $('ture').close(); startTur(i); }; $('turliste').append(b); }); keys.clear(); if (tur) tur.play = false; $('ture').showModal(); }
async function startTur(i) { await hentTure(); tur = { i, d: ture[i], t: 0, play: true }; flying = true; moved = true; here = undefined; lift = 0; glance = [0, 0]; document.body.classList.add('tur'); $('rejse').hidden = false; $('tur-navn').textContent = tr(turNu()[i][0]); ride(0); seen = 3; gloom = 0; dirty = true; }
function stopTur() { if (!tur) return; tur = null; roll = zoom = 0; document.body.classList.remove('tur'); $('rejse').hidden = true; if (me.z - K.ground(me.x, me.y) < 9 || here) { me.z = me.f + EYE; setFly(false); } else flying = true; here = undefined; dirty = true; }
function ride(dt) {                                          // Catmull-Rom mellem ti punkter i sekundet, så bevægelsen er blød ved enhver billedhastighed
  const { d } = tur; if (tur.play) { tur.t += dt; if (tur.t >= (d.n - 1) / 10) { tur.t = (d.n - 1) / 10; tur.play = false; tur.done = true; } } const s = tur.t * 10, k = Math.min(d.n - 2, Math.floor(s)), u = s - k, at = (c, j) => d[c][clamp(j, 0, d.n - 1)], cr = c => { const a = at(c, k - 1), b = at(c, k), e = at(c, k + 1), f = at(c, k + 2); return .5 * (2 * b + (e - a) * u + (2 * a - 5 * b + 4 * e - f) * u * u + (3 * b - a - 3 * e + f) * u * u * u); };
  me.x = cr('x'); me.y = cr('y'); me.z = cr('z'); me.f = me.z - EYE; const drag = touch.size > 0; if (!drag) glance = glance.map(v => v * Math.exp(-dt * 1.6)); yaw = cr('a') + glance[0]; pitch = clamp(cr('b') + glance[1], -1.45, 1.45); roll = cr('r'); zoom = cr('f'); if (tur.play || drag || Math.abs(glance[0]) + Math.abs(glance[1]) > .001) dirty = true;
  if (document.activeElement !== $('tur-pos') || tur.play) $('tur-pos').value = tur.t * 10 / (d.n - 1); const c = tr('{a} af {b}', { a: mmss(tur.t), b: mmss(d.n / 10) }); if ($('tur-tid').textContent !== c) $('tur-tid').textContent = c; const p = tur.done ? '↻' : tur.play ? '❚❚' : '►', q = tr(tur.done ? 'Se turen igen' : tur.play ? 'Pause' : 'Fortsæt'); if ($('tur-spil').textContent !== p) $('tur-spil').textContent = p; if ($('tur-spil').ariaLabel !== q) $('tur-spil').ariaLabel = q;
}
$('turknap').onclick = openTure; $('ture-luk').onclick = () => $('ture').close(); $('tur-stop').onclick = stopTur; $('tur-naeste').onclick = () => startTur((tur.i + 1) % turNu().length); $('tur-spil').onclick = () => { if (tur.done) { tur.t = 0; tur.done = false; tur.play = true; } else tur.play = !tur.play; dirty = true; }; $('tur-pos').oninput = e => { tur.t = e.target.value * (tur.d.n - 1) / 10; tur.done = false; ride(0); dirty = true; };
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
let relight = () => {};
const titler = () => { $('titel').textContent = document.title = tr({ 1313: 'Kalø i 1313', 1400: 'Kalø i 1400-tallet', 1500: 'Kalø omkring 1500' }[aar]); $('split').children[1].textContent = tr({ 1313: 'År 1313', 1400: '1400-tallet', 1500: 'Omkring 1500' }[aar]); stedTekst(); };
function setAar(y) {
  aar = y; store.set('kalo-aar', y); musik?.nytAar(); K.setAar(y); shared.uBro.value = y === 1500 ? 1 : 0; saetHoejde(); ged.hent(y).then(() => dirty = true, () => {}); if (!lands[y]) { lands[y] = K.buildLand(mats); scene.add(lands[y]); tune(); paint(); } udvalg(); relight(y); alle.rooms.forEach(r => { r.lys = r.lysNat = undefined; }); here = undefined;
  const l = [...torches, ...K.lights].filter(nuFindes); skaer.geometry.dispose(); skaer.geometry = halos(l, mats.skaer).geometry; for (const m of [...flame.children, ...fakkel.children]) m.visible = K.iAar(m.userData, y);
  torches.filter(t => !t.lygte && nuFindes(t)).sort((a, b) => Math.hypot(a.at[0] + 14, a.at[1] - 10) - Math.hypot(b.at[0] + 14, b.at[1] - 10)).slice(0, 12).forEach((t, i) => shared.uBaal.value[i].set(t.at[0], t.at[2], -t.at[1], t.r > .2 ? 30 : 17));
  for (const k in maps) { maps[k].dispose(); delete maps[k]; } sun.shadow.map = null; for (const [id, v] of [['aar1313', 1313], ['aar1400', 1400], ['aar1500', 1500]]) $(id).setAttribute('aria-pressed', y === v); titler(); btn.forEach((b, p) => { b.hidden = !nuFindes(p); }); $('liste').querySelectorAll('section').forEach(s => { s.classList.toggle('tom', ![...s.querySelectorAll('button')].some(b => !b.hidden)); });
  if (tur) stopTur(); else if (mode === 'walk' && !flying) { if (spot && !moved && nuFindes(spot)) { spot.at ? goto(spot) : gotoRoom(spot); } else { me.f = support(me.x, me.y, me.f + 3); if (blocked(me.x, me.y, me.f)) goto(vp); } } dirty = true;
}
$('aar1313').onclick = () => setAar(1313); $('aar1400').onclick = () => setAar(1400); $('aar1500').onclick = () => setAar(1500);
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
  cam.updateProjectionMatrix(); hoved.copy(cam.position);
}
function scene_(old) {                                      // hvad der er fremme i billedet. old: i dag
  const ar = mode === 'ar'; const da = !old && !ar, y5 = aar === 1500, y4 = aar === 1400, y3 = aar === 1313; castle.body.visible = !old && !y3; borg13.visible = !old && y3; flame.visible = !old && !ar && mode === 'walk'; castle.tower.visible = !old && !y3 && !(ar && (oppe() || iTaarn(here))); castle.yard.visible = da && !y3; gods.visible = da; liv.visible = folk.visible = da && !y3; gods15.visible = liv15.visible = folk15.visible = da && y5; gods14.visible = folk14.visible = da && y4; gods13.visible = folk13.visible = da && y3; skriver.visible = !old && (y5 || falskSkriver) && !(ar && !locked); istap.forEach((m, i) => { m.visible = da && frost > .4 && [!y3, y5, y4, y3][i]; }); sne.visible = !ar && frost > .02 && !here; sten.visible = old && !ar; fakkel.visible = skaer.visible = !old && !ar && night > .02; ruin.visible = bridgeNow.visible = old && !ar; bridge.visible = da && !y3; for (const y in lands) lands[y].visible = !ar && +y === (old ? 1500 : aar); sky.visible = !ar; outline.visible = ar && !locked && started;
  if (ar && !locked) castle.body.visible = castle.tower.visible = borg13.visible = false;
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
let last = performance.now(), flick2 = 0, fps = 0, slow = 0, drew = false, flick = 0;
function frame(now) {
  if (vr?.aktiv) return;                                         // VR har sin egen løkke i vr.js
  const raw = (now - last) / 1000, dt = Math.min(.1, raw); last = now;
  if (drew && raw > 0 && raw < 3) { fps = fps ? fps * .94 + .06 / raw : 1 / raw; slow = Math.max(0, slow + (raw > .045 ? raw : -raw * 2)); if (slow > 3 && quality === 'fuld' && store.get('kalo-hint') !== false) { $('hint').hidden = false; slow = -1e9; } } drew = dirty; if (mode === 'walk') { tur ? ride(dt) : walk(dt); indoors(dt); if (gloom > .5 && K.lights.some(l => Math.hypot(l.at[0] - me.x, l.at[1] - me.y) < 14) && (quality === 'fuld' || now - flick > 90)) { flick = now; shared.uTime.value = now / 1000; const f = .96 + .07 * Math.sin(now * .011) * Math.sin(now * .0043 + 1); shared.uFire.value.setRGB(f, f * .27, f * .05); dirty = true; } }
  if (mode === 'walk') {
    if (Math.abs(night - nightWish) > .001) { night = clamp(night + Math.sign(nightWish - night) * dt / 2.6, 0, 1); dusk(); }
    if (Math.abs(frost - frostWish) > .001) { frost = clamp(frost + Math.sign(frostWish - frost) * dt / 2.6, 0, 1); dusk(); }
    const close = frost > 0 || Math.hypot(me.x - 30, me.y + 50) < 330 && !(cmpOn() && split > .98); if ((alive && close || night > 0) && (quality === 'fuld' || now - flick2 > 31)) { flick2 = now; shared.uTime.value = now / 1000; if (alive && close) { folk.userData.tick(now / 1000, me); ged.tick(now / 1000, me); } if (night > 0) { const f = .95 + .07 * Math.sin(now * .011) * Math.sin(now * .0043 + 1); shared.uFire.value.setRGB(f, f * .27, f * .05); } dirty = true; }
    follow(); if (!tur) spil.tick(now / 1000, me);
  }
  friTick(dt); chrome(); if (dirty) { dirty = false; pose(); lighting(); gl.setScissorTest(false); gl.setClearColor(0, 0); gl.clear(); const x = mode === 'ar' || cmpOn() ? split * innerWidth : 0;
    if (mode === 'ar') draw(false, locked ? x : 0, innerWidth); else { if (x > 0) draw(true, 0, x); draw(false, x, innerWidth); } window.moveDot(); }
  requestAnimationFrame(frame);
}
// ---------- spillet De 66 mønter ----------
let falskSkriver = false, natFoer = null; const spilgruppe = new THREE.Group(); spilgruppe.visible = false; scene.add(spilgruppe);
const spil = lavSpil({ gruppe: spilgruppe, scene, cam, store, ged, yaw: () => yaw, folkMat: mats.folk, skriver: v => { falskSkriver = v; dirty = true; },
  sigt: (a, b) => { const A = K.V3(...a), v = K.V3(...b).sub(A), L = v.length(); straale.set(A, v.normalize()); straale.far = L; return !straale.intersectObjects(faste().flatMap(g => g.children), false).length; },
  se: (p, look) => { if (tur) stopTur(); stand(p[0], p[1], K.ground(...p) + .4, look); spot = null; moved = true; }, nat: v => { if (v === null) { if (natFoer !== null) nightWish = natFoer; natFoer = null; } else { natFoer ??= nightWish; nightWish = v ? 1 : 0; } dusk(); }, blocked, support, inside: K.inside, rolig: matchMedia('(prefers-reduced-motion: reduce)').matches, aar: () => aar, tegn: () => { dirty = true; }, stopTaster: () => keys.clear(), fyr: c => fyrvaerkeri(c, matchMedia('(prefers-reduced-motion: reduce)').matches),
  sted: n => K.VIEWPOINTS.find(v => v.name === n) ?? K.AROUND.find(v => v.name === n) ?? alle.rooms.find(r => r.name === n), gaa: s => { if (tur) stopTur(); s.q ? gotoRoom(s) : s.look && !s.name ? (stand(...s.at, K.ground(...s.at) + .4, s.look), spot = null, moved = true) : goto(s); }, me: () => me, kort: openPlaces, kig: p => { aim(me, p); dirty = true; }, iSted: s => !flying && (s.q ? here === s : (!here || s.up !== undefined) && Math.hypot(me.x - s.at[0], me.y - s.at[1]) < 9 && (s.up === undefined || Math.abs(me.f - s.up) < 1.5)),
  iGaard: (x, y) => K.inside([x, y], ringIn) && !underRoof(x, y), faste, fri: q => { const v = q.clone().sub(cam.position), L = v.length(); straale.set(cam.position, v.normalize()); straale.far = L - .3; return !straale.intersectObjects(faste().flatMap(g => g.children), false).length; },
  begynd: y => { if (tur) stopTur(); if (flying) setFly(false); if (mode === 'ar') setMode('walk'); if (aar !== y) setAar(y); cmp = cmpWish = false; dirty = true; }, stoppet: y => { if (y !== aar) setAar(y); dirty = true; } });
scene.userData.spil = v => { spilgruppe.visible = v && spil.igang && spil.nu.id === '66' && spil.nu.viser(); const f = spil.SPIL.find(s => s.id === 'falsk').ting; f.visible = v && spil.nu?.id === 'falsk'; };
// solide klodser og rum skal være klar, før første visning
dusk(); tune(); paint(); const [lysAar] = await Promise.all([applyLight({ borg13, gods13, skriver, gods15, gods14, liv15, borg: castle.body, taarn: castle.tower, gaard: castle.yard, bro: bridge, bronu: bridgeNow, ruin, gods, liv, sten }), Promise.race([mats.done, new Promise(r => setTimeout(r, 20000))])]); relight = lysAar; await setMode('walk'); setAar(aar); $('load').remove(); requestAnimationFrame(frame);
{ const q = new URLSearchParams(location.search).get('spil'); if (q !== null) spil.start(q); }
musik = lavMusik({ store, aar: () => aar });
const guide = lavGuide({ lille: smaa, touch: touchy, foer: () => { if (tur) stopTur(); if (flying) setFly(false); } }); $('guide-knap').onclick = guide.start; if (new URLSearchParams(location.search).get('spil') === null) lavVelkomst({ guide }).vis();
// ---------- VR-briller ----------
const landLet = new Set(['kampe', 'fjern', 'bush', 'trae', 'grass', 'landevej']); let foerVR = null, vrTid = 0;
vr = lavVR({
  gl, scene, cam, me, blocked, support, mur: (x, y, z) => solid.some(s => z > s.z0 && z < s.z1 && near(s, x, y, 0) && K.inside([x, y], s.q)),
  hen: () => { if (!vrHen) return null; vrHen = null; return { yaw }; }, flyttet: () => { moved = true; spot = null; here = undefined; },
  async begynd() { foerVR = { quality, cmp, cmpWish }; document.querySelectorAll('dialog[open]').forEach(d => d.close()); if (tur) stopTur(); if (spil.igang) spil.stop?.(); if (flying) setFly(false); if (mode === 'ar') await setMode('walk'); await setQuality('let'); store.set('kalo-kvalitet', foerVR.quality); cmp = cmpWish = false; gl.autoClear = true; gl.setScissorTest(false); goto(K.VIEWPOINTS.find(v => v.name === 'Borggården') ?? vp); cmp = false; vrHen = true; },     // borggården er lettest at tegne, for murene skjuler landskabet
  slut() { gl.autoClear = false; cmpWish = foerVR.cmpWish; cmp = false; for (const y in lands) lands[y].children.forEach(m => { m.visible = true; }); tune(); const k = foerVR.quality; last = performance.now(); pitch = 0; stand(me.x, me.y, me.f); vrHen = null; resize(); if (k !== quality) setQuality(k); dirty = true; requestAnimationFrame(frame); },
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
const gaaVR = () => vr.begynd().catch(e => { console.warn('vr', e); $('noarhead').textContent = tr('VR kunne ikke startes'); $('noartext').textContent = tr('Prøv at genindlæse siden i brillernes browser, og giv den lov til at bruge VR.'); $('noar').showModal(); });
vr.findes().then(v => { $('vr').hidden = $('velk-vr').hidden = !v; if (v) matsFor('let'); }); $('vr').onclick = $('velk-vr').onclick = gaaVR;
vedSprog(() => { spil.tekst(); shown = ''; chrome(); dusk(); titler(); menuTekst(); kortTekst(); adjust(); guide.tegn(); if (tur) $('tur-navn').textContent = tr(turNu()[tur.i][0]); dirty = true; });
flok.hent().then(() => { for (const k in maps) { maps[k].dispose(); delete maps[k]; } sun.shadow.map = null; saetHoejde(); dirty = true; }, e => console.warn('figurer', e));
window.kalo = { vr, fri, musik, flok, STANDERE, parts: { borg13, gods13, borg: castle.body, taarn: castle.tower, gaard: castle.yard, bro: bridge, bronu: bridgeNow, ruin, land: lands[1500], skriver, gods, gods15, gods14, liv, liv15, sten }, lands, folk: [folk, folk15, folk14, folk13], setAar, setFrost: v => { frost = frostWish = v; dusk(); }, solid: () => solid, fakler: torches, tur: (i, s) => startTur(i).then(() => { tur.t = s; tur.play = false; ride(0); }), setNight: v => { nightWish = v; night = v; dusk(); }, setAlive, cmpOff: () => { cmp = cmpWish = false; dirty = true; }, setBrick, setQuality, quality: () => quality, fps: () => fps, info: gl.info, ildsteder: K.lights, me, cal, goto: id => goto(K.VIEWPOINTS.find(v => v.id === id)), state: () => ({ mode, cmp: cmpOn(), navn: whereAmI(), split, yaw, pitch, flying, run, locked, started }), look: (y, p) => { yaw = y; pitch = p; dirty = true; }, blocked, support, stand, get rooms() { return rooms; }, get aar() { return aar; }, roomAt, exposure: () => gl.toneMappingExposure, skilte: STANDERE, ramt, visSkilt, cam, gotoRoom, ged, gedRamt, visGed, guide, spil };
