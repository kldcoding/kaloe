// VR-briller (WebXR): borgen tegnes til begge øjne i rigtig størrelse. Man peger og trykker for at hoppe,
// drejer i ryk med styrepinden og læser på tavler i luften. Knappen vises kun, når browseren melder, at der er VR-briller.
import * as THREE from 'three';
import { tr, tal } from './sprog.js';

const INK = '#10242b', PAPIR = '#f7f4ea', GUL = '#ffd23f', TEGL = '#a8472c', RYK = Math.PI / 6;
const SKALA = .85;                                                // skarphed: 1 er brillernes egen anbefaling, lavere tal kører lettere

// ---------- tavle: et lærred med tekst og knapper, der hænger i luften ----------
class Tavle {
  constructor(b, h, bredde) {
    this.c = document.createElement('canvas'); this.c.width = b; this.c.height = h; this.x = this.c.getContext('2d'); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(bredde, bredde * h / b), new THREE.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); this.m.renderOrder = 50; this.m.visible = false; this.m.frustumCulled = false; this.knapper = []; this.over = -1; this.tegn = null;
  }
  get aaben() { return this.m.visible; }
  luk() { this.m.visible = false; this.over = -1; }
  vis(tegn) { this.tegn = tegn; this.m.visible = true; this.nyt(); }
  nyt() { if (!this.tegn) return; const { x, c } = this; x.clearRect(0, 0, c.width, c.height); x.fillStyle = PAPIR; x.beginPath(); x.roundRect(4, 4, c.width - 8, c.height - 8, 44); x.fill(); x.textBaseline = 'alphabetic'; this.knapper = []; this.tegn(this); this.t.needsUpdate = true; }
  skrift(px, fed) { this.x.font = `${fed ? 800 : 500} ${px}px Inter, system-ui, sans-serif`; }
  tekst(s, X, Y, B, px, o = {}) {                                  // ombrudt tekst. Giver næste linjes plads tilbage
    this.skrift(px, o.fed); this.x.fillStyle = o.farve ?? INK; this.x.textAlign = 'left'; let l = ''; const ud = []; for (const w of s.split(' ')) { const n = l ? l + ' ' + w : w; if (this.x.measureText(n).width > B && l) { ud.push(l); l = w; } else l = n; } ud.push(l);
    if (!o.maal) ud.forEach((q, i) => this.x.fillText(q, X, Y + px + i * px * 1.32)); return Y + ud.length * px * 1.32;
  }
  knap(s, X, Y, B, H, f, o = {}) {
    const i = this.knapper.push({ X, Y, B, H, f }) - 1, x = this.x; x.fillStyle = o.valgt ? INK : o.farve ?? (this.over === i ? GUL : '#e2e1d8'); if (o.farve && this.over === i) x.fillStyle = '#c4583a'; x.beginPath(); x.roundRect(X, Y, B, H, 20); x.fill(); x.fillStyle = o.valgt || o.farve ? '#fff' : INK;
    let px = o.px ?? 34; do this.skrift(px, true); while (x.measureText(s).width > B - 28 && --px > 16); x.textAlign = 'center'; x.fillText(s, X + B / 2, Y + H / 2 + px * .36);
  }
  peg(uv) { const X = uv.x * this.c.width, Y = (1 - uv.y) * this.c.height; return this.knapper.findIndex(k => X >= k.X && X <= k.X + k.B && Y >= k.Y && Y <= k.Y + k.H); }
  overK(i) { if (i !== this.over) { this.over = i; this.nyt(); } }
}

export function lavVR(A) {
  const { gl, scene, cam, me } = A, rig = new THREE.Group(), V = () => new THREE.Vector3(), tavle = new Tavle(1024, 1180, 1.05), hoved = V(), d = V(), o = V(), tmp = V(), q = new THREE.Quaternion(), straale = new THREE.Raycaster();
  let session = null, sidst = 0, bil = 0, vent = false, sigter = null, hop = null, side = 0, emne = '';
  scene.add(rig); rig.visible = false; scene.add(tavle.m);
  // sigtelinje af små kugler og en ring, hvor man lander
  const N = 30, bue = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 7, 5), new THREE.MeshBasicMaterial({ color: GUL, toneMapped: false }), N), ring = new THREE.Mesh(new THREE.RingGeometry(.24, .36, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: GUL, transparent: true, opacity: .9, toneMapped: false, depthTest: false, side: THREE.DoubleSide })); bue.frustumCulled = false; ring.renderOrder = 40; bue.visible = ring.visible = false; scene.add(bue, ring);
  const slør = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })); slør.position.z = -.3; slør.renderOrder = 60; slør.visible = false; slør.frustumCulled = false;
  const M4 = new THREE.Matrix4(), greb = new THREE.MeshBasicMaterial({ color: '#2b3a40' }), straal = new THREE.MeshBasicMaterial({ color: GUL, transparent: true, opacity: .75, toneMapped: false });
  const haender = [0, 1].map(i => {
    const c = gl.xr.getController(i), g = new THREE.Mesh(new THREE.CapsuleGeometry(.017, .08, 3, 8).rotateX(Math.PI / 2), greb), s = new THREE.Mesh(new THREE.BoxGeometry(.004, .004, 1).translate(0, 0, -.5), straal), H = { i, c, g, s, kilde: null, pind: false, drejet: false, knap: false, fig: null, uv: null }; g.position.z = .04; c.add(g, s); rig.add(c);
    c.addEventListener('connected', e => { H.kilde = e.data; }); c.addEventListener('disconnected', () => { H.kilde = null; if (sigter === H) slip(false); });
    c.addEventListener('selectstart', () => tryk(H)); c.addEventListener('selectend', () => { if (sigter === H && !H.pind) slip(true); }); return H;
  });

  // ---------- plads ----------
  const hovedYaw = () => { cam.getWorldQuaternion(q); d.set(0, 0, -1).applyQuaternion(q); return Math.hypot(d.x, d.z) < .05 ? rig.rotation.y : Math.atan2(-d.x, -d.z); };
  function drej(v) { const p = cam.getWorldPosition(tmp); rig.position.sub(p).applyAxisAngle(THREE.Object3D.DEFAULT_UP, v).add(p); rig.rotation.y += v; opdater(); }
  function saet(x, y, f, yaw) {                                   // flyt, så hovedet er over (x, y) og fødderne i højden f
    opdater(); if (yaw !== undefined) drej(yaw - hovedYaw()); cam.getWorldPosition(tmp); rig.position.x += x - tmp.x; rig.position.z += -y - tmp.z; rig.position.y = f; me.x = x; me.y = y; me.f = f; opdater();
  }
  function opdater() { rig.updateMatrixWorld(true); gl.xr.updateCamera(cam); cam.updateMatrixWorld(true); cam.getWorldPosition(hoved); }
  // ---------- hop ----------
  function sigt(H) {
    H.c.getWorldPosition(o); d.set(0, 0, -1).applyQuaternion(H.c.getWorldQuaternion(q)); const v = 8.2, g = 9.8, dt = .045; let z = o.y, fund = null, n = 0;
    for (let k = 1; k < 60 && !fund; k++) {
      const t = k * dt, X = o.x + d.x * v * t, Y = -(o.z + d.z * v * t), Z = o.y + d.y * v * t - g * t * t / 2; if (n < N) { M4.makeTranslation(X, Z, -Y); bue.setMatrixAt(n++, M4); }
      if (A.mur(X, Y, Z)) { fund = { x: X, y: Y, f: Z, ok: false, mur: true }; break; }
      const h = A.support(X, Y, Z); if (Z <= h && z >= h - .15) { fund = { x: X, y: Y, f: h, ok: false }; for (const [r, a] of [[0, 0], ...[.25, .45, .65].flatMap(r => [0, 1, 2, 3, 4, 5, 6, 7].map(a => [r, a * Math.PI / 4]))]) { const x = X + Math.cos(a) * r, y = Y + Math.sin(a) * r, f = A.support(x, y, h + .1); if (Math.abs(f - h) < .7 && Math.abs(f - me.f) < 1.7 && !A.blocked(x, y, f)) { Object.assign(fund, { x, y, f, ok: true }); break; } } } z = Z;
    }
    bue.count = n; bue.instanceMatrix.needsUpdate = true; bue.updateMatrixWorld(); bue.visible = true; hop = fund?.ok ? fund : null; const farve = hop ? GUL : '#e2573a'; bue.material.color.set(farve); ring.visible = !!hop; if (hop) ring.position.set(hop.x, hop.f + .03, -hop.y);
  }
  function slip(ja) { const h = hop; sigter = null; hop = null; bue.visible = ring.visible = false; if (ja && h) blink(() => { saet(h.x, h.y, h.f); A.flyttet(); }); }
  let blinkT = 0, blinkF = null; function blink(f) { if (blinkF) blinkF(); blinkF = f; blinkT = 1; }     // et kort sort glimt, så hoppet ikke føles som et ryk

  // ---------- peg og tryk ----------
  function peg(H) {                                               // hvad peger hånden på: tavlen, en person eller ingenting
    H.uv = null; H.fig = null; let L = 1.6; H.c.getWorldPosition(o); d.set(0, 0, -1).applyQuaternion(H.c.getWorldQuaternion(q));
    if (tavle.aaben) { straale.set(o, d); straale.far = 6; const r = straale.intersectObject(tavle.m)[0]; if (r) { H.uv = r.uv; L = r.distance; } }
    if (!H.uv) { const s = A.figur(o, d); if (s) { H.fig = s; L = Math.min(8, s.L); } } H.s.scale.z = L; H.s.visible = sigter !== H;
  }
  function tryk(H) {
    if (vent) return; peg(H); if (H.uv) { const k = tavle.peg(H.uv); if (k >= 0) { const f = tavle.knapper[k].f; f(); } return; }
    if (H.fig && A.fri(H.c.getWorldPosition(o), H.fig)) { H.fig.ged ? (A.fandtGed(), gedTavle()) : infoTavle(H.fig.s); return; } if (tavle.aaben && emne !== 'menu') tavle.luk(); sigter = H; H.pind = false;
  }
  function foran(skraa = 0, afstand = skraa ? 1.55 : 1.35) {                       // hæng tavlen foran øjnene, lidt til siden, så man stadig kan se det, man spørger om
    const a = hovedYaw() - skraa; tavle.m.position.set(hoved.x - Math.sin(a) * afstand, hoved.y - .12, hoved.z - Math.cos(a) * afstand); tavle.m.lookAt(hoved.x, hoved.y - .12, hoved.z); tavle.m.updateMatrixWorld(true);
  }
  function aabn(navn, tegn, skraa) { emne = navn; foran(skraa); tavle.over = -1; tavle.vis(tegn); }
  const lukKnap = t => t.knap(tr('Luk'), 60, 1050, 904, 90, () => tavle.luk(), { farve: TEGL });
  const velkomst = () => aabn('hjaelp', t => {
    let y = t.tekst(tr('Velkommen til Kalø!'), 60, 50, 904, 66, { fed: true, farve: TEGL }) + 26;
    for (const [h, s] of [['Hop', 'Peg på jorden, hold aftrækkeren nede, og slip. Så står du dér.'], ['Drej', 'Skub styrepinden til siden.'], ['Mød folkene', 'Peg på en person med gul kant, og tryk.'], ['Menu', 'Tryk på A, B, X eller Y. Her skifter du sted, årstal og tid på dagen.']]) { y = t.tekst(tr(h), 60, y, 904, 42, { fed: true }) + 2; y = t.tekst(tr(s), 60, y, 904, 38) + 24; }
    t.tekst(tr('Det her er en prøve. Bliver du svimmel, så tag brillerne af og hold en pause.'), 60, y + 6, 904, 32, { farve: '#4b5c60' }); t.knap(tr('Kom i gang'), 60, 1050, 904, 90, () => tavle.luk(), { farve: TEGL });
  });
  const infoTavle = s => aabn('info', t => {
    const dele = [['', s.hvad], ['Det ved vi', s.ved], ['Det er gæt', s.gaet], ['I dag', s.idag]].filter(x => x[1]), skriv = (px, maal) => { let y = 40; y = t.tekst(tr(s.navn), 60, y, 904, px * 1.65, { fed: true, farve: TEGL, maal }) + 10; for (const [h, x] of dele) { if (h) y = t.tekst(tr(h), 60, y, 904, px * 1.05, { fed: true, maal }); y = t.tekst(tr(x), 60, y, 904, px, { maal }) + px * .45; } return y; };
    let px = 38; while (px > 22 && skriv(px, true) > 1030) px--; skriv(px); lukKnap(t);
  }, .3);
  const gedTavle = () => aabn('ged', t => { let y = t.tekst(tr('Mæh!'), 60, 60, 904, 90, { fed: true, farve: TEGL }) + 30; y = t.tekst(tr('Du fandt Andrea, Assers ged.'), 60, y, 904, 50, { fed: true }) + 16; t.tekst(tr('Hun bliver ikke længe på samme sted.'), 60, y, 904, 42); lukKnap(t); }, .3);
  const menu = () => { side = 0; aabn('menu', t => {
    const S = A.status(), P = 8, l = A.steder(), sider = Math.ceil(l.length / P); side = (side + sider) % sider; t.tekst(tr('Menu'), 60, 34, 500, 56, { fed: true, farve: TEGL });
    [1313, 1400, 1500, 1672].forEach((y, i) => t.knap(String(y === 1500 ? 1520 : y), 60 + i * 231, 130, 211, 84, () => { A.aar(y); tavle.nyt(); }, { valgt: S.aar === y }));
    t.knap(tr(S.nat ? 'Skift til dag' : 'Skift til nat'), 60, 232, 288, 84, () => { A.nat(); tavle.nyt(); }); t.knap(tr(S.vinter ? 'Skift til sommer' : 'Skift til vinter'), 368, 232, 288, 84, () => { A.vinter(); tavle.nyt(); }); t.knap(tr('Musik') + ': ' + tr(S.musik ? 'Til' : 'Fra'), 676, 232, 288, 84, () => { A.musik(); tavle.nyt(); });
    t.tekst(tr('Vælg sted'), 60, 340, 600, 40, { fed: true }); l.slice(side * P, side * P + P).forEach((p, i) => t.knap(tr(p.navn), 60 + (i % 2) * 462, 406 + (i >> 1) * 98, 442, 84, () => { tavle.luk(); blink(() => A.gaa(p.p)); }, { px: 32 }));
    t.knap('‹', 60, 804, 200, 76, () => { side--; tavle.nyt(); }, { px: 50 }); t.knap('›', 764, 804, 200, 76, () => { side++; tavle.nyt(); }, { px: 50 }); t.skrift(34, true); t.x.textAlign = 'center'; t.x.fillStyle = INK; t.x.fillText(`${side + 1} / ${sider}`, 512, 854);
    const m = maaling(); t.tekst(m, 60, 900, 904, 30, { farve: '#4b5c60' }); t.knap(tr('Hjælp'), 60, 1050, 280, 90, velkomst); t.knap(tr('Forlad VR'), 360, 1050, 300, 90, () => session?.end()); t.knap(tr('Luk'), 680, 1050, 284, 90, () => tavle.luk(), { farve: TEGL });
  }); };
  // ---------- måling: de seneste ti sekunder ----------
  const tider = []; const maaling = () => { if (tider.length < 30) return ''; const s = tider.reduce((a, b) => a + b, 0), hz = session?.frameRate ?? 72, hak = tider.filter(t => t > 1.5 / hz).length; return tr('Måling: {a} af {b} billeder i sekundet, {c} % hak. {d} trekanter, {e} tegnekald.', { a: tal(Math.round(tider.length / s)), b: tal(Math.round(hz)), c: tal(Math.round(100 * hak / tider.length)), d: tal(gl.info.render.triangles), e: tal(gl.info.render.calls) }); };

  // ---------- hvert billede ----------
  function styrepind(H) {
    const g = H.kilde?.gamepad; if (!g) return; const x = g.axes[2] ?? g.axes[0] ?? 0, y = g.axes[3] ?? g.axes[1] ?? 0, k = !!(g.buttons[4]?.pressed || g.buttons[5]?.pressed);
    if (k && !H.knap) tavle.aaben && emne === 'menu' ? tavle.luk() : menu(); H.knap = k;
    if (sigter === H && H.pind) { if (Math.hypot(x, y) < .35) slip(true); return; } if (!sigter && y < -.7 && Math.abs(x) < .6) { sigter = H; H.pind = true; if (tavle.aaben) tavle.luk(); return; }
    if (Math.abs(x) > .7 && Math.abs(y) < .6) { if (!H.drejet) { H.drejet = true; drej(x > 0 ? -RYK : RYK); } } else if (Math.abs(x) < .35) H.drejet = false;
  }
  function billede(now) {
    if (!session || vent) { gl.render(scene, cam); return; } const raa = (now - sidst) / 1000, dt = Math.min(.1, Math.max(.001, raa)); if (sidst && raa < 1) { tider.push(raa); if (tider.length > 720) tider.shift(); } sidst = now; bil++;
    opdater(); const flyt = A.hen(); if (flyt) { saet(me.x, me.y, me.f, flyt.yaw); if (bil < 4 || start) { start = false; velkomst(); } }
    haender.forEach(styrepind); me.x = hoved.x; me.y = -hoved.z; if (!A.blocked(me.x, me.y, me.f)) { const f = A.support(me.x, me.y, me.f); me.f = Math.abs(f - me.f) < .01 ? f : me.f + (f - me.f) * Math.min(1, dt * 10); rig.position.y = me.f; } opdater(); me.z = hoved.y;
    if (sigter) sigt(sigter); if (bil % 3 === 0 || sigter) { let k = -1; for (const H of haender) { H.c.visible && H.kilde ? peg(H) : (H.uv = null); if (H.uv) k = Math.max(k, tavle.peg(H.uv)); } if (tavle.aaben) tavle.overK(k); }
    if (blinkT > 0) { blinkT -= dt * 7; if (blinkT < .5 && blinkF) { const f = blinkF; blinkF = null; f(); } } const op = blinkT > 0 ? 1 - Math.abs(blinkT - .5) * 2 : 0; slør.visible = op > .02; slør.material.opacity = Math.min(1, op * 1.6);
    if (tavle.aaben && hoved.distanceTo(tavle.m.position) > 3.2) tavle.luk();
    A.trin(now, dt, hovedYaw(), hoved, bil); gl.render(scene, cam);
  }
  let start = true;
  async function begynd() {
    if (session) return; const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); session = s; vent = true; start = true; sidst = 0; bil = 0; tider.length = 0; s.addEventListener('end', slut);
    try {
      await A.begynd(); gl.xr.enabled = true; gl.xr.setReferenceSpaceType('local-floor'); gl.xr.setFramebufferScaleFactor(SKALA); gl.xr.setFoveation(1); cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); rig.add(cam); cam.add(slør); rig.visible = true; await gl.xr.setSession(s); gl.xr.setFoveation(1); try { await s.updateTargetFrameRate?.(72); } catch { /* brillen vælger selv */ }
      gl.setAnimationLoop(billede); vent = false;
    } catch (e) { s.end().catch(() => {}); throw e; }
  }
  function slut() {
    session = null; vent = false; gl.setAnimationLoop(null); gl.xr.enabled = false; rig.remove(cam); cam.remove(slør); rig.visible = false; tavle.luk(); sigter = null; blinkF = null; blinkT = 0; bue.visible = ring.visible = false; setTimeout(A.slut);      // først når three selv har sluppet brillerne
  }
  return { begynd, slut: () => session?.end(), get aktiv() { return !!session; }, async findes() { try { return !!await navigator.xr?.isSessionSupported('immersive-vr'); } catch { return false; } }, rig, tavle, haender, menu, velkomst, maaling, hop: () => hop };
}
