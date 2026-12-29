// Andrea, Assers ged. Hun er sluppet løs og følger en beregnet rute over hele øen og ind og ud af borgen (ged1400.json og ged1500.json fra bake/ture.py).
import * as THREE from 'three';

export function buildGed(mats, flok) {
  const g = new THREE.Group(); let F = null; flok.naar(() => { F = flok.dyr({ art: 'ged', gaar: true }); F.udenfor = true; F.g.rotation.y = 0; g.add(F.g); }); g.scale.setScalar(1.05); g.visible = false;
  const ruter = {}, S = { g, x: 0, y: 0, z: 0, klar: false, aar: 0, s: 0, hvil: 0, til: 14, gang: 0, ned: 0, fart: 0, hop: 0, flugt: 0, fast: null }; let sidst = 0, yaw = 0, pitch = 0;
  const pkt = s => { const p = ruter[S.aar], n = p.length, f = (s % n + n) % n, i = Math.floor(f), a = p[i], b = p[(i + 1) % n]; return a.map((v, k) => v + (b[k] - v) * (f - i)); };
  S.hent = async aar => { if (!ruter[aar]) ruter[aar] = await fetch(`./ged${aar}.json`).then(r => r.json()); if (S.aar === aar) return; const før = S.klar ? [S.x, S.y] : null; S.aar = aar; const p = ruter[aar]; if (før) S.s = p.reduce((b, q, i) => Math.hypot(q[0] - før[0], q[1] - før[1]) < Math.hypot(p[b][0] - før[0], p[b][1] - før[1]) ? i : b, 0); else S.s = Math.random() * p.length; S.klar = true; S.sæt(); };
  S.sæt = () => { const p = pkt(S.s), a = pkt(S.s - .7), b = pkt(S.s + .9), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; [S.x, S.y, S.z] = p; let w = Math.atan2(-(b[0] - a[0]), b[1] - a[1]) - yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); S.w = w; yaw += w * (S.glat ?? 1); pitch += (Math.atan2(b[2] - a[2], d) - pitch) * (S.glat ?? 1); g.position.set(p[0], p[2], -p[1]); g.rotation.set(0, yaw, 0, 'YXZ'); g.rotation.x = pitch; };
  const tegn = (t, dt, me) => { if (!F) return; const d = Math.hypot(me.x - S.x, me.y - S.y, me.z - S.z), l = d < 18 ? 0 : 1; if (l !== F.lod) { F.lod = l; F.m.geometry = F.geo[l]; } F.g.position.y = S.hop > 0 ? Math.abs(Math.sin(S.hop * 6.5)) * .28 : 0; if (d < 120) flok.poserDyr(F, t, dt); };
  S.tick = (t, me) => {
    const dt = Math.min(.1, Math.max(0, t - sidst)); sidst = t; if (!S.klar || !F) return; if (S.fast) { const [x, y, z, w] = S.fast; [S.x, S.y, S.z] = [x, y, z]; g.position.set(x, z, -y); g.rotation.set(0, w, 0, 'YXZ'); S.hop = Math.max(0, S.hop - dt); F.ned = S.hop ? 0 : .42; F.fart = 0; F.kig = Math.sin(t * .8) * .3; tegn(t, dt, me); return; } const nær = Math.hypot(me.x - S.x, me.y - S.y) < 5 && Math.abs(me.z - S.z) < 4; S.flugt = Math.max(0, S.flugt - dt);
    if (S.hvil > 0) { S.hvil -= dt; if (S.hvil <= 0) S.til = 5 + Math.random() * 15; } else if ((S.til -= S.fart * dt) <= 0 && !S.flugt) { const smal = S.z > .5 || Math.hypot(S.x + 23, S.y + 45) < 17; smal ? S.til = 6 : S.hvil = 5 + Math.random() * 8; }
    const mål = S.hvil > 0 ? 0 : S.flugt ? 2.3 : .8; S.fart += (mål - S.fart) * Math.min(1, dt * 3); S.s += S.fart * dt; S.glat = Math.min(1, dt * 5); S.sæt(); flok.trin(F, S.fart, dt);
    S.ned += ((S.hvil > 0 && !nær && !S.hop ? 1 : 0) - S.ned) * Math.min(1, dt * 1.6); F.ned = S.ned; F.kig = S.hvil > 0 && S.ned < .3 ? Math.sin(t * .9) * .5 : 0; S.hop = Math.max(0, S.hop - dt); tegn(t, dt, me);
  };
  return S;
}

// Fyrværkeri på et lærred bag tekstboksen. Ingen store lysglimt, og bevægelsen kan slås fra i telefonens indstillinger
export function fyrvaerkeri(c, rolig) {
  const x = c.getContext('2d'), F = ['#ffd23f', '#ff6b4a', '#5fd0c5', '#f7f4ea', '#ff9ec4', '#9be15d'], R = Math.random; let W, H, d, id = 0, sidst = 0, ny = 0, rak = [], gni = [], kon = [], kør = true;
  const str = () => { d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = W * d; c.height = H * d; }; str(); addEventListener('resize', str);
  const knald = (X, Y, r = 1) => { const f = F[R() * F.length | 0], f2 = F[R() * F.length | 0], n = 46 + R() * 26 | 0, ringe = R() < .4; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .1, v = (ringe ? 175 + R() * 20 : 55 + R() * 170) * r; gni.push({ x: X, y: Y, u: Math.cos(a) * v, v: Math.sin(a) * v, t: 0, l: 1.1 + R() * .8, f: R() < .3 ? f2 : f, s: 1.6 + R() * 1.6 }); } };
  for (let i = 0; i < (rolig ? 0 : 110); i++) kon.push({ x: R() * W, y: -R() * H * 1.1, v: 70 + R() * 90, a: R() * 6, r: 2 + R() * 5, w: 5 + R() * 6, h: 8 + R() * 8, f: F[R() * F.length | 0] });
  const tegn = dt => { x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); x.fillStyle = '#0b1a24cc'; x.fillRect(0, 0, W, H); x.lineCap = 'round';
    for (const p of gni) { const k = 1 - p.t / p.l; x.globalAlpha = Math.max(0, Math.min(1, k * 1.6)); x.strokeStyle = p.f; x.lineWidth = p.s; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.u * .055, p.y - p.v * .055); x.stroke(); } x.globalAlpha = 1;
    for (const p of rak) { x.strokeStyle = '#ffe9a8'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.u * .07, p.y - p.v * .07); x.stroke(); }
    for (const p of kon) { x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, Math.cos(p.a * p.r * .5)); x.fillStyle = p.f; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); } };
  if (rolig) { for (const [a, b] of [[.18, .16], [.8, .13], [.5, .08], [.1, .85], [.9, .85]]) knald(W * a, H * b); for (const p of gni) { p.x += p.u * .55; p.y += p.v * .55; p.t = .3; } tegn(0); }
  else { const lod = t => { if (!kør) return; const dt = Math.min(.05, (t - (sidst || t)) / 1000); sidst = t; if ((ny -= dt) <= 0) { ny = .38 + R() * .45; const s = R() < .5 ? .04 + R() * .3 : .66 + R() * .3; rak.push({ x: W * s, y: H + 5, u: (R() - .5) * 60, v: -(H * (.95 + R() * .3)), m: H * (.08 + R() * .3) }); }
    rak = rak.filter(p => { p.x += p.u * dt; p.y += p.v * dt; p.v += H * .45 * dt; if (p.y < p.m || p.v > -60) { knald(p.x, p.y, Math.min(1.15, W / 700 + .45)); return false; } return true; }); gni = gni.filter(p => { p.t += dt; const b = Math.exp(-1.5 * dt); p.u *= b; p.v = p.v * b + 70 * dt; p.x += p.u * dt; p.y += p.v * dt; return p.t < p.l; }); for (const p of kon) { p.y += p.v * dt; p.x += Math.sin(p.a + p.y * .012) * 26 * dt; p.a += p.r * dt; if (p.y > H + 20) { p.y = -20; p.x = R() * W; } }
    tegn(dt); id = requestAnimationFrame(lod); }; id = requestAnimationFrame(lod); }
  return () => { kør = false; cancelAnimationFrame(id); removeEventListener('resize', str); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); };
}
