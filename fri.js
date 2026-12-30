// Gå frit med kameraet på Kalø. iPhones browser har ingen rumsporing, så stedet regnes ud af telefonens skridt og GPS.
// Borgen er rettet ind efter ruinen, når man begynder. GPS'en bruges kun til, hvor langt man har flyttet sig siden da, og derfor går dens faste fejl for det meste ud.
import { PLAN_RIGHT_BEARING, MPE } from './model.js';
const B = PLAN_RIGHT_BEARING * Math.PI / 180, SB = Math.sin(B), CB = Math.cos(B), KALOE = [56.27, 10.47], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mPrLat = 111340, mPrLon = la => 111412 * Math.cos(la * Math.PI / 180);
export const tilPlan = (la, lo, ref) => { const e = (lo - ref[1]) * mPrLon(ref[0]), n = (la - ref[0]) * mPrLat; return [(e * SB + n * CB) / MPE, (-e * CB + n * SB) / MPE]; };
export const nulpunkt = (la, lo, x, y) => { const e = (x * SB - y * CB) * MPE, n = (x * CB + y * SB) * MPE; return [la - n / mPrLat, lo - e / mPrLon(la)]; };       // hvor planens midte ligger, når man står i (x, y)

// skridt: toppe i rystelsen. Der skal to til i takt, før de tæller, så et enkelt ryk med hånden ikke flytter borgen
export function lavSkridt() {
  let snit = 9.81, glat = 0, op = false, sidst = -9, vent = false;
  return (a, t, dt) => {                                       // a: accelerationens størrelse med tyngdekraft. Svarer med antal nye skridt
    dt = clamp(dt, .001, .1); snit += (a - snit) * Math.min(1, dt / 1.2); glat += (a - snit - glat) * Math.min(1, dt / .06);
    if (glat < .15) op = false; if (op || glat < .75 || t - sidst < .3) return 0; op = true; const takt = t - sidst < 1.1; sidst = t; if (takt) { const n = vent ? 2 : 1; vent = false; return n; } vent = true; return 0;
  };
}

export function lavFri() {
  let x = 0, y = 0, vx = 0, vy = 0, rx = 0, ry = 0, P = 1, ref = null, fix = null, igang = false, L = .68 / MPE, uenig = 0, sidstSkridt = -99, tur = null; const sidste = [];
  const F = {
    get igang() { return igang; }, get ref() { return ref; }, get fix() { return fix; }, get skridt() { return L; }, get usikker() { return Math.sqrt(P); }, get est() { return [x, y]; },
    // begynd i et kendt punkt: borgen er lige rettet ind
    start(X, Y, t) { x = vx = X; y = vy = Y; rx = ry = 0; P = .5; igang = true; uenig = 0; tur = null; sidstSkridt = -99; ref = null; F.anker(t); }, stop() { igang = false; },
    anker(t) { const l = sidste.filter(f => t - f.t < 8 && f.acc < 25); if (!l.length) return; let W = 0, la = 0, lo = 0; for (const f of l) { const w = 1 / Math.max(4, f.acc * f.acc); W += w; la += f.la * w; lo += f.lo * w; } ref = nulpunkt(la / W, lo / W, x, y); },
    gaa(n, rx_, ry_, t) {                                      // n skridt i den retning, telefonen peger
      if (!igang) return; for (let i = 0; i < n; i++) { x += rx_ * L; y += ry_ * L; rx -= rx * .1; ry -= ry * .1; P = Math.min(60, P + .13); } sidstSkridt = t;
      if (tur) { tur.x += rx_ * L * n; tur.y += ry_ * L * n; tur.l += L * n; }
    },
    gps(la, lo, acc, t) {
      fix = { la, lo, acc, t }; sidste.push(fix); while (sidste.length > 12) sidste.shift(); if (!igang || acc > 25) return; if (!ref) { F.anker(t); return; }
      const [gx, gy] = tilPlan(la, lo, ref), dx = gx - x, dy = gy - y, d = Math.hypot(dx, dy), s = Math.max(2, acc * .7), R = s * s * 4, stille = t - sidstSkridt > 2.5;
      uenig = d > Math.max(5, s * 1.6) ? uenig + 1 : 0; if (uenig > 4) P = Math.min(80, P + 9);          // GPS'en er vedvarende uenig: skridt er gået tabt
      P += stille ? .01 : .02; const K = P / (P + R), ax = dx * K, ay = dy * K; x += ax; y += ay; P *= 1 - K;
      if (stille && uenig < 5) { rx -= ax; ry -= ay; }         // står man stille, skal borgen også stå stille. Rettelsen gemmes, til man går igen
      if (!tur) tur = { gx, gy, x: 0, y: 0, l: 0 }; else if (tur.l > 28) { const g = Math.hypot(gx - tur.gx, gy - tur.gy), p = Math.hypot(tur.x, tur.y); if (p > tur.l * .85 && g > 10) L = clamp(L + (L * g / p - L) * .35, .42, .9); tur = { gx, gy, x: 0, y: 0, l: 0 }; }
    },
    // det viste sted glider blødt efter det beregnede
    tick(dt) { const g = Math.hypot(rx, ry); if (g > 3) { const n = Math.exp(-dt / 2.5); rx *= n; ry *= n; }  /* gemt rettelse bliver for stor: man er gået uden målte skridt */ const X = x + rx, Y = y + ry, k = 1 - Math.exp(-dt / .45), dx = (X - vx) * k, dy = (Y - vy) * k; if (Math.hypot(X - vx, Y - vy) < .004) return 0; vx += dx; vy += dy; return Math.hypot(dx, dy); },
    get x() { return vx; }, get y() { return vy; },
    // hvor er jeg, uden at borgen er rettet ind? Bruger nulpunktet fra sidst
    her(r, t) { const l = sidste.filter(f => t - f.t < 10 && f.acc < 15); if (!r || !l.length) return null; const p = l.map(f => tilPlan(f.la, f.lo, r)); return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; },
    vedKaloe: () => !!fix && Math.hypot((fix.la - KALOE[0]) * mPrLat, (fix.lo - KALOE[1]) * mPrLon(56.27)) < 4000,
  };
  return F;
}
