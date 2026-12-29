// Mennesker og dyr med skelet. Menneskekroppene er lavet ud fra MakeHumans frie grundfigur (CC0), bevægelserne ud fra CMU's frie bevægelsesdata. Tøj, ansigter og dyr er bygget til denne side. Se bake/figurer/.
import * as THREE from 'three';
const { sin, cos, PI, min, max, abs, hypot, sqrt, acos, floor } = Math, clamp = (v, a, b) => max(a, min(b, v)), glat = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// ----- kvaternioner som små lister [x, y, z, w] -----
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qv = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const qi = q => [-q[0], -q[1], -q[2], q[3]], rx = a => [sin(a / 2), 0, 0, cos(a / 2)], ry = a => [0, sin(a / 2), 0, cos(a / 2)], rz = a => [0, 0, sin(a / 2), cos(a / 2)];
const nl = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, r = [0, 1, 2, 3].map(i => a[i] + (s * b[i] - a[i]) * k), l = hypot(...r) || 1; return r.map(v => v / l); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kry = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = v => mul(v, 1 / (hypot(...v) || 1));
const basis = (x, n) => { x = nrm(x); n = nrm(sub(n, mul(x, dot(n, x)))); return [x, n, kry(x, n)]; };
function qb(A, B) {                                                 // drejningen, der fører basis A over i basis B
  const m = (i, j) => A[0][j] * B[0][i] + A[1][j] * B[1][i] + A[2][j] * B[2][i], a = m(0, 0), b = m(1, 1), c = m(2, 2), t = a + b + c; let q;
  if (t > 0) { const s = sqrt(t + 1) * 2; q = [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4]; } else if (a > b && a > c) { const s = sqrt(1 + a - b - c) * 2; q = [s / 4, (m(0, 1) + m(1, 0)) / s, (m(0, 2) + m(2, 0)) / s, (m(2, 1) - m(1, 2)) / s]; } else if (b > c) { const s = sqrt(1 + b - a - c) * 2; q = [(m(0, 1) + m(1, 0)) / s, s / 4, (m(1, 2) + m(2, 1)) / s, (m(0, 2) - m(2, 0)) / s]; } else { const s = sqrt(1 + c - a - b) * 2; q = [(m(0, 2) + m(2, 0)) / s, (m(1, 2) + m(2, 1)) / s, s / 4, (m(1, 0) - m(0, 1)) / s]; } return q;
}
// et skelet uden Object3D for hver knogle: matricerne skrives direkte i teksturen
class Skelet {
  constructor(n) { this.bones = { length: n }; this.boneMatrices = new Float32Array(144 * 4); this.boneTexture = null; }
  update() {} computeBoneTexture() { const t = new THREE.DataTexture(this.boneMatrices, 12, 12, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.boneTexture = t; return this; }
  dispose() { this.boneTexture?.dispose(); this.boneTexture = null; }
  skriv(P, G, J) { const m = this.boneMatrices; for (let i = 0; i < P.length; i++) { const [x, y, z, w] = G[i], o = i * 16, p = P[i], j = J[i], a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), d = 2 * (x * y + z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z - x * w), g = 2 * (x * z - y * w), h = 2 * (y * z + x * w), k = 1 - 2 * (x * x + y * y); m[o] = a; m[o + 1] = d; m[o + 2] = g; m[o + 4] = b; m[o + 5] = e; m[o + 6] = h; m[o + 8] = c; m[o + 9] = f; m[o + 10] = k; m[o + 12] = p[0] - a * j[0] - b * j[1] - c * j[2]; m[o + 13] = p[1] - d * j[0] - e * j[1] - f * j[2]; m[o + 14] = p[2] - g * j[0] - h * j[1] - k * j[2]; m[o + 15] = 1; } if (this.boneTexture) this.boneTexture.needsUpdate = true; }
}
const [HO, LA, BR, HA, HV, SL, OL, UL, HL, SR, OR, UR, HR, TL, KL, FL, TR, KR, FR] = Array.from({ length: 19 }, (_, i) => i);
const LAEDER = '#3a2616', SKO = '#33241a', HAAR = ['#3b2718', '#5a3c22', '#2a1d14', '#7a5630', '#4a3222'], GRAA = ['#8a8278', '#a39b90', '#6e675e'];
const DYRFARVER = { hest: { hov: '#2c2622', oejne: '#0c0806' }, ko: { hov: '#2c2622', horn: '#c4b896', mule: '#8e6a5e', oejne: '#0c0806' }, ged: { krop: ['#e6dfcf', '#7d4e2e'], hov: '#3a2f28', horn: '#7c6e58', skaeg: '#ddd5c2', baand: '#a8241c', klokke: '#cf9c28', oejne: '#120b06' }, faar: { uld: '#c6bb9f', krop: '#43362b', oejne: '#0c0806' }, gris: { oejne: '#0c0806' }, hund: { snude: '#171210', oejne: '#0c0806' }, hoene: { ben: '#b8964a', naeb: '#bd9a4e', kam: '#a22a1c', oejne: '#0c0806' } };

export class Flok {
  constructor(mats) { this.mats = mats; this.liste = []; this.pladser = []; this.vent = []; this.geoer = {}; this.klar = false; this.skyg = new THREE.CircleGeometry(1, 20).rotateX(-PI / 2); this.skygM = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); this.kant = kantMat(); }
  async hent() {
    const m = await (await fetch('./figur/figur.json')).json(), t = atob(m.data), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); delete m.data; this.m = m; this.b = u.buffer; this.klar = true;
    for (const f of this.vent) f(); this.vent = []; return this;
  }
  naar(f) { this.klar ? f() : this.vent.push(f); }
  geo(key, dele, tint, lod, nk) {                                   // dele: [navn, data, farve, farve2]
    const k = key + '|' + dele.map(d => d[0]).join() + '|' + lod; let g = this.geoer[k];
    if (!g) {
      let n = 0, t = 0; const D = dele.map(d => { const r = d[1][min(lod, d[1].length - 1)]; n += r.n; t += r.t; return r; }), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), ix = n > 65535 ? new Uint32Array(t * 3) : new Uint16Array(t * 3); let o = 0, q = 0; const al = (v, a = 4) => v + (a - v % a) % a;
      for (const r of D) { let p = r.o; const V = new Uint16Array(this.b, p, r.n * 3); p = al(p + r.n * 6); const N = new Int8Array(this.b, p, r.n * 3); p = al(p + r.n * 3); const U = new Uint16Array(this.b, p, r.n * 2); p += r.n * 4; r.am = new Uint8Array(this.b, p, r.n * 2); p = al(p + r.n * 2); si.set(new Uint8Array(this.b, p, r.n * 4), o * 4); p += r.n * 4; sw.set(new Uint8Array(this.b, p, r.n * 4), o * 4); p += r.n * 4; const T = new Uint16Array(this.b, p, r.t * 3); for (let i = 0; i < r.n; i++) { for (let c = 0; c < 3; c++) { pos[(o + i) * 3 + c] = r.lo[c] + V[i * 3 + c] / 65535 * r.sc[c]; nor[(o + i) * 4 + c] = N[i * 3 + c]; } } uv.set(U, o * 2); for (let i = 0; i < T.length; i++) ix[q + i] = T[i] + o; q += T.length; o += r.n; }
      g = this.geoer[k] = { n, D, a: { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 4, true), uv: new THREE.BufferAttribute(uv, 2, true), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true) }, ix: new THREE.BufferAttribute(ix, 1) };
    }
    const G = new THREE.BufferGeometry(); for (const a in g.a) G.setAttribute(a, g.a[a]); G.setIndex(g.ix); const c = new Uint16Array(g.n * 3); let o = 0; dele.forEach((d, i) => { const r = g.D[i], A = new THREE.Color(d[2]).toArray(), B = new THREE.Color(d[3] ?? d[2]).toArray(); for (let j = 0; j < r.n; j++) { const l = (r.am[j * 2] / 255) ** 1.5, m = r.am[j * 2 + 1] / 255; for (let e = 0; e < 3; e++) c[(o + j) * 3 + e] = min(1, (A[e] + (B[e] - A[e]) * m) * l) * 65535; } o += r.n; }); G.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); return G;
  }
  ting(f, inde, skygge) {                                        // ting af træ og jern: samme stof som figuren, så lyset passer
    const g = f.geo(), n = g.attributes.position.count; g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? .0294 : .0208), 2)); const m = new THREE.Mesh(g, inde ? this.mats.figurInde : this.mats.figur); m.userData.mat = inde ? 'figurInde' : 'figur'; m.castShadow = skygge; m.receiveShadow = true; return m;
  }
  ny(key, dele, nk, o, R, H) {
    const g = new THREE.Group(), sk = new Skelet(nk), inde = !!o.inde, geo = [this.geo(key, dele, 0, 0, nk), this.geo(key, dele, 0, 1, nk)], m = new THREE.SkinnedMesh(geo[1], inde ? this.mats.figurInde : this.mats.figur); m.bindMode = 'detached'; m.bind(sk, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H / 2, 0), R); m.castShadow = !o.gaar; m.receiveShadow = true; m.userData.mat = inde ? 'figurInde' : 'figur'; g.add(m);
    const s = new THREE.Mesh(this.skyg, this.skygM); s.position.y = .02; s.scale.set(...(o.sk ?? [.3, 1, .26])); g.add(s); s.visible = !o.svaev; const F = { g, m, sk, s, geo, lod: 1, o, f: Math.random() * 1000, taeller: Math.random() * 8 | 0 };
    if (o.kant) { const k = F.k = new THREE.SkinnedMesh(geo[1], this.kant); k.bindMode = 'detached'; k.bind(sk, new THREE.Matrix4()); k.boundingSphere = m.boundingSphere; k.renderOrder = 1; g.add(k); }
    F.saet = (x, y, z, a, sc = 1) => { g.position.set(x, z, -y); g.rotation.y = a - PI / 2; g.scale.setScalar(sc); F.a = a; return F; }; this.liste.push(F); return F;
  }
  // ----- mennesker -----
  menneske(o, ekstra) {
    const M = this.m.folk[o.krop], d = (n, a, b) => M.dele[n] && [n, M.dele[n], a, b], hud = `rgb(${M.hud})`, h = o.haender ?? (ekstra || o.l || o.r ? 'greb' : 'aaben'), haar = o.haar ?? (o.krop === 'gammel' ? GRAA : HAAR)[abs(o.nr | 0) % (o.krop === 'gammel' ? 3 : 5)], L = o.lang && M.dele.lang, hue = o.hue, dele = [d('hoved', '#fff'), d('oejne', '#fff'), d('mund', '#1c0c0a'), d('haandL_' + h, hud), d('haandR_' + h, hud), L ? d('lang', o.kjole) : d('kort', o.kjole), d(L ? 'baelteL' : 'baelte', LAEDER), !L && d('ben', o.hoser), d('sko', SKO), o.forkl && d(L ? 'forklL' : 'forkl', o.forkl),
      hue === 'haette' && d('haette', o.huefarve), hue === 'slør' && d('sloer', o.huefarve ?? '#d3cab4'), hue === 'hjelm' && d('brynje', '#5d6063'), hue === 'hjelm' && d('hjelm', '#84888b'), (hue === 'kyse' || hue === 'hat') && d('kyse', '#cbc1aa'), hue === 'hat' && d('hat', o.huefarve), hue === 'hår' && d('haar', haar), o.skaeg && d('skaeg', haar)].filter(Boolean);
    const F = this.ny(o.krop, dele, 19, o, 1.35, M.h), J = M.j; F.M = M; F.J = J; F.ben = J[TL][1] - J[FL][1]; F.ank = (J[FL][1] + J[FR][1]) / 2; F.klip = this.m.klip[o.klip ?? 'lyt']; F.blik = 0; F.nik = 0; F.menneske = true;
    if (ekstra) { F.ting = new THREE.Group(); F.ting.add(ekstra); F.g.add(F.ting); } const t = o.gaar ? 0 : (o.fase ?? Math.random() * 20); F.f = t; this.poser(F, 0, 1, null); return F;
  }
  proev(k, t) {                                                     // klip til tiden t: [drejninger, rod]
    const n = k.n, u = ((t / k.T) % 1 + 1) % 1 * n, i = floor(u) % n, j = (i + 1) % n, f = u - floor(u); k.q ??= new Int16Array(this.b, this.m.ko + k.o, n * 19 * 4); k.h ??= new Int16Array(this.b, this.m.ko + k.o + n * 19 * 8, n * 3); const L = []; for (let b = 0; b < 19; b++) { const a = (i * 19 + b) * 4, c = (j * 19 + b) * 4; L.push(nl([k.q[a], k.q[a + 1], k.q[a + 2], k.q[a + 3]].map(v => v / 32767), [k.q[c], k.q[c + 1], k.q[c + 2], k.q[c + 3]].map(v => v / 32767), f)); } return [L, [0, 1, 2].map(c => (k.h[i * 3 + c] * (1 - f) + k.h[j * 3 + c] * f) / 8000)];
  }
  led(F, G, P, a, b, c, maal, pol, forl = 0) {                       // to led, der når et punkt: a til b til c
    const J = F.J, S = P[a], u = sub(J[b], J[a]), v0 = sub(J[c], J[b]), l1 = hypot(...u), l2 = hypot(...v0), e2 = l2 + forl; let D = sub(maal, S), d = clamp(hypot(...D), abs(l1 - e2) + .02, l1 + e2 - .004); D = nrm(D); let p = nrm(sub(pol, mul(D, dot(pol, D)))); const ca = clamp((l1 * l1 + d * d - e2 * e2) / (2 * l1 * d), -1, 1), sa = sqrt(1 - ca * ca), E = add(S, add(mul(D, l1 * ca), mul(p, l1 * sa))), T = add(S, mul(D, d)), n = kry(sub(E, S), sub(T, E)), n0 = kry(u, v0); G[a] = qb(basis(u, n0), basis(sub(E, S), n)); G[b] = qb(basis(v0, n0), basis(sub(T, E), n)); P[b] = add(S, qv(G[a], u)); P[c] = add(P[b], qv(G[b], v0));
  }
  poser(F, t, dt, me) {
    const { o, J } = F, par = this.m.par, T = F.gaar ? F.faseGang : F.f + t * (o.tempo ?? 1); let [L, r] = this.proev(F.klip, T); const P = [], G = [];
    if (o.lean) { L[LA] = qm(rx(-o.lean * .62), L[LA]); L[BR] = qm(rx(-o.lean * .45), L[BR]); L[HA] = qm(rx(o.lean * .3), L[HA]); }
    if (o.sid) { L[HO] = nl([0, 0, 0, 1], L[HO], .25); }
    // hovedet følger den, der kommer tæt på
    let w = 0, nik = 0; if (me && !o.optaget && !F.gaar) { const s = F.g.scale.x, q = F.sted?.o.position ?? F.g.position, dx = me.x - q.x, dy = me.y + q.z, d = hypot(dx, dy); if (F.sted) { const m = d < 9 ? Math.atan2(dy, dx) : F.vend; let e = m - F.a; e = Math.atan2(sin(e), cos(e)); if (abs(e) > .5 || F.drej) { F.drej = abs(e) > .06; F.saet(0, 0, 0, F.a + clamp(e, -1.6 * dt, 1.6 * dt)); } } if (d < 5.5 && d > .3) { w = Math.atan2(-dx, dy) - F.g.rotation.y; w = Math.atan2(sin(w), cos(w)); if (abs(w) > 1.9) w = 0; w = clamp(w, -1.15, 1.15); nik = clamp(Math.atan2(me.z - q.y - F.M.h * .93 * s, d), -.45, .4); } } const kk = min(1, dt * 3); F.blik += (w - F.blik) * kk; F.nik += (nik - F.nik) * kk; if (abs(F.blik) > .002 || abs(F.nik) > .002) { const k = min(1, abs(w) > .001 ? 1 : abs(F.blik) * 4); L[HA] = qm(ry(F.blik * .4), nl(L[HA], [0, 0, 0, 1], k * .5)); L[HV] = qm(ry(F.blik * .5), qm(rx(F.nik), nl(L[HV], [0, 0, 0, 1], k * .6))); L[BR] = qm(ry(F.blik * .12), L[BR]); }
    P[0] = o.sid ? [0, o.saede ?? .55, (o.bag ?? 0)] : [r[0] * F.ben, r[1] * F.ben + F.ank, r[2] * F.ben]; G[0] = L[0]; for (let i = 1; i < 19; i++) { const q = par[i]; G[i] = qm(G[q], L[i]); P[i] = add(P[q], qv(G[q], sub(J[i], J[q]))); }
    if (o.sid) for (const [a, b, c, s] of [[TL, KL, FL, -1], [TR, KR, FR, 1]]) { const f = o.sid === 'hest' ? [s * .3, (o.saede ?? .55) - .78, -.12] : [s * .13, F.ank, -.46]; this.led(F, G, P, a, b, c, f, o.sid === 'hest' ? [s * .5, .1, -1] : [s * .12, 1, -.4]); G[c] = o.sid === 'hest' ? rx(.12) : [0, 0, 0, 1]; }
    // ting og hænder følger brystkassen
    let R0 = null, p0; if (F.ting && !o.redskab || o.l || o.r) { F.q0 ??= G[BR]; F.p0 ??= P[BR]; R0 = nl([0, 0, 0, 1], qm(G[BR], qi(F.q0)), o.fast ? 0 : .55); p0 = o.fast ? [0, 0, 0] : mul(sub(P[BR], F.p0), .8); if (o.sving) { const v = o.sving(t + F.f); R0 = qm(R0, rx(v)); } if (F.ting) { const c = o.sving ? [0, 1.3, 0] : F.p0; F.ting.quaternion.set(...R0); const q = add(add(c, p0), qv(R0, mul(c, -1))); F.ting.position.set(...q); F.c = c; } }
    for (const [k, a, b, c, s] of [['l', OL, UL, HL, -1], ['r', OR, UR, HR, 1]]) { const h = o[k]; if (!h) continue; const cc = F.c ?? F.p0, q = [h[0], h[2], -h[1]], m = add(add(cc, p0), qv(R0, sub(q, cc))); this.led(F, G, P, a, b, c, m, [s * .55, -1, .35], .07); G[c] = G[b]; }
    // redskab i hånden: aksen findes ud fra hænderne
    if (o.redskab && F.ting) { const h = add(P[HR], qv(G[HR], mul(nrm(sub(J[HR], J[UR])), .075))), v = add(P[HL], qv(G[HL], mul(nrm(sub(J[HL], J[UL])), .075))); let D; if (o.redskab === 'to') D = nrm(sub(h, v)); else { const f = nrm(sub(J[HR], J[UR])), u = o.akse ?? [0, .75, -.65]; D = qv(G[HR], nrm(sub(u, mul(f, dot(u, f))))); } const q = qb(basis([0, 1, 0], [1, 0, 0]), basis(D, qv(G[HR], [1, 0, 0]))); F.ting.quaternion.set(...q); F.ting.position.set(...(o.redskab === 'to' ? v : h)); }
    F.sk.skriv(P, G, J); F.P = P;
  }
  // ----- dyr -----
  dyr(o, ekstra) {
    const M = this.m.dyr[o.art], C = { ...DYRFARVER[o.art], ...o.farver }, dele = Object.entries(M.dele).filter(([n]) => C[n] !== null).map(([n, d]) => { const c = C[n] ?? '#888'; return Array.isArray(c) ? [n, d, c[0], c[1]] : [n, d, c]; }), S = { hest: [1.5, 1.7, [.34, 1, .95]], ko: [1.4, 1.4, [.36, 1, .85]], ged: [.85, .9, [.2, 1, .46]], faar: [.75, .75, [.24, 1, .4]], gris: [.8, .6, [.22, 1, .5]], hund: [.7, .6, [.13, 1, .36]], hoene: [.32, .36, [.09, 1, .14]] }[o.art];
    const F = this.ny(o.art, dele, 25, { ...o, sk: S[2] }, S[0], S[1]), J = M.j; F.J = J; F.M = M; F.T = Object.fromEntries(this.m.kn.map((k, i) => [k, i])); F.gang = 0; F.fart = 0; F.ned = o.ned ? 1 : 0; F.hop = 0; F.kig = 0; F.nk = this.halsNed(F, o.art === 'hoene' ? .012 : o.ned ?? (o.art === 'hoene' ? .01 : .04)); if (ekstra) { F.ting = new THREE.Group(); F.ting.add(ekstra); F.g.add(F.ting); } this.poserDyr(F, 0, 1); return F;
  }
  halsNed(F, y0) {                                                  // hvor meget halsen skal bøjes, før mulen når jorden
    const { J, T } = F, mule = F.o.art === 'hoene' ? [0, .36, -.173] : { hest: [0, 1.36, -1.29], ko: [0, .86, -1.22], ged: [0, .72, -.62], faar: [0, .58, -.58], gris: [0, .33, -.67], hund: [0, .58, -.47] }[F.o.art]; let a = 0, b = 2.6; for (let i = 0; i < 24; i++) { const m = (a + b) / 2, q1 = rx(-m * .62), q2 = qm(q1, rx(-m * .3)), q3 = qm(q2, rx(m * .12)), p1 = J[T.hals1], p2 = add(p1, qv(q1, sub(J[T.hals2], p1))), p3 = add(p2, qv(q2, sub(J[T.hoved], J[T.hals2]))); add(p3, qv(q3, sub(mule, J[T.hoved])))[1] > y0 ? a = m : b = m; } return a;
  }
  poserDyr(F, t, dt) {
    const { J, T, o } = F, par = this.m.pard, n = 25, L = Array.from({ length: n }, () => [0, 0, 0, 1]), u = t + F.f, k = glat(F.fart / .25), hest = o.art === 'hest', fugl = o.art === 'hoene', trav = o.trav, st = trav ? .46 : .62, A = trav ? .46 : fugl ? .5 : .34;
    const s1 = sin(u * .7), pust = sin(u * 1.5) * .006;
    if (!fugl) for (const [p, f, fas] of [['bv', 0, 0], ['fv', 1, trav ? .5 : .25], ['bh', 0, .5], ['fh', 1, trav ? 0 : .75]]) {
      const c = ((F.gang + fas) % 1 + 1) % 1, stand = c < st, q = stand ? 1 - 2 * c / st : -cos((c - st) / (1 - st) * PI), lo = stand ? 0 : sin((c - st) / (1 - st) * PI), e = trav ? 1.25 : 1, V = f ? [A * q * .5 + lo * .22 * e, A * q * .5 + lo * .30 * e, -lo * 1.05 * e, 0] : [A * q * .72 + lo * .34 * e, A * q * .12 - lo * .62 * e, A * q * .16 + lo * .5 * e, 0]; V[3] = stand ? -(V[0] + V[1] + V[2]) + max(0, -q) * -.25 : -lo * .8; for (let i = 0; i < 4; i++) L[T[p + (i + 1)]] = rx(V[i] * k); if (k < 1 && !k) { /* hviler et bagben engang imellem */ const hv = glat((sin(u * .11 + (p === 'bv' ? 0 : 3)) - .6) * 5) * (f ? 0 : 1) * (hest || o.art === 'ko' ? 1 : 0); if (hv) { L[T[p + 1]] = rx(.12 * hv); L[T[p + 2]] = rx(-.34 * hv); L[T[p + 3]] = rx(.34 * hv); L[T[p + 4]] = rx(-.5 * hv); } }
    } else { for (const [p, fas] of [['fv', 0], ['fh', .5]]) { const c = ((F.gang + fas) % 1 + 1) % 1, q = c < .6 ? 1 - 2 * c / .6 : -cos((c - .6) / .4 * PI), lo = c < .6 ? 0 : sin((c - .6) / .4 * PI); L[T[p + 1]] = rx((A * q + lo * .5) * k); L[T[p + 2]] = rx((-lo * 1.1 - .0) * k); L[T[p + 3]] = rx((c < .6 ? -A * q : -lo * .5) * k); } }
    // hals og hoved
    const ned = glat(F.ned), tyg = ned > .9 ? sin(u * (fugl ? 0 : 6.5)) * .025 + sin(u * .9) * .05 : 0, nik = k * sin(F.gang * PI * 4 + .6) * (trav ? .035 : .06), se = F.kig + (1 - ned) * (1 - k) * (sin(u * .23) * .35 + max(0, sin(u * .61)) * .15) * (o.rolig ? .4 : 1) + ned * sin(u * .35) * .22, m = F.nk * ned;
    L[T.hals1] = qm(ry(se * .3), rx(-m * .62 + nik + pust + s1 * .02)); L[T.hals2] = qm(ry(se * .3), rx(-m * .3 - nik * .5)); L[T.hoved] = qm(ry(se * .45), rx(m * .12 + tyg - nik * .6 + (F.bag ?? 0))); if (F.stram) { L[T.hals1] = qm(L[T.hals1], rx(.12)); L[T.hoved] = qm(L[T.hoved], rx(-.5)); }
    const oer = (f, p) => { const c = (u * f + p) % 1; return c < .06 ? sin(c / .06 * PI * 3) * .5 : 0; }; L[T.oerv] = qm(rz(oer(.13, 0)), ry(sin(u * .4) * .2)); L[T.oerh] = qm(rz(-oer(.17, .4)), ry(-sin(u * .37 + 1) * .2));
    const sv = o.art === 'hund' ? sin(u * 9) * .5 * (.35 + .65 * glat(sin(u * .3) * 3)) : (sin(u * 1.1) * .12 + glat((sin(u * .43) - .3) * 3) * sin(u * 3.2) * .5), op = trav ? -.45 : -k * .12; L[T.hale1] = qm(ry(sv), rx(op)); L[T.hale2] = qm(ry(sv * .9), rx(op * .4)); L[T.bag] = rz(k * sin(F.gang * PI * 2) * .025);
    const P = [], G = []; P[0] = [...J[0]]; G[0] = rz(k * sin(F.gang * PI * 2) * .02); if (F.haeld) G[0] = qm(rx(F.haeld), G[0]); for (let i = 1; i < n; i++) { const q = par[i]; G[i] = qm(G[q], L[i]); P[i] = add(P[q], qv(G[q], sub(J[i], J[q]))); }
    // sænk kroppen, så den laveste hov står på jorden
    let lav = 1e9; for (const p of fugl ? ['fv3', 'fh3'] : ['fv4', 'fh4', 'bv4', 'bh4']) lav = min(lav, P[T[p]][1] - J[T[p]][1]); if (k) for (let i = 0; i < n; i++) P[i][1] -= lav * k; F.op = -lav * k; const sv2 = trav ? abs(sin(F.gang * PI * 2)) * .07 * k : 0; if (sv2) for (const p of P) p[1] += sv2; F.op += sv2; if (F.ting) F.ting.position.y = F.op; F.sk.skriv(P, G, J);
  }
  trin(F, v, dt) { F.fart = v; const A = F.o.trav ? .46 : F.o.art === 'hoene' ? .5 : .34, st = F.o.trav ? .46 : .62, ben = F.J[F.T[F.o.art === 'hoene' ? 'fv1' : 'bv1']][1]; F.gang += v * dt * st / (2 * ben * sin(A)) / (F.g.scale.x || 1); }
  // ----- hvert billede -----
  tick(t, dt, me) {
    if (!this.klar) return;
    for (const F of this.liste) {
      if (!F.g.visible || F.udenfor) continue; let p = F.g.parent, vis = true; while (p) { if (!p.visible) { vis = false; break; } p = p.parent; } if (!vis) continue;
      const d = this.afstand(F, me), [d1, d2, d3] = this.let ? [14, 28, 50] : [28, 55, 110], spring = d > d3 ? 1e9 : d > d2 ? 5 : d > d1 ? 2 : 1;
      F.adt = (F.adt ?? 0) + dt; F.taeller++; F.op_?.(t, dt); if (F.taeller % spring || F.fjern) continue; F.menneske ? this.poser(F, t, F.adt, me) : this.poserDyr(F, t, F.adt); F.adt = 0;
    }
  }
  afstand(F, me) { const q = F.baerer?.g.position ?? F.sted?.o.position ?? F.g.position; return me ? hypot(me.x - q.x, me.y + q.z, (me.z ?? 0) - q.y) : 0; }
  // hvor fint hver figur tegnes. Kører før hvert billede, også når folk står stille. Den lette udgave viser færre på afstand
  syn(me, hoejst = 0) {                                       // hoejst: i VR vises kun så mange af de nærmeste folk
    if (!this.klar) return; const lt = this.let, naer = lt ? 5 : 15;
    let graense = 1e9; if (hoejst) { const l = []; for (const F of this.liste) if (!F.udenfor && !F.sted) { let p = F.g, v = true; while (p) { if (!p.visible) { v = false; break; } p = p.parent; } if (v) l.push(this.afstand(F, me)); } l.sort((a, b) => a - b); graense = Math.min(45, l[hoejst] ?? 45); }
    for (const F of this.liste) {
      const d = this.afstand(F, me), dyr = F.o.art && F.o.art !== 'hoene', l = d < naer * (F.lod ? 1 : 1.15) * (dyr ? 1.2 : 1) ? 0 : 1; if (l !== F.lod) { F.lod = l; F.m.geometry = F.geo[l]; if (F.k) F.k.geometry = F.geo[l]; }
      F.fjern = !!lt && F.o.art !== 'ged' && !F.sted && d > Math.min(graense, dyr || F.baerer ? 130 : 65); F.m.visible = !F.fjern; if (F.ting) F.ting.visible = !F.fjern; if (F.k) F.k.visible = !lt || d < 25; F.s.visible = d < (lt ? 15 : 30) && !F.o.svaev;
    }
  }
}
// gul kant: samme figur en gang til, pustet lidt op, og kun bagsiden tegnes
function kantMat() {
  const m = new THREE.MeshBasicMaterial({ color: '#ffd23f', side: THREE.BackSide, toneMapped: false }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>').replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vec3 nK = normalize(normalMatrix * nKant); mvPosition.xyz += nK * clamp(-mvPosition.z * .0042, .007, .09); gl_Position = projectionMatrix * mvPosition; vec4 dyb = projectionMatrix * vec4(mvPosition.xyz * (1. + .32 / max(1., -mvPosition.z)), 1.); gl_Position.z = dyb.z / dyb.w * gl_Position.w;`).replace('#include <skinning_vertex>', `#include <skinning_vertex>\nvec3 nKant = normal;\n#ifdef USE_SKINNING\nmat4 sK = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW; nKant = (sK * vec4(normal, 0.)).xyz;\n#endif\n`); }; return m;
}
