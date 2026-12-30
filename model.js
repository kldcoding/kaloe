// Kalø Slot, klodsmodel. Alle grundmål er aflæst på C.M. Smidts plan (pixels på fotoet -> meter).
// Interne koordinater: x = planens højre, y = planens op, z = højde. Origo = hovedtårnets midte i gårdhøjde.
import * as THREE from 'three';
import { hoejde } from './terraen.js';
export { THREE };

export const SCALE = 15.27;                 // pixels pr. meter, fra planens målestok
export const PLAN_RIGHT_BEARING = 48.2;     // planens højre-retning i grader fra nord, indpasset efter ruinens mure på OpenStreetMap
export const MPE = 1.037;                   // meter pr. enhed i modellen. Planens målestok er 3,7 % for lille i forhold til ruinens mure
export const BANKE = 18.9;                  // borggårdens højde i meter over havet (Danmarks Højdemodel)
export const TAARN = [56.27457, 10.46716];  // hovedtårnets midte
const OX = 974, OY = 1103;
export const P = (x, y) => [(x - OX) / SCALE, -(y - OY) / SCALE];
export const pt = q => q.map(a => P(a[0], a[1]));
export const V3 = (x, y, z) => new THREE.Vector3(x, z, -y);

// Højder i meter. KUN GÆT: ret her.
// Hovedtårnet: ruinen er cirka 10 m, og Vilfred Friborg Hansen skønner, at tårnet var 3-4 m højere. Tagene på fløjene er holdt lavere end tårnets top.
export const H = { ringN: 7.5, ringW: 7.5, ringFor: 5.6, tower: 11.6, gate: 10.2, gateRoof: 15.6, wing: 7.2, frue: 7.2, kitchen: 6.6, small: 3.5, ruinTower: 9.8 };
export const ETAGER = [6.45, 9.1];                                 // hovedtårnets 2. og 3. etage

export const KLD = -2.6;                                   // gulvet i hovedtårnets underetage. Dybden er skønnet
export const KL = 3.5;                                      // gulvet på køkkenfløjens overetage
export const RUNDT = 7.25;                                  // gulvet øverst i det runde tårn
export const PLAN = {
  tower: [[867, 1035], [1047, 1000], [1083, 1175], [900, 1205]],
  gate: [[512, 1450], [722, 1414], [741, 1560], [530, 1595]],
  hall: [[1067, 358], [1240, 350], [1250, 735], [1078, 740]],
  chapel: [[1078, 740], [1250, 735], [1262, 1050], [1086, 1066]],
  frue: [[390, 1068], [800, 1026], [824, 1168], [395, 1196]],
  kitchen: [[244, 640], [378, 638], [392, 1180], [284, 1190]],
  scribe: [[550, 292], [732, 280], [733, 370], [553, 398]],
  house9: [[262, 318], [548, 294], [553, 396], [262, 418]],
  house8: [[262, 424], [333, 424], [333, 606], [262, 610]],
  round: [1303, 1284],
  north: [[1122, 224], [1243, 213], [1247, 349.5], [1128, 355.5]],
  walls: [
    [[[236, 305], [1243, 213]], 2.0, H.ringN],
    [[[1243, 213], [1268, 1062]], 2.2, H.ringN],
    [[[272, 1212], [236, 965], [236, 305]], 1.8, H.ringW],
    [[[272, 1212], [310, 1437], [340, 1468], [512, 1453]], 1.5, H.ringFor],
    [[[722, 1416], [1268, 1295]], 1.5, H.ringFor],
    [[[1300, 1245], [1268, 1062]], 1.4, H.ringFor]],
  edge: [[225, 295], [1255, 200], [1285, 1062], [1345, 1290], [1300, 1330], [745, 1440], [520, 1470], [330, 1482], [262, 1225], [225, 965]],
};

// ---------- små regnefunktioner ----------
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 * 2 - 1; };
export function noise(x, y, s = 0) {               // glat støj, cirka -1..1
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = t => t * t * (3 - 2 * t), a = f(u), b = f(v);
  return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b;
}
export const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k], len = a => Math.hypot(a[0], a[1]);
export const unit = a => { const l = len(a); return [a[0] / l, a[1] / l]; }, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const area = q => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
export const ccw = q => area(q) > 0 ? q : [...q].reverse();
function segDist(p, a, b) { const e = sub(b, a), w = sub(p, a), t = Math.max(0, Math.min(1, dot(w, e) / (dot(e, e) || 1))); return len(sub(w, [e[0] * t, e[1] * t])); }
export function inside(p, q) { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) r = !r; return r; }
export const polyDist = (p, q) => { let d = 1e9; q.forEach((a, i) => { d = Math.min(d, segDist(p, a, q[(i + 1) % q.length])); }); return inside(p, q) ? -d : d; };
function inset(q, d) {
  q = ccw(q); return q.map((b, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length], u = unit(sub(b, a)), v = unit(sub(c, b)), n1 = [-u[1], u[0]], m = add(n1, [-v[1], v[0]]), k = d / dot(m, n1); return add(b, m, k); });
}

// ---------- porten og broens akse ----------
const G = pt(PLAN.gate), GF = [G[3], G[2]];                      // forsiden mod broen
export const gateU = unit(sub(GF[1], GF[0]));
export const gateN = [gateU[1], -gateU[0]];                      // ud mod broen
const pass = [.11, .32];                                          // passagens plads i porttårnets bredde
export const gateMid = add(GF[0], sub(GF[1], GF[0]), (pass[0] + pass[1]) / 2);
export const BRIDGE = 20.5;                               // middelalderbroens længde. Graven er cirka 20 m bred i terrænet
export const GZ = -2.4;                                   // porttårnets gulv. Graven og vejen ligger lavere end borggården, så man går opad gennem porten
// højden på vejen gennem forgården, porten og over broen
export const rampe = t => t < -9.6 ? GZ * sm(-20, -9.6, t) : t < 4.7 ? GZ : t < BRIDGE ? GZ - .95 * (t - 4.7) / (BRIDGE - 4.7) : GZ - .95 + (RIDE.z - GZ + .95) * sm(BRIDGE, BRIDGE + 8, t);
// i dag: træbroen skråner ned til pigstensvejen, som Danmarks Højdemodel viser
export const rampeNu = t => t < 0 ? rampe(t) : GZ + (RIDE.z + .15 - GZ) * sm(-1, 7, t);
const svingUd = t => 3.4 * (1 - sm(-15, -10, t));            // rampen svinger til højre uden om smedjen
const korridor = (l, t) => t < -9 && t > -20.5 ? rampe(Math.min(t, -9.6)) * (1 - sm(2, 3.8, Math.abs(l - svingUd(t)))) : 0;       // rampen nede i forgården
export const DECK = 4.6;                                  // træbroen i dag: cirka 4,6 x 3 m, skønnet efter foto
export const lateral = (x, y) => { const w = sub([x, y], gateMid); return [dot(w, gateU), dot(w, gateN)]; };

export const onBridge = (x, y) => { const [l, t] = lateral(x, y); return Math.abs(l) < 2.6 && t > 0 && t < BRIDGE + 1; };

// ---------- egnen ----------
// ENU: meter øst og nord for hovedtårnets midte -> modellens koordinater, og tilbage igen.
const BR = PLAN_RIGHT_BEARING * Math.PI / 180, SB = Math.sin(BR), CB = Math.cos(BR), T0 = [.39, -2.13];
export const ENU = (e, n) => { e = (e - T0[0]) / MPE; n = (n - T0[1]) / MPE; return [e * SB + n * CB, -e * CB + n * SB]; };
export const tilENU = (x, y) => [(x * SB - y * CB) * MPE + T0[0], (x * CB + y * SB) * MPE + T0[1]];
const enu = l => l.map(p => ENU(p[0], p[1]));
// M: pixel på 4 cm-kortet fra 1994 -> modellens koordinater. 2,16 m pr. pixel, nord er op. Bruges til skove og fjerne ting.
export const M = (x, y) => ENU((x - 672) * 2.16 - 27, (1143 - y) * 2.16 + 6.4);
const mm = l => l.map(p => M(p[0], p[1]));
export const REGION = {
  island: ccw(enu([[-117, 35], [-110, 80], [-80, 116], [-25, 143], [5, 146], [65, 138], [150, 141], [205, 146], [250, 160], [285, 185], [320, 212], [352, 238], [372, 268], [384, 262], [368, 232], [352, 190], [345, 140], [340, 90], [340, 60], [355, 10], [372, -40], [386, -90], [388, -130], [380, -170], [360, -200], [338, -218], [300, -205], [255, -180], [205, -160], [155, -143], [95, -141], [60, -112], [30, -93], [-10, -78], [-55, -56], [-90, -25], [-108, 5]])),      // aflæst på OpenStreetMap og højdekortet
  forests: [[[530, 140], [620, 140], [725, 165], [790, 260], [1035, 280], [990, 390], [910, 600], [850, 775], [750, 785], [675, 818], [540, 825], [460, 828], [400, 800], [355, 755], [313, 690], [308, 600], [300, 520], [282, 455], [330, 350], [380, 290], [430, 230]], [[1245, 205], [1400, 190], [1540, 165], [1600, 60], [1680, 30], [1690, 90], [1590, 220], [1540, 370], [1700, 390], [1880, 455], [1845, 560], [1870, 640], [1800, 700], [1800, 780], [1860, 830], [1820, 920], [1730, 900], [1650, 1010], [1550, 975], [1460, 940], [1405, 915], [1400, 860], [1310, 770], [1240, 700], [1150, 640], [1170, 570], [1255, 450], [1260, 320]]].map(f => ccw(mm(f))),
};
// ---------- terræn: Danmarks Højdemodel, se terraen.js ----------
// ridebanen (oprindelig forborg, cirka 50 x 50 m) og ladegården efter Jørgen Frandsens plan i KUML 2008, begge lagt efter terrænet
export const lane = (l, t) => add(add(gateMid, gateU, l), gateN, t);
export const RIDE = { l0: 5, l1: 46.5, t0: 31, t1: 78, z: -4.1 }, RS = 9.5;      // t i RIDE og rlane tæller fra broens gamle, for lange plads. lane = rlane minus RS
export const rlane = (l, t) => lane(l, t - RS);
export const LADE = (px, py) => ENU(156.5 + (px - 1135) * .0719, -17.4 - (py - 600) * .0719);          // plantegningens pixels -> meter. 7,2 cm pr. pixel. Kostalden ligger oven på volden, som ses i terrænet
const LO = LADE(0, 0), LX = unit(sub(LADE(1, 0), LO)), LY = unit(sub(LADE(0, 1), LO)), LS = len(sub(LADE(1, 0), LO));
const ladeInv = (x, y) => { const w = sub([x, y], LO); return [dot(w, LX) / LS, dot(w, LY) / LS]; }, boxDist = (x, y, x0, y0, x1, y1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
export const HZ = m => (m - BANKE) / MPE;                                                            // meter over havet -> modellens højde
export const ladeZ = px => HZ(5.7 - .5 * Math.max(0, Math.min(1, (px - 300) / 800)));                 // gårdspladsen er næsten flad
export const POND = HZ(2.05), PONDS = [[[181, -23], [177, -13], [173, 1], [171.5, 13], [172, 41], [167, 58], [167, 64], [173, 69], [183, 74], [195, 68], [196, 42], [198.5, -6], [197, -17], [189, -23]], [[185, -31], [177, -36], [174, -41], [173, -62], [172, -67], [172.6, -78], [170.4, -95], [172, -103], [180, -109], [190, -108.5], [194, -102], [196, -87], [195, -72], [198, -62], [201, -49], [201, -41], [198, -34], [190, -31]]].map(q => ccw(enu(q)));
// årstallet: 1400 (forborg, ingen ladegård, ingen skriverstue) eller 1500 (ladegård, damme, ridebane og skriverstue)
export const tid = { aar: 1500 };
// findes tingen i den udgave? Uden årstal: både 1400 og 1500, men ikke i Erik Menveds borg fra 1313 eller under nedrivningen i 1672
export const iAar = (o, y) => o.aar ? o.aar === y : o.alle || y === 1400 || y === 1500;
export function era(aar, fn) { const l = [solids.castle, solids.both, floors, lights, eaves], n = l.map(a => a.length); fn(); l.forEach((a, i) => { for (let k = n[i]; k < a.length; k++) a[k].aar ??= aar; }); }
export const SEA = HZ(0);
const DAEM = enu([[342, 200], [359, 225], [380, 279], [565, 597], [624, 699], [631, 705], [673, 725], [693, 739], [722, 786], [744, 822], [766, 863], [786, 895], [796, 920], [800, 943]]);      // vejen over dæmningen, som den ligger i dag
const linD = (p, l) => { let d = 1e9; for (let i = 1; i < l.length; i++) d = Math.min(d, segDist(p, l[i - 1], l[i])); return d; };
export const nyere = () => tid.aar >= 1500;                       // ladegård, damme og volde er fra begyndelsen af 1500-tallet
const EDGE = ccw(pt(PLAN.edge)), C0 = P(740, 850), SKAKT = inset(ccw(pt(PLAN.tower)), 1.5);        // jorden er gravet ud under tårnet
export function terrain(x, y) {
  const d = polyDist([x, y], EDGE); if (d <= 0) return Math.abs(x) < 8 && Math.abs(y) < 8 && tid.aar !== 1313 && tid.aar !== 1672 && inside([x, y], SKAKT) ? KLD - 1 : -.05 + korridor(...lateral(x, y));
  const [e, n] = tilENU(x, y); let m = hoejde(e, n);
  if (!nyere() && e > 100 && e < 224 && n > -130 && n < 100) { const k = 1 - sm(0, 12, boxDist(e, n, 116, -114, 208, 80)), f = Math.max(0, Math.min(1, (e - 112) / 100)); m += (Math.min(m + 9, hoejde(106, n) * (1 - f) + hoejde(214, n) * f) - m) * k; }      // før 1500-tallet: ingen damme og volde
  if (e > 330 && n > 190 && n < 960) { const d = linD([x, y], DAEM) * MPE; if (d < 16) m = Math.max(m, .95 - .1 * Math.max(0, d - 6.5)); }                       // landtangen er cirka 20 m bred
  let h = HZ(m); { const k = 1 - sm(.3, 4.5, d); h += (-.35 - h) * k; } h += (noise(x * .3, y * .3, 5) * .08 + noise(x * .9, y * .9, 6) * .04) * sm(3, 9, d) * (m > .3 ? 1 : 0);
  const [l, t] = lateral(x, y);
  { const k = 1 - sm(0, 4, boxDist(l, t + RS, RIDE.l0, RIDE.t0, RIDE.l1, RIDE.t1)); h += (RIDE.z - h) * k; }
  if (t > 1 && t < BRIDGE + 10 && Math.abs(l) < 7) h = Math.max(h, t < BRIDGE - 1 ? -99 : rampe(t) - .1 - 4 * sm(2.8, 7, Math.abs(l)));      // brofæstet
  if (t > -21 && t < -8 && Math.abs(l) < 5.5) h = Math.min(h, korridor(l, Math.min(t, -9.1)) - .08);
  if (t > -12 && t < 2) { const g = polyDist([x, y], ccw(G)); if (g < 1) h = Math.min(h, GZ - .25 - .1 * Math.max(0, -g)); }       // porttårnets gulv skal være fri for græs
  if (tid.aar === 1313 && y > 50) { const [cx, cy] = P(1192, 190), r = Math.hypot(x - cx, y - cy); if (r < 9) h = Math.min(h, -.3 + 1.2 * sm(6, 9, r)); }      // det runde tårns gulv skal være fri for græs
  if (nyere() && tid.aar < 2000 && x > 0 && x < 260 && y < 20) { const [px, py] = ladeInv(x, y), k = 1 - sm(.5, 5, boxDist(px, py, 320, 460, 1130, 1740) * LS); h += (ladeZ(px) - .04 - h) * k; }
  if (nyere()) for (const q of PONDS) { const p = polyDist([x, y], q); if (p < 4) h = p < 0 ? Math.min(h, POND - 1.3 * sm(0, 4, -p)) : Math.max(h, POND + .02 + p * .05); }
  return h;
}
// vejen fra voldgraven over øen og dæmningen ind til kysten
// Den gamle vej går gennem ladegården og mellem dammene (KUML 2008). Den nuværende går syd om ladegården og er sandsynligvis anlagt i 1672, da stenene skulle køres væk (Vilfred Friborg Hansen).
const VEJ = l => { const c = new THREE.CatmullRomCurve3(l.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal'), L = c.getLength(), n = Math.round(L / 3), pts = c.getSpacedPoints(n).map(v => [v.x, v.y]); return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; return { p, u: unit(sub(b, a)), s: i * L / n, z: 0 }; }); };
const GLVEJ = VEJ([lane(0, BRIDGE + 4), lane(-.5, BRIDGE + 22), lane(-.8, BRIDGE + 44), ...enu([[81, -101], [93, -93], [96, -72]]), LADE(262, 905), LADE(345, 828), LADE(700, 762), LADE(1040, 700), ...enu([[162, -25.5], [187, -26.5], [211, -14], [262, 62], [314, 150]]), ...DAEM]);
const NYVEJ = VEJ([lane(0, BRIDGE + 4), lane(-.5, BRIDGE + 22), lane(-.8, BRIDGE + 44), ...enu([[81, -101.5], [94, -109], [122, -117], [149, -121.5], [179, -120.5], [199, -113], [212, -96], [246, -41], [289, 59], [312, 120]]), ...DAEM]);
export const road = [...GLVEJ];
const fjernt = (e, n) => n > 430 || e > 520 || e < -240;           // her tager det grove landskab over
export const mainland = (x, y) => { const [e, n] = tilENU(x, y); return fjernt(e, n) ? HZ(hoejde(e, n)) : SEA - 9; };
const CREST = HZ(1.55), base = (x, y) => terrain(x, y);
const solveRoad = () => { for (const r of road) r.z = Math.max(CREST, base(...r.p) + .22); for (let k = 0; k < 10; k++) road.forEach((r, i) => { if (i > 2 && i < road.length - 1) r.z = Math.max(r.z * .5 + (road[i - 1].z + road[i + 1].z) * .25, base(...r.p) + .1); }); return road.map(r => r.z); };
const roadZ = {}; export function setAar(a) { tid.aar = a; road.length = 0; road.push(...(a >= 1600 ? NYVEJ : GLVEJ)); roadZ[a] ??= solveRoad(); road.forEach((r, i) => { r.z = roadZ[a][i]; }); }
setAar(1500);
function roadAt(x, y) {                                           // højden på vej og dæmning, eller null
  let b = null, m = 170; for (const r of road) { const dx = x - r.p[0], dy = y - r.p[1], q = dx * dx + dy * dy; if (q < m) { m = q; b = r; } } if (!b) return null;
  const l = Math.abs((x - b.p[0]) * b.u[1] - (y - b.p[1]) * b.u[0]); return l > 6 ? null : b.z - .02 - Math.max(0, l - 2.4) * .12;
}
export function ground(x, y) {
  const [l, t] = lateral(x, y);
  if (Math.abs(l) < 2.4 && t > -9.7 && t < BRIDGE + .5) return (tid.aar > 2000 ? rampeNu : rampe)(t) + .05;
  const g = Math.max(terrain(x, y), SEA - 9), r = t > BRIDGE || Math.hypot(x, y) > 120 ? roadAt(x, y) : null; return r !== null ? Math.max(g, r) : g;
}

// ---------- geometri-samler: én mesh pr. materiale ----------
// Store flader deles i felter på højst GRID meter, så det forudberegnede lys (lys.json) har punkter at sidde på.
// Ændres geometrien, skal lyset beregnes igen: se bake/LAES_MIG.md.
const GRID = 1;
const cross = (a, b, c) => { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
class Batch {
  constructor(name) { this.p = []; this.u = []; this.n = []; this.i = []; this.twin = []; this.name = name; }
  frame(n) { const l = Math.hypot(...n); if (l < 1e-9) return null; n = n.map(v => v / l); const h = Math.hypot(n[0], n[1]), t = h > .05 ? [-n[1] / h, n[0] / h, 0] : [1, 0, 0]; return { n, t, b: [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]] }; }
  vert(v, f, turn) { const d = w => v[0] * w[0] + v[1] * w[1] + v[2] * w[2], a = d(f.t), b = d(f.b); this.p.push(v[0], v[2], -v[1]); this.n.push(f.n[0], f.n[2], -f.n[1]); turn ? this.u.push(b, a) : this.u.push(a, b); return this.p.length / 3 - 1; }
  quad(a, b, c, d) {                                         // plan firkant som net
    const m = cross(a, b, c), k = cross(a, c, d), f = this.frame([m[0] + k[0], m[1] + k[1], m[2] + k[2]]); if (!f) return;
    const nu = Math.max(1, Math.ceil(Math.max(dist3(a, b), dist3(d, c)) / GRID)), nv = Math.max(1, Math.ceil(Math.max(dist3(b, c), dist3(a, d)) / GRID)), e = [0, 1, 2].map(i => b[i] - a[i]), g = [0, 1, 2].map(i => d[i] - a[i]), al = (w, q) => Math.abs(w[0] * q[0] + w[1] * q[1] + w[2] * q[2]);
    const turn = (this.name === 'timber' || this.name === 'planke') && Math.max(al(e, f.t), al(g, f.t)) > Math.max(al(e, f.b), al(g, f.b)), o = this.p.length / 3;   // årer følger tømmerets længde
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.vert(mix3(mix3(a, b, i / nu), mix3(d, c, i / nu), j / nv), f, turn);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = o + j * (nu + 1) + i; this.i.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); this.twin.push(0, 0); }
  }
  tri(a, b, c, f = this.frame(cross(a, b, c))) {
    if (!f) return; const l = [dist3(a, b), dist3(b, c), dist3(c, a)], m = Math.max(...l);
    if (m > GRID * 1.6) { if (m === l[0]) { const k = mix3(a, b, .5); this.tri(a, k, c, f); this.tri(k, b, c, f); } else if (m === l[1]) { const k = mix3(b, c, .5); this.tri(a, b, k, f); this.tri(a, k, c, f); } else { const k = mix3(c, a, .5); this.tri(a, b, k, f); this.tri(k, b, c, f); } return; }
    this.i.push(this.vert(a, f), this.vert(b, f), this.vert(c, f)); this.twin.push(0);
  }
  hul(q, fra = 0) {                                          // fjern fladen inden for q, med fin kant. q skal være konveks og mod uret
    const F = q.map((a, i) => { const b = q[(i + 1) % q.length], u = unit(sub(b, a)); return (x, y) => (x - a[0]) * -u[1] + (y - a[1]) * u[0]; }), ind = p => Math.min(...F.map(f => f(p[0], p[1]))), V = i => [this.p[i * 3], -this.p[i * 3 + 2], this.p[i * 3 + 1]], gl = this.i, tw = this.twin; this.i = []; this.twin = [];
    const del = (a, b, c, f) => { const s = [a, b, c].map(ind); if (Math.min(...s) >= 0) return; if (F.some(g => Math.max(g(...a), g(...b), g(...c)) <= 0)) return this.i.push(this.vert(a, f), this.vert(b, f), this.vert(c, f)), this.twin.push(0); const l = [dist3(a, b), dist3(b, c), dist3(c, a)], m = Math.max(...l); if (m < .22) { if (ind([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]) < 0) { this.i.push(this.vert(a, f), this.vert(b, f), this.vert(c, f)); this.twin.push(0); } return; } const [x, y, z] = m === l[0] ? [a, b, c] : m === l[1] ? [b, c, a] : [c, a, b], k = mix3(x, y, .5); del(x, k, z, f); del(k, y, z, f); };
    for (let t = 0; t < gl.length; t += 3) { const v = [V(gl[t]), V(gl[t + 1]), V(gl[t + 2])]; if (gl[t] * 3 < fra || v.every(p => ind(p) < -4)) { this.i.push(gl[t], gl[t + 1], gl[t + 2]); this.twin.push(tw[t / 3]); } else del(...v, this.frame(cross(...v)) ?? this.frame([0, 0, 1])); }
  }
  one(...v) { if (v.length === 4) this.quad(...v); else for (let i = 1; i < v.length - 1; i++) this.tri(v[0], v[i], v[i + 1]); }
  face(...v) { const s = this.twin.length; this.one(...v); const k = this.twin.length - s; this.one(...[v[0], ...v.slice(1).reverse()]); for (let i = s; i < this.twin.length; i++) this.twin[i] = i < s + k ? 1 : -1; }   // tynd flade, synlig fra begge sider
  poly(q, z, hul) { const s = q.map(a => new THREE.Vector2(a[0], a[1])); if (hul) { const h = [...ccw(hul)].reverse(), l = [...q, ...h]; for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(s, [h.map(a => new THREE.Vector2(a[0], a[1]))])) this.tri([...l[a], z], [...l[b], z], [...l[c], z]); return; } if (q.length === 4) return this.quad(...q.map(a => [...a, z])); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(s, [])) this.tri([...q[a], z], [...q[b], z], [...q[c], z]); }
  prism(q, z0, z1) { q = ccw(q); q.forEach((a, i) => { const b = q[(i + 1) % q.length]; this.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1]); }); this.poly(q, z1); if (z0 > -.9) this.poly([...q].reverse(), z0); }
  mesh(mat) { const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); g.setAttribute('lys', new THREE.BufferAttribute(new Uint8Array(this.p.length / 3 * 4).fill(150).map((v, i) => i % 4 === 3 ? 0 : v), 4, true)); g.setAttribute('nat', new THREE.BufferAttribute(new Uint8Array(this.p.length / 3), 1, true)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.twin = this.twin; return m; }
}
export class Set3 { constructor() { this.b = {}; } to(n) { return this.b[n] ||= new Batch(n); } group(mats) { const g = new THREE.Group(); for (const n in this.b) { const m = this.b[n].mesh(mats[n]); m.userData.mat = n; g.add(m); } return g; } }
// flyt alt, der er bygget siden et mærke, op eller ned
export const maerk = (...S) => ({ S, b: S.map(s => Object.fromEntries(Object.entries(s.b).map(([k, v]) => [k, v.p.length]))), c: solids.castle.length, o: solids.both.length, f: floors.length, l: lights.length, e: eaves.length });
// det samme, men hvor flytningen følger vejens hældning
export const skubSkraa = (m, f) => { const F = (x, y) => f(lateral(x, y)[1]); m.S.forEach((s, i) => { for (const k in s.b) { const p = s.b[k].p; for (let j = m.b[i][k] || 0; j < p.length; j += 3) p[j + 1] += F(p[j], -p[j + 2]); } }); for (const s of solids.castle.slice(m.c)) { const v = s.q.map(p => F(...p)); s.z0 += Math.min(...v); s.z1 += Math.max(...v); } };
const skub = (m, dz) => { m.S.forEach((s, i) => { for (const k in s.b) { const p = s.b[k].p; for (let j = (m.b[i][k] || 0) + 1; j < p.length; j += 3) p[j] += dz; } }); for (const [l, n] of [[solids.castle, m.c], [solids.both, m.o]]) for (const s of l.slice(n)) { s.z0 += dz; s.z1 += dz; } for (const f of floors.slice(m.f)) { const h = f.h; f.h = (x, y) => h(x, y) + dz; } for (const a of lights.slice(m.l)) { a.at[2] += dz; a.z += dz; } for (const e of eaves.slice(m.e)) for (const p of e) p[2] += dz; };
// læg en flade ned over rampen i forgården
export const nedIRampe = (B, fra = 0) => { for (let j = fra; j < B.p.length; j += 3) B.p[j + 1] += korridor(...lateral(B.p[j], -B.p[j + 2])); };
export const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---------- borgen i 1400-tallet ----------
// Mure er rigtige skaller med huller. Døre mærket "plan" er vist på Smidts plan, resten er gæt.
export const solids = { castle: [], ruin: [], both: [] };   // { q, z0, z1 }: det, man ikke kan gå igennem
export const floors = [];                                    // { q, h(x, y) }: det, man kan stå på i borgen
export const lights = [];                                    // ildsteder
export const UP = 3.8;                                       // 1. sals gulv i østfløj og tårn (gæt)
export const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const quadAt = q => (s, t) => lerp2(lerp2(q[0], q[1], s), lerp2(q[3], q[2], s), t);   // q: øverst venstre, øverst højre, nederst højre, nederst venstre
const mean = q => [q.reduce((s, a) => s + a[0], 0) / q.length, q.reduce((s, a) => s + a[1], 0) / q.length];
export const block = (B, q, z0, z1, solid = true) => { B.prism(q, z0, z1); if (solid) solids.castle.push({ q: ccw(q), z0, z1 }); };
export function crenel(B, a, b, z, w, side) {
  const d = sub(b, a), L = len(d), u = unit(d), n = [-u[1] * w * side, u[0] * w * side], k = Math.max(2, Math.round(L / 1.9)), st = L / k;
  const bx = (s, e, z0, z1) => { const p = add(a, u, s), q = add(a, u, e); B.prism([p, q, add(q, n), add(p, n)], z0, z1); };
  bx(0, L, z, z + .8); for (let j = 0; j < k; j++) bx((j + .2) * st, (j + .8) * st, z + .8, z + 1.7);
}
export const eaves = [];                                     // tagskæg, hvor istapperne hænger om vinteren
// buefrise: runde buer på konsoller under et udkraget brystværn. o er brystværnets yderside, mod uret
function frieze(B, o, h, depth = .47, bay = 1.2) {
  o.forEach((a, i) => { const b = o[(i + 1) % o.length], L = len(sub(b, a)), u = unit(sub(b, a)), n = [-u[1], u[0]], k = Math.max(1, Math.round(L / bay)), st = L / k, R = st * .35, z1 = h - .34, zs = z1 - .16 - R, N = 6, at = (x, d, z) => [...add(add(a, u, x), n, d), z];
    for (let j = 0; j < k; j++) { const c = (j + .5) * st, arc = Array.from({ length: N + 1 }, (_, m) => { const w = Math.PI * (1 - m / N); return [c + Math.cos(w) * R, zs + Math.sin(w) * R]; });
      for (let m = 0; m < N; m++) { const [x0, y0] = arc[m], [x1, y1] = arc[m + 1]; B.one(at(x0, 0, y0), at(x1, 0, y1), at(x1, 0, z1), at(x0, 0, z1)); B.face(at(x0, 0, y0), at(x0, depth, y0), at(x1, depth, y1), at(x1, 0, y1)); }
      for (const [x0, x1] of [[j * st, c - R], [c + R, (j + 1) * st]]) { B.one(at(x0, 0, zs - .12), at(x1, 0, zs - .12), at(x1, 0, z1), at(x0, 0, z1)); B.one(at(x0, depth, zs - .75), at(x1, depth, zs - .75), at(x1, 0, zs - .12), at(x0, 0, zs - .12)); for (const [x, f] of [[x0, 0], [x1, 1]]) B.face(at(x, depth, zs - .75), at(x, 0, zs - .12), at(x, 0, zs), at(x, depth, zs)); } } });
}
const sq = (c, u, l, w) => { const n = [-u[1], u[0]]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(add(c, u, a * l / 2), n, b * w / 2)); };
function stack(S, c, ax, z0, z1) {                           // skorsten med bånd og to piber
  const B = S.to('brick2'); B.prism(sq(c, ax, .95, .8), z0, z1 - .55); B.prism(sq(c, ax, 1.1, .95), z1 - .55, z1 - .38); B.prism(sq(c, ax, .85, .7), z1 - .38, z1); for (const s of [-.21, .21]) { S.to('tile').prism(ring(...add(c, ax, s), .15, 8), z1, z1 + .42); S.to('tile').prism(ring(...add(c, ax, s), .19, 8), z1 + .42, z1 + .52); }
}
// kamin med vanger, hætte og røgkanal. C: midt på væggens flade, n: ind i rummet, top: hvor kanalen møder skorstenen, bag: hvor langt kanalen går ind i muren. Returnerer kanalens midte
export function kamin(S, C, n, z, top, { w = 1.5, bag = 0, mur = 'brick2' } = {}) {
  const u = [-n[1], n[0]], at = (a, d) => add(add(C, u, a), n, d), q = (a, b, c, d) => [at(a, c), at(b, c), at(b, d), at(a, d)], B = S.to(mur), T = S.to('timber'), h = w / 2, ks = .48, z1 = z + 1.35, z2 = z + 2.45;
  S.to('stone').prism(q(-h - .12, h + .12, -.02, 1.15), z - .02, z + .05); B.prism(q(-h, h, -.02, .16), z, z1 + .2); S.to('dark').face(...[[-h + .2, z + .05], [h - .2, z + .05], [h - .2, z1], [-h + .2, z1]].map(([a, k]) => [...at(a, .175), k]));
  for (const e of [-1, 1]) B.prism(q(Math.min(e * h, e * (h - .2)), Math.max(e * h, e * (h - .2)), 0, .68), z, z1); B.prism(q(-h, h, 0, .72), z1 - .02, z1 + .17); T.prism(q(-h - .06, h + .06, .56, .76), z1, z1 + .17);
  const a = [at(-h, 0), at(h, 0), at(h, .74), at(-h, .74)], b = [at(-ks, 0), at(ks, 0), at(ks, .56), at(-ks, .56)]; a.forEach((p, i) => { const j = (i + 1) % 4; B.face([...p, z1 + .17], [...a[j], z1 + .17], [...b[j], z2], [...b[i], z2]); }); B.prism(q(-ks, ks, -bag, .56), bag ? z : z2, top);
  for (const e of [-.28, .28]) S.to('dark').prism(q(e - .015, e + .015, .2, .7), z + .16, z + .19), S.to('dark').prism(q(e - .015, e + .015, .67, .7), z + .05, z + .4);
  solids.castle.push({ q: ccw(q(-h, h, -.02, .7)), z0: z, z1: top });
  const [X, Y] = at(0, .42); for (let i = 0; i < 4; i++) { const a = i * 2.4 + .4, v = [Math.cos(a), Math.sin(a)], m = [-v[1] * .05, v[0] * .05], c = add([X, Y], v, -.2), e = add([X, Y], v, .2); T.prism([add(c, m), add(e, m), add(e, m, -1), add(c, m, -1)], z + .19 + i * .035, z + .28 + i * .035); } lights.push({ at: [X, Y, z + 1.1], z: z + .26, r: .33, reach: 9 }); return at(0, (.56 - bag) / 2);
}
const ryg = (q, turn, eave, pitch) => { q = pt(q); if (turn) q = [...q.slice(1), q[0]]; return eave + len(sub(q[0], q[3])) / 2 * pitch; };      // rygningens højde
// overdækket vægtergang oven på ringmuren: skydeskår ud mod graven, stolper og brædder ind mod gården
function gallery(S, { a, b, quad }, h, gulv, open, ends = [0, 0]) {
  const u = unit(sub(b, a)), L = len(sub(b, a)), w = len(sub(quad[3], a)), n = unit(sub(quad[3], a)), B = S.to('brick2'), T = S.to('timber'), W = S.to('wood'), k = Math.round(L / 1.9), st = L / k, at = (s, d) => add(add(a, u, s), n, d), bx = (s, e, d0, d1) => [at(s, d0), at(e, d0), at(e, d1), at(s, d1)];
  B.prism(bx(0, L, 0, .45), h, h + .85); B.prism(bx(0, L, 0, .45), h + 1.6, h + 2.05); for (let j = 0; j < k; j++) { const c = (j + .5) * st; B.prism(bx(j * st, c - .1, 0, .45), h + .85, h + 1.6); B.prism(bx(c + .1, (j + 1) * st, 0, .45), h + .85, h + 1.6); } solids.castle.push({ q: ccw(bx(0, L, 0, .45)), z0: h, z1: h + 2 });
  for (let j = 0; j <= k; j++) { const s = Math.min(L - .16, Math.max(0, j * st - .08)); T.prism(bx(s, s + .16, w - .18, w + .28), h - .24, h - .04); }      // bjælkeender under gangen
  if (gulv) { const [s0, s1] = open; for (let j = 0; j <= k; j++) { const s = Math.min(L - .16, Math.max(0, j * st - .08)); if (s < s0 - .1 || s > s1) continue; T.prism(bx(s, s + .16, w - .17, w - .01), h, h + 2); if (s + .8 < s1) T.face([...at(s + .08, w - .09), h + 1.45], [...at(s + .08, w - .09), h + 1.6], [...at(s + .62, w - .09), h + 2], [...at(s + .47, w - .09), h + 2]); if (s - .5 > s0) T.face([...at(s + .08, w - .09), h + 1.45], [...at(s + .08, w - .09), h + 1.6], [...at(s - .46, w - .09), h + 2], [...at(s - .31, w - .09), h + 2]); }
    T.prism(bx(s0, s1, w - .16, w - .02), h + .95, h + 1.07); T.prism(bx(s0, s1, w - .18, w), h + 1.93, h + 2.08); W.face([...at(s0, w - .09), h], [...at(s1, w - .09), h], [...at(s1, w - .09), h + .95], [...at(s0, w - .09), h + .95]); solids.castle.push({ q: ccw(bx(s0, s1, w - .16, w)), z0: h, z1: h + 1.1 }); floors.push({ q: ccw(bx(...gulv, 0, w)), h: () => h }); if (gulv[0] > 1) { W.prism(bx(s0 - .06, s0, .45, w - .02), h, h + 2.6); solids.castle.push({ q: ccw(bx(s0 - .1, s0, 0, w)), z0: h, z1: h + 2 }); } }
  const A = -.35, E = w + .38, m = w * .5, z = h + 2.02, zr = h + 3.25, e0 = -ends[0], e1 = L + ends[1]; for (const [d, M] of [[A, 0], [E, 1]]) { W.face([...at(e0, d), z], [...at(e1, d), z], [...at(e1, m), zr], [...at(e0, m), zr]); S.to('tile').face([...at(e0, d), z + .16], [...at(e1, d), z + .16], [...at(e1, m), zr + .16], [...at(e0, m), zr + .16]); S.to('tile').face([...at(e0, d), z], [...at(e1, d), z], [...at(e1, d), z + .16], [...at(e0, d), z + .16]); eaves.push([[...at(e0, d), z], [...at(e1, d), z]]); }
  for (const s of [e0, e1]) W.face([...at(s, A), z], [...at(s, E), z], [...at(s, m), zr + .1]);
}
export const strips = (line, th) => { const q = pt(line), c = P(750, 800), out = []; for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], u = unit(sub(b, a)); let n = [-u[1], u[0]], s = 1; if (dot(sub(c, a), n) < 0) { n = [-n[0], -n[1]]; s = -1; } out.push({ a, b, s, quad: [a, b, add(b, n, th), add(a, n, th)] }); } return out; };

// en åbning: planpunkt, bredde, bund, top. arch giver spids bue
export const door = (x, y, w = 1, z = 0, h = 2.1) => ({ p: [x, y], w, z0: z - .3, z1: z + h, arch: false });
export const win = (x, y, w, z, h) => ({ p: [x, y], w, z0: z, z1: z + h, arch: true });
const row = (a, b, n, w, z, h) => Array.from({ length: n }, (_, i) => { const p = lerp2(a, b, (i + .5) / n); return win(p[0], p[1], w, z, h); });
export const brug = S => { SX = S; S0 = S.to('stone'); };
let SX = null, S0 = null, lime = null, limeFrom = 99;                               // kalkede vægge indvendigt fra denne højde
export function wall(B, oa, ob, ia, ib, z0, z1, ops = []) {         // yderlinje oa-ob, inderlinje ia-ib
  const L = len(sub(ob, oa)), u = unit(sub(ob, oa)), Li = len(sub(ib, ia)), ui = unit(sub(ib, ia)), thick = Math.abs(dot(sub(ia, oa), [u[1], -u[0]]));
  const inner = (t, k = 0) => Math.max(0, Math.min(1, dot(sub(add(oa, u, t * L + k), ia), ui) / Li));                   // samme sted på indersiden
  const O = ops.map(o => { const c = dot(sub(P(...o.p), oa), u) / L, h = o.w / 2 / L, sp = o.arch ? Math.min(.9, thick * .3) : 0; return { ...o, a: c - h, b: c + h, ai: inner(c - h, -sp), bi: inner(c + h, sp) }; }).filter(o => o.b > 0 && o.a < 1);
  let cut = [{ o: 0, i: 0 }, { o: 1, i: 1 }, ...O.flatMap(o => [{ o: o.a, i: o.ai }, { o: o.b, i: o.bi }])].filter(v => v.o >= 0 && v.o <= 1).sort((a, b) => a.o - b.o);
  for (let k = 1; k < cut.length; k++) cut[k].i = Math.max(cut[k].i, cut[k - 1].i);
  for (let k = 0; k < cut.length - 1; k++) {
    const s = cut[k], e = cut[k + 1]; if (e.o - s.o < 1e-4) continue; const m = (s.o + e.o) / 2; let free = [[z0, z1]];
    for (const o of O) if (o.a < m && o.b > m) free = free.flatMap(([l, h]) => [[l, Math.min(h, o.z0)], [Math.max(l, o.z1), h]].filter(([l, h]) => h - l > .01));
    for (const [l, h] of free) { const p = lerp2(ia, ib, s.i), q = lerp2(ia, ib, e.i); block(B, [lerp2(oa, ob, s.o), lerp2(oa, ob, e.o), q, p], l, h);
      if (lime && h > limeFrom) { const n = unit(sub(mean([ia, ib]), mean([oa, ob]))), z = Math.max(l, limeFrom); lime.face([...add(p, n, .015), z], [...add(q, n, .015), z], [...add(q, n, .015), h], [...add(p, n, .015), h]); } }
  }
  for (const o of O) if (!o.arch && o.z0 > -1 && o.a > 0 && o.b < 1) floor(S0, [lerp2(oa, ob, o.a), lerp2(oa, ob, o.b), lerp2(ia, ib, o.bi), lerp2(ia, ib, o.ai)], o.z0 + .3, .3);   // dørtrin
  for (const o of O) if (o.arch && o.w >= .7 && o.a > 0 && o.b < 1 && thick > .4) {      // vinduessprosser midt i muren
    const T = SX.to('timber'), k = .34, A = lerp2(lerp2(oa, ob, o.a), lerp2(ia, ib, o.ai), k), C = lerp2(lerp2(oa, ob, o.b), lerp2(ia, ib, o.bi), k), M = mid(A, C), v = unit(sub(C, A)), n = [-v[1] * .035, v[0] * .035], bar = (p, q, a, b) => T.prism([add(p, n), add(q, n), add(q, n, -1), add(p, n, -1)], a, b), zs = o.z0 + (o.z1 - o.z0) * .62; bar(add(M, v, -.035), add(M, v, .035), o.z0, o.z1); bar(A, C, zs - .035, zs + .035); bar(A, C, (o.z0 + zs) / 2 - .025, (o.z0 + zs) / 2 + .025); }
  for (const o of O) if (!o.arch && o.z0 > -.5 && o.z0 < 0 && thick >= .5 && o.z1 < 2.3 && o.a > 0 && o.b < 1 && !o.blind) {      // åben dørfløj, slået ud mod muren
    const v = unit(sub(ob, oa)), n = unit(sub(mean([oa, ob]), mean([ia, ib]))), p = add(lerp2(oa, ob, o.a), n, .03), q = add(p, v, -o.w), e = add([0, 0], n, .06); SX.to('wood').prism([p, q, add(q, e), add(p, e)], .05, o.z1 + .02); for (const z of [.4, 1.6]) SX.to('dark').prism([add(p, e), add(add(q, v, .15), e), add(add(q, v, .15), e, 1.3), add(p, e, 1.3)], z, z + .09); }
  for (const o of O) if (o.arch) { const zs = o.z0 + (o.z1 - o.z0) * .62; for (const [A, C, a, b, F, n] of [[oa, ob, o.a, o.b, B, 0], [ia, ib, o.ai, o.bi, lime && o.z0 > limeFrom ? lime : B, .015]]) for (const e of [a, b]) { const m = (a + b) / 2, d = unit(sub(mean([ia, ib]), mean([oa, ob]))), q = add(lerp2(A, C, e), d, n), t = add(lerp2(A, C, m), d, n), k = add(lerp2(A, C, e + (m - e) * .45), d, n); F.face([...q, zs], [...k, o.z1 - (o.z1 - zs) * .28], [...t, o.z1], [...q, o.z1]); } }
}
const part = (B, a, b, th, z0, z1, ops) => { a = P(...a); b = P(...b); const u = unit(sub(b, a)), n = [-u[1], u[0]]; wall(B, add(a, n, th / 2), add(b, n, th / 2), add(a, n, -th / 2), add(b, n, -th / 2), z0, z1, ops); };
const P0 = (p, q, d) => { const u = unit(sub(q[1], q[0])), a = add(P(...p), u, d); return [a[0] * SCALE + OX, OY - a[1] * SCALE]; };      // planpunkt flyttet d meter langs side 0
export function insets(q, th) {                                     // forskellig murtykkelse på hver side, q med uret
  const line = q.map((a, i) => { const b = q[(i + 1) % 4], u = unit(sub(b, a)); return { p: add(a, [u[1], -u[0]], th[i]), u }; });
  return q.map((_, i) => { const A = line[(i + 3) % 4], B = line[i], d = A.u[0] * B.u[1] - A.u[1] * B.u[0], w = sub(B.p, A.p), t = (w[0] * B.u[1] - w[1] * B.u[0]) / d; return add(A.p, A.u, t); });
}
export const floor = (B, q, z, th = .25) => { B.prism(q, z - th, z); floors.push({ q: ccw(q), h: () => z }); };
function slab(B, q, z, hole, th = .25) {                     // gulv med trappehul [s0, s1, t0, t1]
  const f = quadAt(q), r = (a, b, c, d) => { if (b - a > .005 && d - c > .005) floor(B, [f(a, c), f(b, c), f(b, d), f(a, d)], z, th); };
  if (!hole) return r(0, 1, 0, 1); const [a, b, c, d] = hole; r(0, a, 0, 1); r(b, 1, 0, 1); r(a, b, 0, c); r(a, b, d, 1);
}
export function stairs(B, a, b, w, z0, z1) {                        // a og b i meter
  const d = sub(b, a), L = len(d), u = unit(d), n = [-u[1] * w / 2, u[0] * w / 2], k = Math.round((z1 - z0) / .21), at = (s, e) => add(add(a, u, s), n, e), rise = (z1 - z0) / k;
  for (let i = 0; i < k; i++) { const s = i * L / k, e = (i + 1) * L / k + .03, z = z0 + (i + 1) * rise; B.prism([at(s, -1), at(e, -1), at(e, 1), at(s, 1)], z - rise - .04, z - .01); }
  const v = 1 + .24 / w; floors.push({ q: ccw([at(-.2, -v), at(L + .1, -v), at(L + .1, v), at(-.2, v)]), h: (x, y) => z0 + (z1 - z0) * Math.max(0, Math.min(1, dot(sub([x, y], a), u) / L)) });
}
export function roofOn(S, q, eave, pitch, wallMat, roofMat, turn, parapet = true, chimney = true) {
  if (turn) q = [...q.slice(1), q[0]];
  const m0 = mid(q[0], q[3]), m1 = mid(q[1], q[2]), w = len(sub(q[0], q[3])), rz = eave + w / 2 * pitch, sd = unit(sub(q[0], q[3])), ax = unit(sub(m1, m0)), o = .35, L = len(sub(m1, m0));
  S.to(wallMat).face([...q[0], eave], [...q[3], eave], [...m0, rz]); S.to(wallMat).face([...q[1], eave], [...q[2], eave], [...m1, rz]);
  for (const [a, b, k] of [[q[0], q[1], 1], [q[3], q[2], -1]]) { const A = add(a, sd, o * k), B = add(b, sd, o * k), z = eave - o * pitch; S.to('timber').face([...A, z], [...B, z], [...m1, rz], [...m0, rz]); S.to(roofMat).face([...A, z + .25], [...B, z + .25], [...m1, rz + .25], [...m0, rz + .25]); S.to(roofMat).face([...A, z], [...B, z], [...B, z + .25], [...A, z + .25]); eaves.push([[...A, z], [...B, z]]); if (roofMat === 'tile') S.to('tile').face([...add(m0, sd, .2 * k), rz + .2], [...add(m1, sd, .2 * k), rz + .2], [...m1, rz + .4], [...m0, rz + .4]); }
  for (let s = 1.6; s < L - 1; s += 3) {                      // bindbjælker og hanebånd i åben tagstol
    const wl = w + (len(sub(q[1], q[2])) - w) * s / L, bar = (e, z, k) => { const c = add(m0, ax, s), A = add(c, sd, e), B = add(c, sd, -e); S.to('timber').prism([A, add(A, ax, k), add(B, ax, k), B], z, z + k); }; bar(wl / 2, eave - .3, .26); bar(wl / 4 + .2, eave + w / 4 * pitch - .25, .18); }
  if (parapet) for (const [m, g, a, b] of [[m0, 1, q[0], q[3]], [m1, -1, q[1], q[2]]]) { const f = [ax[0] * .5 * g, ax[1] * .5 * g], W = S.to(wallMat), pts = v => [[...add(a, v), eave + .5], [...add(b, v), eave + .5], [...add(m, v), rz + 1]], p = pts([0, 0]), r = pts(f); W.face(...p); W.face(...r); W.face(p[0], p[2], r[2], r[0]); W.face(p[1], p[2], r[2], r[1]); for (const e of [a, b]) { const c = add(add(e, ax, .25 * g), sd, e === a ? -.12 : .12); W.prism(sq(c, ax, .62, .62), eave - .5, eave + 1.05); const t = sq(c, ax, .78, .78); t.forEach((v, i) => S.to('tile').face([...v, eave + 1.05], [...t[(i + 1) % 4], eave + 1.05], [...c, eave + 1.5])); } }
  for (const f of chimney === true ? [1 / L] : chimney || []) stack(S, add(m0, ax, f * L), ax, rz - .8, rz + 2.3);
}
function house(S, plan, th, eave, pitch, wallMat, roofMat, turn, ops, parapet = true, chimney = true) {   // ops: fire lister, side 0 øverst, 1 højre, 2 nederst, 3 venstre
  const q = pt(plan), i = insets(q, th);
  for (let k = 0; k < 4; k++) if (th[k]) wall(S.to(wallMat), q[k], q[(k + 1) % 4], i[k], i[(k + 1) % 4], -1.2, eave, ops[k]);
  roofOn(S, q, eave, pitch, wallMat, roofMat, turn, parapet, chimney); floor(S.to('stone'), i, .03, .1); return i;
}
// gulv af store marksten: tårnets øverste fundamentlag
function kampegulv(B, q, z) {
  const f = quadAt(q), n = 9, c = (i, j) => { const e = i && i < n ? noise(i * 3.1, j * 2.7, 51) * .035 : 0, g = j && j < n ? noise(i * 2.3, j * 3.7, 52) * .035 : 0; return f(i / n + e, j / n + g); };
  B.poly(ccw(q), z - .07); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = [c(i, j), c(i + 1, j), c(i + 1, j + 1), c(i, j + 1)], m = mean(a), h = z - .02 + noise(i * 5.3, j * 4.1, 53) * .03, o = ccw(a), k = o.map(p => lerp2(p, m, .07)), t = o.map(p => lerp2(p, m, .24)); k.forEach((p, e) => { const w = (e + 1) % 4; B.one([...p, z - .07], [...k[w], z - .07], [...t[w], h], [...t[e], h]); }); B.one(...t.map(p => [...p, h])); }
}
export const ring = (x, y, r, k = 28) => Array.from({ length: k }, (_, i) => [x + r * Math.cos(i / k * 6.28319), y + r * Math.sin(i / k * 6.28319)]);
export const quadWalls = (B, q, i, z0, z1, ops = []) => { for (let k = 0; k < 4; k++) wall(B, q[k], q[(k + 1) % 4], i[k], i[(k + 1) % 4], z0, z1, ops[k]); };
// hestestalden står op ad nordmurens inderside. x: -13..2,6 langs muren, y: 53,1 er murens flade, mindre er ud i gården
const NA = P(236, 305), NU = unit(sub(P(1243, 213), NA)), NI = [NU[1], -NU[0]], N0 = add(NA, NI, 2), N1 = add(N0, NU, (-13 - N0[0]) / NU[0]);
export const STALD = { u: NU, at: (x, y) => add(add(N1, NU, x + 13), NI, 53.1 - y), vinkel: Math.atan2(NU[1], NU[0]) };
export const gp = quadAt([G[3], G[2], G[1], G[0]]);                 // porttårnet: s fra venstre mod højre, t fra broen og ind

export function buildCastle(mats) {
  let S = new Set3(), b1, b2, st, wd, tb; const S1 = S, Y = new Set3(), T = new Set3(), use = s => { S = SX = s; S0 = st = s.to('stone'); b1 = s.to('brick'); b2 = s.to('brick2'); wd = s.to('wood'); tb = s.to('timber'); }; use(S);
  const eastWin = [[1249, 415], [1251, 475], [1253, 535], [1256, 655], [1262, 800], [1264, 885], [1266, 985]].map(p => win(...p, .8, UP + 1, 1.7));
  const southWin = [win(445, 1199, .7, 4.7, 1.5), win(560, 1191, .8, 4.7, 1.6), win(700, 1181, .8, 4.7, 1.6), win(760, 1177, .8, 4.7, 1.6)], privy = { p: [493, 1196], w: .8, z0: 3.4, z1: 5.7, arch: false };
  PLAN.walls.forEach(([line, th, h], i) => strips(line, th).forEach(s => { wall(b2, s.quad[0], s.quad[1], s.quad[3], s.quad[2], -1.6, h, i === 1 ? eastWin : []);
    if (i === 0) { const L = len(sub(s.b, s.a)), e = L * (1122 - 236) / 1007, t = (p, q) => lerp2(p, q, e / L), g = { a: s.a, b: t(s.a, s.b), quad: [s.a, t(s.a, s.b), t(s.quad[3], s.quad[2]), s.quad[3]] }; gallery(S, g, h, [0, e], [1.75, e], [.35, 0]); }
    else if (i === 2) { const L = len(sub(s.b, s.a)), nord = s.b[1] > 40; gallery(S, s, h, nord ? [21.4, L] : null, [21.4, L - 1.95], [0, nord ? .35 : 0]); }      // gangen slutter ved køkkentaget
    else crenel(b2, i === 1 ? lerp2(s.a, s.b, 136 / 849) : s.a, s.b, h, .55, s.s); }));
  const line = (a, b, t, z0, z1, ops) => { a = P(...a); b = P(...b); const u = unit(sub(b, a)), n = [-u[1] * t, u[0] * t]; wall(b2, a, b, add(a, n), add(b, n), z0, z1, ops); return [a, b]; };
  { const [a, b] = line([272, 1212], [828, 1172], 1.6, -1.2, 7, [...southWin, privy]); crenel(b2, a, b, 7, .5, 1); } line([1083, 1085], [1268, 1062], 1.6, -1.2, 7.5);
  { const [a, b] = line([806, 1176], [905, 1180], 2, 4.4, 8); crenel(b2, a, b, 8, .55, 1); }                                   // over porten til borggården

  // spidsbuen i den indre port, vist på tegningen i Skalk
  { const A = P(824, 1172), C = P(896, 1177.5), u = unit(sub(C, A)), n = [u[1], -u[0]], w = len(sub(C, A)) / 2, M = mid(A, C), at = (x, o, z) => [...add(add(M, u, x), n, o), z], hole = [], N = 12, d = 1.2; for (let i = 0; i <= N; i++) { const x = -1 + i * 2 / N; hole.push([x * (w - .25), 2.5 + 1.75 * Math.pow(1 - Math.abs(x) ** 1.7, .75)]); }
    for (let i = 0; i < N; i++) { const [x0, z0] = hole[i], [x1, z1] = hole[i + 1]; for (const o of [.02, -d]) b2.face(at(x0, o, z0), at(x1, o, z1), at(x1, o, 4.45), at(x0, o, 4.45)); b2.face(at(x0, .02, z0), at(x0, -d, z0), at(x1, -d, z1), at(x1, .02, z1)); const k = (x, z) => [x * 1.13, z + .3 * (1 - Math.abs(x) / w) + .06]; S.to('lime').face(at(x0, .05, z0), at(x1, .05, z1), at(k(x1, z1)[0], .05, k(x1, z1)[1]), at(k(x0, z0)[0], .05, k(x0, z0)[1])); }
    for (const e of [-1, 1]) block(b2, [add(add(M, u, e * (w - .25)), n, .02), add(add(M, u, e * (w + .3)), n, .02), add(add(M, u, e * (w + .3)), n, -d), add(add(M, u, e * (w - .25)), n, -d)], -.5, 4.45); }

  // murstumperne på begge sider af den indre port er vist på planen. Overliggeren er gæt
  for (const q of [[[849, 1032], [868, 1029], [871, 1049], [852, 1053]], [[867, 1140], [889, 1136], [896, 1170], [873, 1173]], [[800, 1034], [811, 1033], [814, 1054], [802, 1055]]]) block(b2, pt(q), -.8, q[0][1] > 1100 ? 3.4 : 4.5); block(b2, pt([[810, 1034], [851, 1031], [853, 1051], [812, 1053]]), 3.3, 4.5);

  // ----- hjørnetårnet mod nord. Tårnets rester er vist på planen, form og etager følger tegningen
  { const q = pt(PLAN.north), I = insets(q, [2, 2.2, 1.1, 1.1]), J = insets(q, [.9, .9, 1.1, 1.1]), m = v => [v[1], v[0], v[3], v[2]], Q = m(I), f = quadAt(Q), z1 = 3.75, z2 = H.ringN, top = 10.4, side = (k, i, a, ops) => wall(b2, q[k], q[(k + 1) % 4], i[k], i[(k + 1) % 4], a, top, ops);
    side(0, J, z2, [1152, 1182, 1214].map(x => win(x, 220, .4, z2 + .8, 1.3))); side(1, J, z2, [255, 300].map(y => win(1245, y, .4, z2 + .8, 1.3)));
    wall(b2, q[2], q[3], I[2], I[3], -1.6, top); wall(b2, q[3], q[0], I[3], I[0], -1.6, z2 - .3, [door(1126, 306, 1.1), win(1124, 280, .5, z1 + 1.2, 1.2)]); wall(b2, q[3], q[0], J[3], J[0], z2 - .3, top, [door(1123, 243, 1, z2), win(1125, 300, .5, z2 + 1, 1.3)]);
    floor(S.to('stone'), I, .03, .1); slab(wd, Q, z1, [0, .23, .06, .6]); slab(wd, Q, z2, [.36, .95, .8, 1]); slab(wd, Q, top, [0, .23, .06, .6], .3); for (const z of [z2, top]) { floor(wd, [J[0], J[1], I[1], I[0]], z, .1); floor(wd, [J[1], J[2], I[2], I[1]], z, .1); }
    stairs(wd, f(.118, .97), f(.118, .06), 1, 0, z1); stairs(wd, f(.06, .9), f(.94, .9), 1, z1, z2); stairs(wd, f(.118, .97), f(.118, .06), 1, z2, top);
    const o = ccw(q), oi = inset(o, .55); o.forEach((a, i) => { const b = o[(i + 1) % 4]; crenel(b2, a, b, top, .55, 1); solids.castle.push({ q: ccw([a, b, oi[(i + 1) % 4], oi[i]]), z0: top, z1: top + 1.7 }); }); }

  // ----- hovedtårnet: høj kælder, tre etager, udkigspost. Kælderens lysåbninger er vist på planen, døren er gæt
  { const q = pt(PLAN.tower), I = insets(q, [3, 3, 3, 3]), f = quadAt(I), B = T.to('brick'), W = T.to('wood'), L1 = UP, [L2, L3] = ETAGER, top = H.tower + .5, c = [[955, 1018], [1064, 1085], [990, 1191], [884, 1120]];
    quadWalls(B, q, I, KLD - .6, H.tower, c.map((p, k) => [win(...p, .4, 1.5, 1.2), ...(k === 3 ? [] : [win(...p, .7, L1 + .9, 1.3)]), win(...p, .7, L2 + .9, 1.3), win(...p, .7, L3 + .8, 1.1), ...(k === 3 ? [door(887, 1133, 1.6, L1, 2)] : [])]));
    kampegulv(T.to('stone'), I, KLD); floors.push({ q: ccw(I), h: () => KLD }); slab(W, I, .03, [.34, .94, .81, 1]); stairs(W, f(.94, .905), f(.32, .905), 1, KLD, .03);
    // underetagen: syld af kampesten langs væggene, bjælker under gulvet, tønder og en lygte (inventar er gæt)
    I.forEach((a, i) => { const b = I[(i + 1) % 4], u = unit(sub(b, a)), n = [u[1], -u[0]], L = len(sub(b, a)); for (let j = 0, x = 0; x < L - .1; j++) { const w = Math.min(L - x, .5 + .35 * Math.abs(noise(j * 1.7, i * 9, 3))), h = .55 + .3 * noise(j * 2.3, i * 7, 4); T.to('stone').prism([add(a, u, x + .02), add(a, u, x + w - .02), add(add(a, u, x + w - .05), n, .1), add(add(a, u, x + .05), n, .1)], KLD - .1, KLD + h); x += w; } });
    for (let k = 0; k < 6; k++) { const s = (k + .5) / 6; T.to('timber').prism([f(s - .022, 0), f(s + .022, 0), f(s + .022, .8), f(s - .022, .8)], -.46, -.22); }
    for (const [s, t, r, h] of [[.12, .14, .45, 1.1], [.29, .11, .42, 1.05], [.11, .33, .42, 1], [.9, .14, .45, 1.1]]) { const c = ring(...f(s, t), r, 12); T.to('timber').prism(c, KLD, KLD + h); solids.castle.push({ q: ccw(c), z0: KLD, z1: KLD + h }); }
    { const q = [f(.55, .03), f(.78, .03), f(.78, .15), f(.55, .15)]; T.to('timber').prism(q, KLD, KLD + .65); solids.castle.push({ q: ccw(q), z0: KLD, z1: KLD + .65 }); const [X, Y] = f(.66, .09); T.to('dark').prism(ring(X, Y, .09, 8), KLD + .65, KLD + .7); lights.push({ at: [X, Y, KLD + 1.1], z: KLD + .72, r: .07, reach: 6 }); }
    slab(W, I, L1, [0, .19, .06, .56]); slab(W, I, L2, [.4, .94, .81, 1]); slab(W, I, L3, [0, .19, .06, .56]); slab(W, I, top, [.36, .94, .81, 1], .4);
    stairs(W, f(.095, .97), f(.095, .06), 1, 0, L1); stairs(W, f(.06, .905), f(.94, .905), 1, L1, L2); stairs(W, f(.095, .97), f(.095, .06), 1, L2, L3); stairs(W, f(.06, .905), f(.94, .905), 1, L3, top);
    // hvælvingen over øverste etage: et tøndehvælv med ribber. At der var en hvælving, står hos Vilfred efter Rikke Agnete Olsen, formen er gæt
    { const N = 14, zz = u => L3 + 1.15 + (top - .5 - L3 - 1.15) * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), t = u => .79 * u; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; B.face([...f(0, t(a)), zz(a)], [...f(1, t(a)), zz(a)], [...f(1, t(b)), zz(b)], [...f(0, t(b)), zz(b)]); for (const s of [.04, .35, .66, .96]) T.to('lime').face([...f(s - .02, t(a)), zz(a) - .1], [...f(s + .02, t(a)), zz(a) - .1], [...f(s + .02, t(b)), zz(b) - .1], [...f(s - .02, t(b)), zz(b) - .1]); } }
    const o = insets(q, [-.45, -.45, -.45, -.45]), oi = insets(o, [.55, .55, .55, .55]), oc = ccw(o); frieze(B, oc, H.tower); oc.forEach((a, i) => crenel(B, a, oc[(i + 1) % 4], top, .55, 1));
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; floor(B, [o[k], o[m], I[m], I[k]], top, .85); solids.castle.push({ q: ccw([o[k], o[m], oi[m], oi[k]]), z0: top, z1: top + 1.7 }); }
    for (const [s, t, r, h] of [[.8, .2, .45, 1.1], [.62, .14, .4, 1], [.84, .42, .42, 1.05]]) T.to('timber').prism(ring(...f(s, t), r, 12), .03, h);
    for (const [s, t, z] of [[.75, .35, L2], [.6, .3, L3]]) T.to('timber').prism([f(s, t), f(s + .22, t), f(s + .22, t + .13), f(s, t + .13)], z, z + .6); }
  { const q = pt(PLAN.tower), u = unit(sub(q[2], q[1])), n = [-u[1], u[0]], o = dot(sub(q[1], mean(q)), n) > 0 ? 1 : -1, c = add(q[1], u, len(sub(q[2], q[1])) * .76), at = (x, d) => add(add(c, u, x), n, d * o), B = T.to('brick'), z = 7; B.prism([at(-.75, 0), at(.75, 0), at(.75, 1), at(-.75, 1)], z, z + 2.3); for (const x of [-.55, .55]) for (let k = 0; k < 3; k++) B.prism([at(x - .18, 0), at(x + .18, 0), at(x + .18, .33 * (k + 1)), at(x - .18, .33 * (k + 1))], z - .75 + k * .25, z - .5 + k * .25); T.to('timber').face([...at(-.9, 1.15), z + 2.2], [...at(.9, 1.15), z + 2.2], [...at(.9, 0), z + 3.2], [...at(-.9, 0), z + 3.2]); for (const x of [-.75, .75]) B.face([...at(x, 0), z + 2.3], [...at(x, 1), z + 2.3], [...at(x, 0), z + 3.17]); T.to('dark').prism([at(-.1, 1), at(.1, 1), at(.1, 1.02), at(-.1, 1.02)], z + 1, z + 1.7); }      // lokum på tårnets østside, som på tegningen
  // gangen fra fruerstuens overetage til tårnets indgang. At indgangen lå her, står hos Vilfred Friborg Hansen. Svalegangens form er gæt
  { const y0 = 1116, y1 = 1148, xa = y => 800 + (y - 1026) * .169, xb = y => 867 + (y - 1035) * .194, Z = UP, q = pt([[xa(y0) - 21, y0], [xb(y0) + 6, y0], [xb(y1) + 6, y1], [xa(y1) - 19, y1]]), W0 = S.to('wood'), T0 = S.to('timber'); floor(W0, q, Z, .16); for (const e of [.22, .78]) T0.prism(pt([[xa(1136) - 8, y0 + 20 * e - 1.5], [xb(1136) + 8, y0 + 20 * e - 1.5], [xb(1136) + 8, y0 + 20 * e + 1.5], [xa(1136) - 8, y0 + 20 * e + 1.5]]), Z - .42, Z - .16);
    for (const [y, o] of [[y0, 1.4], [y1 - 1.4, 1.4]]) { const w = pt([[xa(y), y], [xb(y), y], [xb(y), y + o], [xa(y), y + o]]); W0.prism(w, Z, Z + 1); solids.castle.push({ q: ccw(w), z0: Z - .2, z1: Z + 2.2 }); for (let i = 0; i <= 3; i++) { const x = xa(y) + 2 + (xb(y) - xa(y) - 4) * i / 3; T0.prism(pt([[x - 1.2, y - .3], [x + 1.2, y - .3], [x + 1.2, y + o + .3], [x - 1.2, y + o + .3]]), Z - .1, Z + 2.25); } T0.prism(pt([[xa(y), y], [xb(y), y], [xb(y), y + o], [xa(y), y + o]]), Z + 2.2, Z + 2.35); }
    const A = (x, y, z) => [...P(x, y), z], m = (y0 + y1) / 2; for (const [y, k] of [[y0 - 4, 1], [y1 + 4, -1]]) { S.to('tile').face(A(xa(y), y, Z + 2.3), A(xb(y), y, Z + 2.3), A(xb(m), m, Z + 3.1), A(xa(m), m, Z + 3.1)); W0.face(A(xa(y), y, Z + 2.24), A(xb(y), y, Z + 2.24), A(xb(m), m, Z + 3.04), A(xa(m), m, Z + 3.04)); } }

  const pm = maerk(S);
  // ----- porttårnet: gennemkørsel, vagtrum og portkammer
  { const I = insets([G[0], G[1], G[2], G[3]], [1.2, 1.2, 1.2, 1.2]), hz = 4.3, bx = (s0, s1, t0, t1) => [gp(s0, t0), gp(s1, t0), gp(s1, t1), gp(s0, t1)], [p0, p1] = pass;
    b1.prism(G, -9, 0); floors.push({ q: ccw(G), h: () => .05 }); st.prism(bx(p0, .92, .01, .99), 0, .04);
    for (const q of [bx(0, p0, .06, 1), bx(p1, 1, .91, 1), bx(p1, p1 + .06, .29, .78)]) block(b1, q, -.1, hz);
    // smalle skydeskår efter bogens skitse: et til venstre for porten (blindt, muren er massiv), to til højre og to mod øst. De er bredest indvendigt
    const skaar = (F, a, b, list) => { let l = a; for (const [c, z, w, sp] of [...list, [b, 0, 0, 0]]) { const e = c - w, i = l === a ? a : l + list[0][3], j = c === b ? b : c - w - sp; block(b1, F(l, e, i, j), -.1, hz); if (w) { const q = F(e, c + w, j, c + w + sp); block(b1, q, -.1, z); block(b1, q, z + .95, hz); } l = c + w; } }, wF = .13 / len(sub(gp(1, 0), gp(0, 0))), wO = .13 / len(sub(gp(1, 1), gp(1, 0)));
    skaar((a, b, i, j) => [gp(a, 0), gp(b, 0), gp(j, .13), gp(i, .13)], p1, 1, [[p1 + (1 - p1) * .28, 1.75, wF, wF * 2], [p1 + (1 - p1) * .68, 1.2, wF, wF * 2]]); skaar((a, b, i, j) => [gp(1, a), gp(1, b), gp(.92, j), gp(.92, i)], .13, .91, [[.42, 1.2, wO, wO * 2], [.78, 2.1, wO, wO * 2]]);
    skaar((a, b) => [gp(a, 0), gp(b, 0), gp(b, .06), gp(a, .06)], 0, p0, [[p0 * .55, 1.6, wF, 0]]); S.to('dark').face([...gp(p0 * .4, .055), 1.5], [...gp(p0 * .7, .055), 1.5], [...gp(p0 * .7, .055), 2.7], [...gp(p0 * .4, .055), 2.7]);
    const f = gp, U = 4.55, g = (a, b, c, d) => floor(wd, bx(a, b, c, d), U, .3); g(.03, .8, .04, .96); g(.92, .97, .04, .96); g(.8, .92, .04, .2); g(.8, .92, .52, .96); stairs(wd, f(.86, .88), f(.86, .2), 1.1, .05, U);
    quadWalls(b1, [G[0], G[1], G[2], G[3]], I, hz, H.gate, [row(PLAN.gate[0], PLAN.gate[1], 2, .5, 6, 1.5), row(PLAN.gate[1], PLAN.gate[2], 2, .5, 6, 1.5), [win(...lerp2(PLAN.gate[2], PLAN.gate[3], .2), .26, 6.6, 1.2)], row(PLAN.gate[3], PLAN.gate[0], 2, .5, 6, 1.5)]);
    const gq = ccw(G), o = insets([G[0], G[1], G[2], G[3]], [-.45, -.45, -.45, -.45]), oc = ccw(o); frieze(b1, oc, H.gate); oc.forEach((a, i) => crenel(b1, a, oc[(i + 1) % 4], H.gate + .5, .55, 1)); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; b1.prism([o[k], o[m], I[m], I[k]], H.gate - .35, H.gate + .5); }
    const gi = inset(gq, .9), c = mean(gi); gi.forEach((a, i) => S.to('tile').face([...a, H.gate + .5], [...gi[(i + 1) % 4], H.gate + .5], [...c, H.gateRoof]));
    const w = (p1 - p0) * len(sub(G[2], G[3])) / 2, frame = [], hole = [], at = ([x, z], o) => [...add(add(gateMid, gateU, x), gateN, o), z];
    for (let i = 0; i <= 12; i++) { const x = -1 + i / 6, z = 2.4 + 1.6 * Math.pow(1 - Math.abs(x) ** 1.7, .75); hole.push([x * w, z]); frame.push([x * (w + .4), z + .5]); }
    for (let i = 0; i < 12; i++) { S.to('lime').face(at(hole[i], .06), at(hole[i + 1], .06), at(frame[i + 1], .06), at(frame[i], .06)); b1.face(at(hole[i], .03), at(hole[i + 1], .03), at([hole[i + 1][0], hz + .1], .03), at([hole[i][0], hz + .1], .03)); }
    for (const s of [-1, 1]) S.to('lime').face(at([s * w, 0], .06), at([s * (w + .4), 0], .06), at([s * (w + .4), 2.9], .06), at([s * w, 2.4], .06));
    for (let x = -w + .25; x < w; x += .45) tb.prism([[x - .05, -.5], [x + .05, -.5], [x + .05, -.6], [x - .05, -.6]].map(([l, t]) => add(add(gateMid, gateU, l), gateN, t)), 2.7, hz);      // hævet faldgitter
    // karnappen over porten: skydeskår, buer på konsoller og eget tag
    { const z = 6.3, d = 1.15, W = 1.55, bq = (x0, x1, a, b) => [[x0, a], [x1, a], [x1, b], [x0, b]].map(([l, t]) => add(add(gateMid, gateU, l), gateN, t)), p = (l, t, z) => [...add(add(gateMid, gateU, l), gateN, t), z]; b2.prism(bq(-W, W, d - .3, d), z, z + 1.95); for (const s of [-1, 1]) b2.prism(bq(s * W, s * (W - .3), 0, d - .3), z, z + 1.95); for (const x of [-.65, .65]) S.to('dark').prism(bq(x - .09, x + .09, d, d + .015), z + .75, z + 1.45);
      S.to('timber').face(p(-W - .2, d + .2, z + 1.85), p(W + .2, d + .2, z + 1.85), p(W + .2, 0, z + 2.85), p(-W - .2, 0, z + 2.85)); S.to('tile').face(p(-W - .25, d + .25, z + 1.95), p(W + .25, d + .25, z + 1.95), p(W + .25, 0, z + 3.02), p(-W - .25, 0, z + 3.02)); for (const s of [-1, 1]) b2.face(p(s * W, 0, z + 1.95), p(s * W, d, z + 1.95), p(s * W, 0, z + 2.85));
      for (const x of [-W + .17, 0, W - .17]) for (let k = 0; k < 3; k++) b2.prism(bq(x - .17, x + .17, 0, d * (k + 1) / 3), z - .84 + k * .28, z - .56 + k * .28); for (const c of [-W / 2, W / 2]) { const R = W / 2 - .19; for (let m = 0; m < 6; m++) { const a = Math.PI * (1 - m / 6), b = Math.PI * (1 - (m + 1) / 6), v = (w, e) => p(c + Math.cos(w) * R, e, z - .46 + Math.sin(w) * R * .75); b2.face(v(a, d), v(b, d), p(c + Math.cos(b) * R, d, z), p(c + Math.cos(a) * R, d, z)); b2.face(v(a, d), v(a, 0), v(b, 0), v(b, d)); } } }
    // nichen, hvor vindebroen hviler, når den er oppe: fremspringende piller med en flad bue
    { const W = w + .42, H1 = 4.75, bq = (x0, x1, a, b) => [[x0, a], [x1, a], [x1, b], [x0, b]].map(([l, t]) => add(add(gateMid, gateU, l), gateN, t)); for (const e of [-1, 1]) b1.prism(bq(e * W, e * (W + .42), 0, .34), 0, H1); const N = 10, y = x => H1 + .42 * (1 - (x / W) ** 2); for (let i = 0; i < N; i++) { const x0 = -W - .42 + (2 * W + .84) * i / N, x1 = -W - .42 + (2 * W + .84) * (i + 1) / N, a = Math.max(H1, y(x0)), b = Math.max(H1, y(x1)), p = (l, t, z) => [...add(add(gateMid, gateU, l), gateN, t), z]; b1.one(p(x0, .34, a), p(x1, .34, b), p(x1, .34, 5.75), p(x0, .34, 5.75)); b1.face(p(x0, .34, a), p(x0, 0, a), p(x1, 0, b), p(x1, .34, b)); } b1.prism(bq(-W - .42, W + .42, 0, .34), 5.68, 5.78); for (const e of [-1, 1]) S.to('dark').prism(bq(e * (W - .2) - .1, e * (W - .2) + .1, 0, .05), 4.5, 4.8); }
    { const n = unit(sub(gp(.5, .4), gp(.5, .8))), k = kamin(S, gp(.5, .876), n, U, 11.8, { mur: 'brick' }); stack(S, k, gateU, 11, 16);      // vagtens ildsted mellem de to vinduer mod gården
      const bk = (s0, s1, t0, t1, a, b) => { const q = bx(s0, s1, t0, t1); tb.prism(q, U + a, U + b); solids.castle.push({ q: ccw(q), z0: U + a, z1: U + b }); }; bk(.3, .36, .62, .8, .38, .46); for (const t of [.63, .78]) tb.prism(bx(.31, .35, t, t + .01), U, U + .38); bk(.62, .68, .62, .8, .38, .46); for (const t of [.63, .78]) tb.prism(bx(.63, .67, t, t + .01), U, U + .38); bk(.08, .15, .3, .55, 0, .6); } }

  skub(pm, GZ);

  // ----- østfløjen. Døre ved y 696 og 883 er vist på planen
  const xw = y => 1087 + (y - 375) * .0281, xe = y => 1215 + (y - 375) * .034, strip = (y0, y1, a = xw, b = xe) => pt([[a(y0), y0], [b(y0), y0], [b(y1), y1], [a(y1), y1]]), k = v => () => v;
  const hallQ = [[1067, 358], [1240, 350], [1251, 756], [1079, 760]], chapQ = [[1079, 760], [1251, 756], [1262, 1050], [1086, 1066]], yard = y => 1067 + (y - 358) * .0268;
  lime = S.to('white'); limeFrom = UP;
  house(S, hallQ, [1.2, 2.05, .5, 1.3], H.wing, .82, 'brick', 'thatch', true, [[], eastWin, [door(1150, 758, 1, UP)], [door(yard(696), 696, 1.1), ...[440, 520, 580].map(y => win(yard(y), y, .5, 1.3, .9)), ...[410, 470, 530, 580, 655].map(y => win(yard(y), y, .9, UP + .9, 2))]], true, [.067, .634]);
  house(S, chapQ, [0, 2.05, 1, 1.3], H.wing, .82, 'brick', 'tile', true, [[], eastWin, [], [door(yard(883), 883, 1.1), win(yard(800), 800, .5, 1.3, .9), win(yard(955), 955, .5, 1.3, .9), ...[800, 890, 960].map(y => win(yard(y), y, .9, UP + .9, 2))]], true, [.93]);
  { const t = ryg(hallQ, 1, H.wing, .82) - .5, t2 = ryg(chapQ, 1, H.wing, .82) - .5; kamin(S, P(1154, 376), [0, -1], UP, t, { w: 1.9 }); kamin(S, P(1161, 607.7), [0, 1], UP, t, { w: 1.7 }); kamin(S, P(1161, 612.3), [0, -1], UP, t); kamin(S, P(1173, 1043), [.05, 1], UP, t2, { w: 1.3 }); tb.prism(pt(rect(1158, 600, 1164, 606)), 0, UP - .25); }      // ildstederne sidder lige under skorstenene
  part(b2, [xw(610), 610], [xe(610), 610], .3, 0, UP - .25, [door(1150, 610)]); part(b2, [xw(731), 731], [xe(731), 731], .5, 0, UP - .25, [door(1128, 731, 1)]);
  block(b2, strip(735, 750, xw, k(1117)), 0, UP - .25); part(b2, [xw(848), 848], [xe(848), 848], .7, 0, UP - .25, [door(1150, 848)]); part(b2, [xw(916), 916], [xe(916), 916], .6, 0, UP - .25, [door(1150, 916)]);
  stairs(st, P(1134, 743), P(1213, 743), 1, 0, UP); floor(wd, strip(366, 735), UP); floor(wd, strip(735, 750, xw, k(1170)), UP); floor(wd, strip(735, 750, k(1213), xe), UP); floor(wd, strip(750, 1052), UP);
  part(lime, [xw(610), 610], [xe(610), 610], .3, UP, H.wing, [door(1200, 610, 1.1, UP)]); part(lime, [xw(850), 850], [xe(850), 850], .4, UP, H.wing, [door(1170, 850, 1.1, UP)]); part(lime, [xw(1005), 1005], [xe(1005), 1005], .3, UP, H.wing, [door(1130, 1005, 1, UP)]);
  for (const [x, y] of [[1163, 800], [1168, 957], [1175, 1005]]) block(st, pt(rect(x - 5, y - 5, x + 5, y + 5)), 0, UP - .25);
  lime = null;
  // inventar er gæt
  const box = (B, x0, y0, x1, y1, z0, z1, solid = true) => block(B, pt(rect(x0, y0, x1, y1)), z0, z1, solid), table = (x0, y0, x1, y1, z = 0, h = .8) => { box(wd, x0, y0, x1, y1, z + h - .08, z + h); for (const [x, y] of rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1)) box(tb, x - 1, y - 1, x + 1, y + 1, z, z + h - .08, false); }, bench = (x0, y0, x1, y1, z = 0) => { box(tb, x0, y0, x1, y1, z + .38, z + .46, false); const w = x1 - x0 > y1 - y0; for (const f of [.08, .5, .92]) { const x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f; if (f === .5 && Math.max(x1 - x0, y1 - y0) < 60) continue; w ? box(tb, x - .8, y0 + .8, x + .8, y1 - .8, z, z + .38, false) : box(tb, x0 + .8, y - .8, x1 - .8, y + .8, z, z + .38, false); } }, barrel = (x, y, z = 0, r = .42, h = 1.05) => { const c = ring(...P(x, y), r, 12); tb.prism(c, z, z + h); solids.castle.push({ q: ccw(c), z0: z, z1: z + h }); };
  const fire = (x, y, z, r, reach) => { const [X, Y] = P(x, y); for (let i = 0; i < 4; i++) { const a = i * 2.4 + .4, u = [Math.cos(a), Math.sin(a)], n = [-u[1] * .055, u[0] * .055], c = add([X, Y], u, -r * .6), e = add([X, Y], u, r * .6); tb.prism([add(c, n), add(e, n), add(e, n, -1), add(c, n, -1)], z + i * .035, z + .1 + i * .035); } lights.push({ at: [X, Y, z + 1.1], z: z + .08, r, reach }); };
  box(wd, 1100, 397, 1208, 422, UP, UP + .25, false); floors.push({ q: ccw(pt(rect(1100, 397, 1208, 422))), h: () => UP + .25 }); table(1115, 407, 1195, 416, UP + .25); bench(1118, 399, 1192, 403, UP + .25); for (const [a, b] of [[1094, 1132], [1177, 1211]]) box(S.to('cloth'), a, 376, b, 377.5, UP + 1, UP + 3.4, false);
  for (const x of [1122, 1176]) { table(x, 440, x + 13, 570, UP); bench(x - 9, 440, x - 4, 570, UP); bench(x + 17, 440, x + 22, 570, UP); }
  for (const y of [640, 680]) box(S.to('cloth'), 1216.5, y - 13, 1218, y + 13, UP + .9, UP + 3, false); box(tb, 1195, 690, 1220, 703, UP, UP + .6); table(1125, 650, 1150, 668, UP); bench(1125, 671, 1150, 676, UP);
  box(wd, 1185, 770, 1225, 795, UP, UP + .55); box(S.to('cloth'), 1186, 771, 1224, 794, UP + .55, UP + .65, false); table(1115, 800, 1135, 815, UP);
  box(st, 1215, 912, 1229, 958, UP, UP + 1); box(S.to('cloth'), 1214, 911, 1230, 959, UP + 1, UP + 1.03, false); box(S.to('lime'), 1225, 931.5, 1227, 938.5, UP + 1.03, UP + 1.7, false); for (const x of [1125, 1145, 1165]) { bench(x, 885, x + 5, 920, UP); bench(x, 938, x + 5, 975, UP); }
  box(tb, 1212, 1014, 1228, 1036, UP, UP + .95); box(S.to('cloth'), 1211, 1013, 1229, 1037, UP + .95, UP + .98, false); box(S.to('lime'), 1218, 1022, 1221, 1025, UP + .98, UP + 1.2, false); bench(1140, 1016, 1146, 1034, UP); box(tb, 1190, 1008, 1206, 1014, UP, UP + .55);      // sakristiet: skab til messeklæder, kalk, bænk ved ilden og kiste
  for (const [x, y] of [[1105, 390], [1118, 388], [1131, 390], [1106, 404], [1200, 392], [1190, 405], [1120, 940], [1206, 1020], [1218, 1008]]) barrel(x, y); table(1112, 480, 1130, 560); box(tb, 1190, 780, 1220, 800, 0, .8); box(tb, 1180, 640, 1216, 660, 0, 1.2);

  // ----- fruerstuefløjen. To døre fra gården er vist på planen, dør 5 er tilmuret
  { const yn = x => 1086 - (x - 390) * .1024, ys = x => 1176 - (x - 395) * .0653, yo = x => 1068 - (x - 390) * .1024, F = 3.7, col = (x0, x1, a = yn, b = ys) => pt([[x0, a(x0)], [x1, a(x1)], [x1, b(x1)], [x0, b(x0)]]);
    lime = S.to('white'); limeFrom = F;
    house(S, PLAN.frue, [1.1, .9, 1.3, .45], H.frue, .9, 'brick2', 'tile', false, [[door(507, yo(507), 1.1), door(651, yo(651), 1.1), win(750, yo(750), .4, 1.3, .8), win(575, yo(575), .4, 1.3, .8), ...[440, 520, 590, 670, 735].map(x => win(x, yo(x), .9, F + .9, 1.8))], [door(818.6, 1136, 1.15, F)], [...southWin, privy], []], true, [.546]);
    part(b2, [478, yn(478)], [488, ys(488)], 1.1, 0, F - .25, [door(484, 1125)]); part(b2, [624, yn(624)], [636, ys(636)], 1.1, 0, F - .25);
    part(S.to('white'), [478, yn(478)], [478, ys(478)], .3, F, H.frue, [door(478, 1115, 1, F)]); part(S.to('white'), [624, yn(624)], [636, ys(636)], .3, F, H.frue, [door(634, 1145, 1, F)]); { const t = ryg(PLAN.frue, 0, H.frue, .9); kamin(S, P(627.5, 1112), [-1, .06], F, t - .5); const k = kamin(S, P(766, 1066), [-1, .06], F, t - 2, { bag: .95 }); b1.prism(pt(rect(766, 1055, 788, 1077)), 2.2, F); stack(S, k, gateU, t - 3.6, t + 1.7); }
    lime = null;
    stairs(wd, P(772, ys(772) - 9), P(690, ys(690) - 9), 1, 0, F); floor(wd, col(396, 690), F); floor(wd, col(690, 734, yn, x => ys(x) - 18), F); floor(wd, col(734, 800), F);
    box(b1, 764, 1050, 790, 1082, 0, 2.2); box(S.to('dark'), 763, 1056, 764, 1078, 0, 1.4, false); for (const y of [1052, 1078]) box(b1, 750, y, 764, y + 4, 0, 1.4); box(b1, 748, 1050, 764, 1084, 1.4, 2.2); fire(757, 1067, .05, .42, 9);
    // planen viser et firkantet kar ved muren i brøndkælderen, og en rende og en muret afsats i forrådsrummet
    for (const q of [[492, 1138, 524, 1142], [492, 1168, 524, 1174], [492, 1142, 496, 1168], [520, 1142, 524, 1168]]) box(st, ...q, 0, .8); S.to('dark').prism(pt(rect(496, 1142, 520, 1168)), .03, .35);
    for (const q of [[421, 1080, 424, 1130], [427, 1080, 430, 1123], [424, 1127, 472, 1130], [430, 1120, 472, 1123]]) box(st, ...q, 0, .3, false); box(b2, 397, 1141, 432, 1176, 0, .45, false); floors.push({ q: ccw(pt(rect(397, 1141, 432, 1176))), h: () => .45 });
    for (const [q, z0, z1] of [[pt([[474, 1205], [505, 1202], [505, 1223], [474, 1225]]), -1, F - .1]]) block(b2, q, z0, z1);                                                       // lokummets skakt mod forgården
    part(b2, [475, 1203], [476, 1225], .25, F - .1, 6.2); part(b2, [504, 1200], [504, 1223], .25, F - .1, 6.2); part(b2, [474, 1225], [505, 1222.5], .25, F - .1, 6.2, [win(490, 1224, .25, 5, .5)]); floor(wd, pt([[476, 1160], [503, 1160], [503, 1223], [476, 1225]]), F); { const q = pt([[474, 1203], [505, 1200.5], [505, 1223], [474, 1225.5]]); b2.prism(q, 6.2, 8.1); const m0 = mid(q[0], q[1]), m1 = mid(q[3], q[2]), o = pt([[470, 1200], [509, 1197], [509, 1227], [470, 1229.5]]), h0 = mid(o[0], o[1]), h1 = mid(o[3], o[2]); b2.face([...q[2], 8.1], [...q[3], 8.1], [...m1, 9.35]); b2.face([...q[0], 8.1], [...q[1], 8.1], [...m0, 9.35]); for (const [a, b] of [[o[0], o[3]], [o[1], o[2]]]) S.to('tile').face([...a, 7.79], [...b, 7.79], [...h1, 9.40], [...h0, 9.40]); } box(wd, 477, 1213, 502, 1223, F, F + .5, false);
    { const w = P(431, 1201.5), u = unit(sub(P(828, 1172), P(272, 1212))), n = [u[1], -u[0]]; for (const [s, B, g] of [[.75, S.to('lime'), .03], [.6, b1, .05]]) B.face(...[[-s, 0], [s, 0], [s, 1.5], [0, 1.9 + s * .5], [-s, 1.5]].map(([x, z]) => [...add(add(w, u, x), n, g), z])); }   // dør 5, tilmuret
    table(665, 1078, 735, 1092); bench(665, 1096, 735, 1101); bench(665, 1068, 735, 1073); for (const [x, y] of [[560, 1150], [573, 1149], [586, 1148], [600, 1146], [560, 1135], [404, 1086], [404, 1100], [404, 1114]]) barrel(x, y);
    box(wd, 640, 1048, 680, 1076, F, F + .55); box(S.to('cloth'), 641, 1049, 679, 1075, F + .55, F + .66, false); table(695, 1082, 730, 1098, F); bench(695, 1102, 730, 1107, F); bench(738, 1088, 743, 1112, F); box(tb, 700, 1048, 730, 1058, F, F + .6);
    box(wd, 560, 1075, 600, 1100, F, F + .55); box(S.to('cloth'), 561, 1076, 599, 1099, F + .55, F + .66, false); table(515, 1085, 540, 1100, F); bench(597, 1104, 602, 1122, F); box(tb, 560, 1150, 585, 1162, F, F + .55); box(tb, 415, 1095, 445, 1108, F, F + .6); }

  // ----- køkkenfløjen. Ildsted, skillemur og stolper er vist på planen, døren er gæt
  { house(S, PLAN.kitchen, [1, .8, .5, .9], H.kitchen, .95, 'brick2', 'tile', true, [[], [door(386, 950, 1.2), ...[680, 770, 850, 1030].map(y => win(378 + (y - 638) * .0258, y, .7, 1.5, 1.2)), ...[700, 785, 905, 1010, 1110].map(y => win(378 + (y - 638) * .0258, y, .6, KL + .85, 1.2))], [], []], true, [.077]);
    part(b2, [262, 725], [343, 723], .9, 0, 3.2); box(b2, 262, 826, 334, 894, 0, .5); for (const [x, y] of [[329, 831], [329, 889]]) box(b2, x - 6, y - 6, x + 6, y + 6, .5, 2.3);
    const lo = pt(rect(262, 822, 337, 898)), hi = pt(rect(285, 846, 309, 872)); lo.forEach((a, i) => b2.face([...a, 2.3], [...lo[(i + 1) % 4], 2.3], [...hi[(i + 1) % 4], 3.2], [...hi[i], 3.2])); b2.prism(hi, 3.2, 12.4); solids.castle.push({ q: ccw(hi), z0: KL - .2, z1: 9 }); fire(300, 860, .55, .9, 14);
    box(b2, 277, 737, 288, 812, 0, .8); box(wd, 275, 736, 290, 813, .8, .88); { const q = pt([[269, 903], [281, 903], [287, 1042], [277, 1042]]); block(b2, q, 0, .8); wd.prism(pt([[268, 902], [283, 902], [289, 1043], [276, 1043]]), .8, .88); } for (const [x, y] of [[311, 979], [316, 1027], [344, 1150]]) box(tb, x - 2.5, y - 2.5, x + 2.5, y + 2.5, 0, KL - .42);
    box(b2, 268, 662, 305, 700, 0, 1.7); S.to('dark').prism(pt(rect(305, 674, 306, 688)), .7, 1.3); table(325, 1060, 345, 1120); table(360, 676, 373, 712);
    { const t = ryg(PLAN.kitchen, 1, H.kitchen, 1.35) - .5; box(b2, 305, 672, 319, 690, 0, .7); S.to('dark').prism(pt(rect(304.8, 674, 306, 688)), .7, 1.3); for (const y of [668, 690]) box(b2, 305, y, 319, y + 4, 0, 1.6); const a = pt(rect(303, 667, 321, 695)), b = pt(rect(306, 674, 320, 688)); b2.prism(a, 1.6, 1.75); a.forEach((p, i) => { const j = (i + 1) % 4; b2.face([...p, 1.75], [...a[j], 1.75], [...b[j], 2.8], [...b[i], 2.8]); }); b2.prism(b, 2.8, t); fire(312, 681, .7, .26, 7); } for (const [x, y] of [[328, 1166], [342, 1166], [356, 1164], [352, 662], [338, 662]]) barrel(x, y);
    // overetagen: kammer til køkkenfolkene ved den varme skorsten og kornloft over bryggerset. Planens tre stolper bærer bjælkelaget. Etagen er gæt
    const xl = y => 258 + (y - 640) * .0727, xr = y => 366 + (y - 638) * .0258, str = (y0, y1, a = xl, b = xr) => pt([[a(y0), y0], [b(y0), y0], [b(y1), y1], [a(y1), y1]]), hl = 1084, hr = 1134, hx = y => xl(y) + 18; floor(wd, str(653, hl), KL); floor(wd, str(hl, hr, hx), KL); floor(wd, str(hr, 1181), KL); stairs(wd, P(xl(1152) + 9, 1152), P(xl(hl) + 9, hl), 1, 0, KL);
    for (const y of [668, 712, 748, 785, 822, 899, 940, 979, 1027, 1068, 1150]) tb.prism(str(y - 1.8, y + 1.8), KL - .47, KL - .24);
    const vn = (a, b) => { a = P(...a); b = P(...b); const u = unit(sub(b, a)), m = [-u[1] * .035, u[0] * .035], q = [add(a, m), add(b, m), add(b, m, -1), add(a, m, -1)]; for (const o of [.5, .95]) tb.prism(q, KL + o, KL + o + .08); for (const t of [0, .5, 1]) tb.prism(ring(...lerp2(a, b, t), .04, 6), KL - .05, KL + 1.05); solids.castle.push({ q: ccw(q), z0: KL, z1: KL + 1.05 }); }; vn([hx(hl), hl + 1], [hx(hr), hr]); vn([hx(hr), hr], [xl(hr) + 1, hr]);
    part(S.to('white'), [xl(836) - 1, 836], [xr(836) + 1, 836], .2, KL, H.kitchen, [door(342, 836, .95, KL)]);
    for (const [x, y] of [[272, 690], [272, 735], [272, 780]]) { box(wd, x, y, x + 32, y + 14, KL, KL + .32); box(S.to('hay'), x + 1, y + 1, x + 31, y + 13, KL + .32, KL + .42, false); box(S.to('cloth'), x + 12, y + .5, x + 31.5, y + 13.5, KL + .42, KL + .47, false); } box(tb, 335, 664, 358, 675, KL, KL + .5); box(tb, 345, 812, 364, 822, KL, KL + .5); bench(322, 742, 327, 772, KL);
    for (const y of [905, 950, 995]) { box(wd, xl(y) + 3, y, xl(y) + 34, y + 36, KL, KL + .75); box(S.to('hay'), xl(y) + 4, y + 1, xl(y) + 33, y + 35, KL + .75, KL + .78, false); } for (const [x, y] of [[366, 1150], [366, 1166], [352, 1168], [338, 1168]]) barrel(x, y, KL, .36, .9); }

  // ----- skriverstuen: ydermure, to skillemure og ildsted er vist, dør og trappe er gæt
  era(1500, () => { use(Y); const F = 3.1, yS = x => 389 - (x - 553) * .155, yN = x => 312 - (x - 553) * .066, so = x => 398 - (x - 553) * .1556, col = (x0, x1, a = yN, b = yS) => pt([[x0, a(x0)], [x1, a(x1)], [x1, b(x1)], [x0, b(x0)]]);
    lime = S.to('white'); limeFrom = 0;
    house(S, PLAN.scribe, [1.3, .5, .6, .5], 6.2, 1.4, 'brick', 'tile', false, [[], [win(733, 335, .6, 1.3, 1), win(733, 335, .6, F + .9, 1.4)], [door(616, so(616), .95), win(578, so(578), .7, 1.3, 1), win(660, so(660), .7, 1.3, 1), win(700, so(700), .7, 1.3, 1), ...[578, 660, 700].map(x => win(x, so(x), .8, F + .8, 1.5))], []], true, [.862]);
    lime = null;
    part(S.to('white'), [601, yN(601) - 4], [601, yS(601) + 2], .45, 0, F - .25, [door(601, 370, .85)]); part(S.to('white'), [631, yN(631) - 4], [631, yS(631) + 2], .45, 0, F - .25, [door(631, 368, .85)]);
    stairs(wd, P(616, 361), P(616, 313), 1.05, 0, F); floor(wd, col(556, 606), F); floor(wd, col(626, 728), F); floor(wd, col(606, 626, x => 340, yS), F); floor(wd, col(606, 626, x => 303, x => 313), F);
    box(b1, 690, 302, 727, 324, 0, 6.2); { const t = ryg(PLAN.scribe, 0, 6.2, 1.4) - .4, a = pt(rect(692, 302, 725, 324)), b = pt(rect(699, 320, 717, 336)); a.forEach((p, i) => { const j = (i + 1) % 4; b1.face([...p, 6.2], [...a[j], 6.2], [...b[j], 7.6], [...b[i], 7.6]); }); b1.prism(b, 7.6, t); } box(S.to('dark'), 697, 324, 720, 325, 0, 1.2, false); for (const x of [693, 720]) box(b1, x, 324, x + 4, 336, 0, 1.2); box(b1, 691, 324, 726, 337, 1.2, 2); fire(708.5, 330, .05, .36, 7); table(650, 320, 675, 332); bench(650, 335, 675, 339); box(tb, 565, 325, 590, 336, 0, .6); table(640, 318, 672, 333, F); box(tb, 568, 320, 592, 332, F, F + .6); use(S1); });

  // ----- småhusene mod vest: åbningen i hjørnet er vist på planen
  { const h9 = [[262, 318], [548, 294], [553, 396], [262, 418]], h8 = [[262, 417], [333, 412], [333, 606], [262, 610]];
    house(S, h9, [1.3, .4, .5, .4], H.small, 1.2, 'lime', 'thatch', false, [[], [], [{ p: [313.5, 414], w: 6.75, z0: -2, z1: 2.5, arch: false }, win(430, 405, .6, 1.2, .8), win(500, 400, .6, 1.2, .8)], []], false);
    house(S, h8, [0, .3, .6, .4], H.small, 1.2, 'lime', 'thatch', true, [[], [win(333, 490, .6, 1.2, .8), win(333, 560, .6, 1.2, .8)], [], []], false);
    const posts = (a, b) => { a = P(...a); b = P(...b); const u = unit(sub(b, a)), L = len(sub(b, a)), n = [u[1], -u[0]]; for (const o of [1, -1]) for (let i = 0, c = Math.round(L / 1.7); i <= c; i++) { const p = add(add(a, u, i * (L - .2) / c), n, .05 * o); tb.prism([p, add(p, u, .2), add(add(p, u, .2), n, -.12 * o), add(p, n, -.12 * o)], 0, H.small); } };
    posts([553, 396], [365, 410]); posts([333, 440], [333, 606]);
    const ties = (a, b) => { a = P(...a); b = P(...b); const u = unit(sub(b, a)), L = len(sub(b, a)), o = dot(sub(P(750, 800), a), [u[1], -u[0]]) > 0 ? 1 : -1, n = [u[1] * o, -u[0] * o], c = Math.round(L / 1.7), d = (L - .2) / c, bar = (z, h) => tb.prism([add(a, n, .06), add(b, n, .06), add(b, n, -.03), add(a, n, -.03)], z, z + h); bar(.02, .2); bar(H.small - .2, .2); for (let i = 0; i < c; i++) { const s = i * d + .2, e = (i + 1) * d, p = (x, z) => [...add(add(a, u, x), n, .055), z]; if (i % 3 === 1) continue; const f = i % 2 ? [s, e] : [e, s]; tb.face(p(f[0], .22), p(f[0] + (f[1] > f[0] ? .16 : -.16), .22), p(f[1], 1.15), p(f[1], .95)); tb.face(p(s, 2.1), p(e, 2.1), p(e, 2.24), p(s, 2.24)); } }; ties([553, 396], [365, 410]); ties([333, 440], [333, 606]); for (const [x, y] of [[353, 360], [405, 357], [448, 352], [500, 348], [312, 408], [290, 490], [290, 530]]) box(st, x - 4, y - 4, x + 4, y + 4, 0, .25, false), box(tb, x - 1.7, y - 1.7, x + 1.7, y + 1.7, .25, H.small);
    for (const [x, y] of [[530, 350], [530, 366], [276, 590], [290, 590]]) barrel(x, y); box(tb, 460, 372, 500, 386, 0, .7); table(272, 545, 285, 575); }

  // ----- det runde hjørnetårn: døren fra forgården er vist på planen
  // Skydeskår (to nede, et midt på, to oppe) og brystværn under kegletaget er tegnet efter bogens skitse. Vindeltrappen og etagen er gæt
  { const [x, y] = P(...PLAN.round), R0 = 2.7, R1 = 1.85, R2 = 2.3, RT = 1.1, FL = RUNDT, g = Math.PI / 180, p = (a, r) => [x + Math.cos(a * g) * r, y + Math.sin(a * g) * r], seg = (a, b, r0, r1, k = .0) => [p(a, r1), p(b, r1), p(b + k, r0), p(a - k, r0)];
    const huller = [[125, 161, 0, [[0, 2.1]]], [262.8, 267.2, 7, [[1.5, 2.25], [5.9, 6.7]]], [297.8, 302.2, 7, [[4.1, 4.8]]], [332.8, 337.2, 7, [[1.5, 2.25], [5.9, 6.7]]]], mur = (a, b, ia, ib, z) => { let l = -5; for (const [u, v] of [...z, [FL, 0]]) { if (u - l > .01) block(b1, [p(a, R0), p(b, R0), p(ib, R1), p(ia, R1)], l, u); l = v; } };
    huller.forEach(([a, b, sp, z], i) => { mur(a, b, a - sp, b + sp, z); const [c, , sq] = huller[(i + 1) % 4], e = c + (c < b ? 360 : 0), k = Math.ceil((e - b) / 11), ia = b + sp, ib = e - sq; for (let m = 0; m < k; m++) mur(b + (e - b) * m / k, b + (e - b) * (m + 1) / k, ia + (ib - ia) * m / k, ia + (ib - ia) * (m + 1) / k, []); });
    for (let i = 0; i < 36; i++) { const a = i * 10, q = seg(a, a + 10, R2, R0); block(b1, q, FL, FL + 1.05); if (i % 3) block(b1, q, FL + 1.05, FL + 1.9); block(b1, q, FL + 1.9, FL + 2.35); tb.prism(seg(a, a + 10, R2 - .1, R0 + .42), FL + 2.27, FL + 2.41); }
    const e = ring(x, y, 3.2), z0 = FL + 2.37, top = FL + 5.8; e.forEach((a, i) => { const b = e[(i + 1) % e.length], c = lerp2([x, y], a, .97), d = lerp2([x, y], b, .97); S.to('tile').face([...a, z0], [...b, z0], [x, y, top]); wd.face([...c, z0 + .02], [...d, z0 + .02], [x, y, top - .2]); eaves.push([[...a, z0], [...b, z0]]); });
    for (const a of [20, 110]) tb.prism(sq([x, y], [Math.cos(a * g), Math.sin(a * g)], 5, .16), FL + 2.3, FL + 2.46); tb.prism(ring(x, y, .08, 8), FL + 2.4, top - .2); tb.prism(ring(x, y, .05, 6), top - .3, top + 1.6); S.to('dark').face([x, y, top + 1.5], [x + .9, y + .35, top + 1.25], [x, y, top + .95]);
    // vindeltrappen: fuld bredde op til 4,9 m, derefter smal, så der bliver gulv rundt om trappehullet
    floor(st, ring(x, y, 1.9), .03, .1); const A0 = 173, n = 36, da = 25, dz = FL / n; st.prism(ring(x, y, .16, 12), 0, FL + 1.05); solids.castle.push({ q: ring(x, y, .16, 8), z0: 0, z1: FL + 1.05 });
    for (let i = 0; i < n; i++) { const a = A0 + i * da, z = (i + 1) * dz, r = z > 4.95 ? RT : 1.87, q = [p(a, .1), p(a, r), p(a + da / 2, r), p(a + da + 1, r), p(a + da + 1, .1)], fyld = z < 2.05; st.prism(q, fyld ? 0 : z - dz - .06, z); if (fyld) solids.castle.push({ q: ccw(q), z0: 0, z1: z });
      floors.push({ q: ccw(q), h: (u, v) => { let t = Math.atan2(v - y, u - x) / g - a; t = ((t + 180) % 360 + 360) % 360 - 180; return i * dz + dz * Math.max(0, Math.min(1, t / da)) + .03; } });
      if (r === RT && i < n - 1) for (const [k, l] of [[a, a + da / 2], [a + da / 2, a + da]]) { const w = seg(k, l, RT - .05, RT); solids.castle.push({ q: ccw(w), z0: z - .1, z1: z + .9 }); } if (r === RT) { const c = p(a + da / 2, RT - .04); tb.prism(ring(...c, .025, 5), z - .1, z + .95); if (i < n - 1) { const h = (k, zz) => [...p(k, RT - .04), zz]; for (const o of [.45, .9]) tb.face(h(a + da / 2, z + o), h(a + da * 1.5, z + dz + o), h(a + da * 1.5, z + dz + o + .07), h(a + da / 2, z + o + .07)); } } }
    // gulvet: en ring om hullet og en kile, hvor trappen munder ud
    const hul = 61, ud = A0 + n * da - 720; for (let i = 0; i < 36; i++) floor(wd, seg(i * 10, i * 10 + 10, RT, R2 + .02), FL, .22); for (let a = ud; a < hul + 360 - .1; a += 17) floor(wd, [p(a, .05), p(a, RT), p(a + 17, RT), p(a + 17, .05)], FL, .22);
    const vaern = (a, b) => { const u = unit(sub(b, a)), m = [-u[1] * .03, u[0] * .03], q = [add(a, m), add(b, m), add(b, m, -1), add(a, m, -1)]; for (const o of [.5, .92]) tb.prism(q, FL + o, FL + o + .08); tb.prism(ring(...a, .035, 6), FL - .1, FL + 1); tb.prism(ring(...b, .035, 6), FL - .1, FL + 1); solids.castle.push({ q: ccw(q), z0: FL - .1, z1: FL + 1 }); };
    for (let a = hul; a < ud - .1; a += 29.2) vaern(p(a, RT), p(Math.min(ud, a + 29.2), RT)); vaern(p(hul, .16), p(hul, RT)); }

  // smedjens esse i forgården
  box(b2, 465, 1328, 490, 1360, 0, .8); fire(477, 1344, .8, .35, 7);
  const g = S.group(mats), t = T.group(mats), court = new Set3(); court.to('court').poly(EDGE, 0, SKAKT); court.to('court').hul(inset(G, .4)); nedIRampe(court.to('court'));
  return { body: g, tower: t, skriver: Y.group(mats), yard: court.group(mats) };
}

// ---------- rum ----------
const X4 = (x0, y0, x1, y1) => pt(rect(x0, y0, x1, y1));
export const SMEDJE = [[-36.1, -18.75], [-29.8, -18.75], [-29.8, -12.85], [-36.1, -12.85]];      // smedjens grundflade i meter, lagt om essen på planen
export const ROOMS = [
  { name: 'Smedjen', chip: 1, q: SMEDJE, liv: true, z: 0, at: [505, 1341], look: [477, 1340, .9], text: 'Essen er vist på planen. Huset er bygget efter tegningen i Skalk: bindingsværk med stråtag.' },
  { name: 'Den store sal', chip: 1, q: X4(1087, 370, 1225, 610), z: UP, at: [1160, 585], look: [1154, 395, UP + 1.6], text: 'Borgens festsal i østfløjens overetage. Rummet nævnes i en synsforretning, men møblerne er gæt.' },
  { name: 'Parises Kammer', chip: 0, q: X4(1087, 610, 1228, 752), z: UP, at: [1130, 700], text: 'Kammeret nævnes i kilderne. Navnet kan skyldes vægtæpper med prins Paris. Placeringen er et gæt.' },
  { name: 'Kammer', chip: 0, q: X4(1090, 752, 1234, 850), z: UP, at: [1150, 830], text: 'Et kammer ved kapellet. Indretningen er et gæt.' },
  { name: 'Kapellet', chip: 1, q: X4(1090, 850, 1240, 1005), z: UP, at: [1112, 930], look: [1230, 935, UP + 1.4], text: 'Borgens kapel lå i enden mod tårnet. Alter og bænke er gæt.' },
  { name: 'Sakristiet', chip: 0, q: X4(1090, 1005, 1240, 1052), z: UP, at: [1118, 1024], look: [1185, 1036, UP + 1], text: 'Et lille kammer ved kapellet til messeklæder og kalk, med ild til præsten. Kilderne nævner et kammer her, men brugen er et gæt.' },
  { name: 'Østfløjens kælderrum', chip: 0, q: X4(1087, 370, 1228, 735), z: 0, at: [1150, 670], text: 'Døren fra gården er vist på planen. Trappen op ligger i hulrummet mellem to mure, og det er et gæt.' },
  { name: 'Bøssekælderen', chip: 1, q: X4(1090, 756, 1240, 1052), z: 0, at: [1120, 883], look: [1200, 960, 1.2], text: 'Døren fra gården og de murede piller er vist på planen. Kilderne nævner bøssekælder og krudthus her nær tårnet.' },
  { name: 'Svendekælderen', chip: 1, q: X4(636, 1035, 795, 1166), z: 0, at: [655, 1066], look: [760, 1075, 1.1], text: 'Folkestuen under fruerstuen. Døren fra gården er vist på planen.' },
  { name: 'Brøndkælderen', chip: 1, q: X4(488, 1050, 630, 1176), z: 0, at: [600, 1090], look: [505, 1140, .6], text: 'Brønden og døren fra gården er vist på planen. Den ene plan kalder brønden et vandreservoir.' },
  { name: 'Forrådsrum', chip: 0, q: X4(394, 1060, 482, 1180), z: 0, at: [440, 1135], text: 'Rummet havde en dør til forgården, som blev muret til. Åbningen til brøndkælderen er et gæt.' },
  { name: 'Lensmandens stue', chip: 1, q: X4(630, 1030, 800, 1168), z: 3.7, at: [655, 1125], look: [760, 1066, 4.7], text: 'Lensmandens stue lå på 1. sal i fruerstuefløjen. Trappe og møbler er gæt.' },
  { name: 'Fruerstuen', chip: 0, q: X4(484, 1040, 630, 1178), z: 3.7, at: [570, 1125], look: [625, 1112, 4.6], text: 'Herskabets bolig. Der var adgang til en "hemmelighed", et lokum med skakt mod forgården.' },
  { name: 'Hemmeligheden', chip: 0, q: X4(474, 1178, 505, 1226), z: 3.7, at: [492, 1198], text: 'Lokummets skakt er vist på planen.' },
  { name: 'Kammer', chip: 0, q: X4(394, 1050, 484, 1180), z: 3.7, at: [440, 1130], text: 'Et kammer for enden af fløjen. Indretningen er et gæt.' },
  { name: 'Køkkenet', chip: 1, q: X4(255, 733, 398, 1190), z: 0, at: [355, 930], look: [300, 860, 1.4], text: 'Stegers og bryggers. Ildsted, skillemur og stolper er vist på planen. Planen viser ingen dør, så indgangen er et gæt.' },
  { name: 'Bageriet', chip: 0, q: X4(255, 645, 380, 733), z: 0, at: [345, 705], look: [306, 681, 1.1], text: 'Kilderne nævner et bagers i køkkenfløjen. Ovnen og placeringen er gæt.' },
  { name: 'Køkkenfolkenes kammer', chip: 0, q: X4(255, 645, 385, 836), z: KL, at: [340, 800], look: [285, 735, KL + .6], text: 'Sengepladser til køkkenfolkene. Skorstenene fra ovn og ildsted holdt rummet lunt. Overetagen er et gæt.' },
  { name: 'Kornloftet', chip: 0, q: X4(255, 836, 398, 1190), z: KL, at: [352, 1060], look: [300, 930, KL + .8], text: 'Korn, malt og mel lå tørt over bryggerset. Planens stolper kan have båret loftet, men etagen er et gæt.' },
  { name: 'Skriverstuen', chip: 1, q: X4(631, 290, 730, 372), z: 0, at: [642, 355], look: [712, 322, .9], text: 'Her blev lenet administreret. Bygningen er fra borgens seneste tid. Ildstedet er vist på planen, døren er et gæt.' },
  { name: 'Skriverstuens gang', chip: 0, q: X4(553, 290, 631, 396), z: 0, at: [580, 360], text: 'Skillemurene er vist på planen. Døre og trappe er gæt.' },
  { name: 'Skriverstuens loft', chip: 0, q: X4(553, 290, 731, 396), z: 3.1, at: [660, 350], text: 'Overetagen er et gæt.' },
  { name: 'Småhusene', chip: 1, q: X4(262, 318, 553, 608), z: 0, at: [350, 385], look: [500, 365, 1.2], text: 'Et hus og et bindingsværkshus mod vest. Åbningen i hjørnet og stolpestenene er vist på planen. Brugen er ukendt.' },
  { name: 'Porttårnets vagtrum', chip: 1, m: [.38, .92, .13, .91], z: GZ, st: [.6, .35], text: 'Rummet ved siden af gennemkørslen, med åbninger som på planen. Trappen er et gæt.' },
  { name: 'Portkammeret', chip: 0, m: [.05, .95, .05, .95], z: 4.55 + GZ, st: [.4, .5], text: 'Rummet over porten. Hele etagen er et gæt.' },
  { name: 'Det runde tårn', chip: 1, q: ring(...P(...PLAN.round), 1.9), z: 0, at: [1290, 1269], look: [1284, 1292, 1.2], text: 'Hjørnetårnet med dør fra forgården, som på planen. Vindeltrappen op til etagen under taget er et gæt.' },
  { name: 'Det runde tårn, øverst', chip: 0, q: ring(...P(...PLAN.round), 2.3), z: RUNDT, at: [1326, 1273], look: [1303, 1310, RUNDT + 1.3], text: 'Vagtpost under kegletaget. Åbningerne hele vejen rundt følger bogens skitse. Etagen er et gæt.' },
  { name: 'Hjørnetårnet', chip: 1, q: insets(pt(PLAN.north), [2, 2.2, 1.1, 1.1]), z: 0, at: [1165, 300], look: [1215, 270, 1.6], text: 'Tårnet mod nord. Planen viser resterne, og tegningen i bogen viser det med brystværn. Trapperne op til vægtergangen er gæt.' },
  { name: 'Hjørnetårnet, 1. etage', chip: 0, q: insets(pt(PLAN.north), [2, 2.2, 1.1, 1.1]), z: 3.75, at: [1165, 300], text: 'Etagen er et gæt.' },
  { name: 'Hjørnetårnet, vagtrum', chip: 0, q: insets(pt(PLAN.north), [.9, .9, 1.1, 1.1]), z: 7.5, at: [1162, 262], text: 'Herfra er der dør ud til den overdækkede vægtergang.' },
  { name: 'Tårnets underetage', chip: 0, q: pt([[915, 1068], [1015, 1048], [1032, 1142], [938, 1160]]), z: KLD, at: [968, 1100], look: [985, 1062, KLD + 1.5], text: 'Bunden af tårnet. Gulvet er det øverste lag af fundamentets kampesten. Dybden, trappen og tønderne er gæt.' },
  { name: 'Tårnets øvre kælder', chip: 0, q: pt([[915, 1068], [1015, 1048], [1032, 1142], [938, 1160]]), z: 0, at: [968, 1100], look: [1000, 1062, 1.6], text: 'Planen viser smalle lysåbninger, men ingen dør. Man må være kommet ned oppefra.' },
  { name: 'Hovedtårnet, 1. etage', chip: 1, q: pt([[915, 1068], [1015, 1048], [1032, 1142], [938, 1160]]), z: UP, at: [985, 1095], look: [955, 1150, UP + 2], text: 'Indgangen lå i 1. sals højde og kom fra fruerstuen. Tårnet havde tre etager over en høj kælder.' },
  { name: 'Hovedtårnet, 2. etage', chip: 0, q: pt([[915, 1068], [1015, 1048], [1032, 1142], [938, 1160]]), z: ETAGER[0], at: [985, 1095], text: 'Etagen er kendt fra bjælkehuller i ruinen, men højden er et gæt.' },
  { name: 'Hovedtårnet, 3. etage', chip: 0, q: pt([[915, 1068], [1015, 1048], [1032, 1142], [938, 1160]]), z: ETAGER[1], at: [985, 1095], text: 'Øverste etage. Loftet var en hvælving, som kunne bære taget og måske kastemaskiner. Hvælvingens form er et gæt.' },
].map(r => ({ ...r, ...(r.name.startsWith('Skriverstue') ? { aar: 1500 } : {}), q: r.q ?? [gp(r.m[0], r.m[2]), gp(r.m[1], r.m[2]), gp(r.m[1], r.m[3]), gp(r.m[0], r.m[3])], pos: r.st ? gp(...r.st) : P(...r.at), aim: r.look ? [...P(r.look[0], r.look[1]), r.look[2]] : null }));

// ---------- broen ----------
// alt på broen følger vejens hældning
const skraa = (S, f) => { for (const k in S.b) { const q = S.b[k].p; for (let j = 0; j < q.length; j += 3) q[j + 1] += f(Math.max(-9.6, lateral(q[j], -q[j + 2])[1])); } };
export function buildBridge(mats) {
  const nb = solids.both.length;
  const S = new Set3(), at = (l, t) => add(add(gateMid, gateU, l), gateN, t), bx = (l0, l1, t0, t1) => [at(l0, t0), at(l1, t0), at(l1, t1), at(l0, t1)];
  const D = 4.7, W = 2.3, p = (l, t, z) => [...at(l, t), z], B = S.to('brick'); S.to('stone').prism(bx(-W, W, -11, -.02), -.55, .05); S.to('stone').prism(bx(-W, W, D, BRIDGE), -.12, .05);
  // murværket: tre spidse buer mellem piller, som på tegningerne
  const ribs = [[D, D + 1.4], [D + 5.1, D + 6.4], [D + 10, D + 11.3], [D + 14.6, BRIDGE]]; for (const [a, b] of ribs) B.prism(bx(-W, W, a, b), -9, -1.1); for (let k = 0; k < 3; k++) { const t0 = ribs[k][1], t1 = ribs[k + 1][0], c = (t0 + t1) / 2, R = (t1 - t0) / 2, hi = -.95, lo = [-4.4, -4.1, -3.2][k], N = 12, y = t => lo + (hi - lo) * Math.pow(1 - Math.abs((t - c) / R) ** 1.8, .7); for (let i = 0; i < N; i++) { const a = t0 + (t1 - t0) * i / N, b = t0 + (t1 - t0) * (i + 1) / N; B.one(p(-W, b, y(b)), p(-W, a, y(a)), p(-W, a, -.1), p(-W, b, -.1)); B.one(p(W, a, y(a)), p(W, b, y(b)), p(W, b, -.1), p(W, a, -.1)); B.face(p(-W, a, y(a)), p(W, a, y(a)), p(W, b, y(b)), p(-W, b, y(b))); } } for (const [a, b] of ribs) B.prism(bx(-W, W, a, b), -1.1, -.1);
  for (const s of [-1, 1]) { const q = bx(s * W, s * 1.88, D, BRIDGE); B.prism(q, -.1, .95); S.to('stone').prism(bx(s * (W + .05), s * 1.83, D - .03, BRIDGE + .03), .95, 1.05); B.prism(bx(s * (W + .08), s * 1.8, BRIDGE - .7, BRIDGE), -.1, 1.25); S.to('stone').prism(bx(s * (W + .14), s * 1.74, BRIDGE - .76, BRIDGE + .06), 1.25, 1.37); solids.both.push({ q: ccw(bx(s * W, s * 1.9, .1, BRIDGE)), z0: -1, z1: .95 }); }
  // vindebroen: planker på bjælker, hængslet ved porten, med kæder op til nichen
  { const w = 1.72, N = 21; for (let i = 0; i < N; i++) { const a = .02 + i * D / N; S.to('wood').prism(bx(-w, w, a + .008, a + D / N - .008), -.02, .05); } for (const l of [-1.5, -.5, .5, 1.5]) S.to('timber').prism(bx(l - .1, l + .1, 0, D + .12), -.24, -.02); S.to('timber').prism(bx(-w, w, D - .3, D - .1), -.4, -.24);
    for (const s of [-1, 1]) { const a = p(s * 1.62, D - .25, .05), b = p(s * 1.72, .06, 4.62), n = 22, c = f => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * f - (k === 2 ? .3 * Math.sin(f * 3.1416) : 0)); for (let i = 0; i < n; i++) { const e = c(i / n), g = c((i + 1.12) / n), r = i % 2 ? [gateU[0] * .035, gateU[1] * .035, 0] : [0, 0, .035]; S.to('dark').face(e.map((v, k) => v - r[k]), g.map((v, k) => v - r[k]), g.map((v, k) => v + r[k]), e.map((v, k) => v + r[k])); } S.to('dark').prism(bx(s * 1.62 - .07, s * 1.62 + .07, D - .32, D - .18), .05, .12); } }
  skraa(S, rampe); for (const k of solids.both.slice(nb)) { k.z0 += GZ - 1.5; k.z1 += GZ; }
  for (let i = 0; i < 4; i++) S.to('court').one(...[[-1.9, 0], [-1.9, 1], [1.9, 1], [1.9, 0]].map(([l, k]) => { const p = at(l, BRIDGE - .4 + (i + k) * 1.6); return [...p, terrain(...p) + .09]; }));
  return S.group(mats);
}

// ---------- adgangen i dag: pigstensdæmning over graven og en kort træbro uden rækværk (efter foto) ----------
export function buildBridgeNow(mats) {
  const S = new Set3(), at = (l, t) => add(add(gateMid, gateU, l), gateN, t), up = (B, l0, l1, t0, t1, z) => B.one([...at(l0, t0), z(l0, t0)], [...at(l0, t1), z(l0, t1)], [...at(l1, t1), z(l1, t1)], [...at(l1, t0), z(l1, t0)]), mid0 = .2, half = 1.5, N = 29, r = rnd(41);
  for (let i = 0; i < N; i++) { const w = (DECK + .5) / N, t = -.25 + i * w, z = .09 + r() * .012, e = r() * .05, q = [at(mid0 - half - e, t + .007), at(mid0 + half + r() * .05, t + .007), at(mid0 + half + r() * .05, t + w - .007), at(mid0 - half - e, t + w - .007)]; S.to('planke').prism(q, z - .06, z); }
  for (const l of [-1.25, 0, 1.25]) S.to('timber').prism([at(mid0 + l - .11, -.2), at(mid0 + l + .11, -.2), at(mid0 + l + .11, DECK + .2), at(mid0 + l - .11, DECK + .2)], -.24, .02);
  const c = () => 0, w = t => 2.75 - .4 * sm(BRIDGE - 4, BRIDGE + 5, t), base = (l, t) => { const k = sm(BRIDGE - 6, BRIDGE + 1, t), p = at(l, t); return .02 * (1 - k) + k * (terrain(...p) + .10 - rampeNu(t)); };
  const road = (l, t) => { const p = at(l, t), f = (l - c(t)) / w(t); return base(l, t) + .13 * (1 - f * f) - .05 + noise(p[0] * 1.7, p[1] * 1.7, 12) * .035 + noise(p[0] * 4.3, p[1] * 4.3, 13) * .018; };
  for (let t = DECK; t < BRIDGE + 5.5; t += t < 40 ? .5 : 1.5) { const d = t < 40 ? .5 : 1.5, m = 11; for (let k = 0; k < m; k++) { const l = (q, i) => c(q) + (i / m * 2 - 1) * w(q), v = (q, i) => [...at(l(q, i), q), road(l(q, i), q)]; S.to('vej').one(v(t, k), v(t + d, k), v(t + d, k + 1), v(t, k + 1)); } }
  // dæmningens græsskråninger
  const bank = (s, k, t) => { const l = s * (w(t) - .1 + k * 9.5), p = at(l, t); return [...p, -.06 - 3.9 * (k < 1 ? k * (.75 + .25 * k) : 1) + noise(p[0] * .35, p[1] * .35, 15) * .5 * Math.min(1, k * 3)]; };
  for (const s of [-1, 1]) for (let t = DECK; t < BRIDGE + 5; t += 1.2) for (let k = 0; k < 7; k++) { const a = bank(s, k / 7, t), b = bank(s, (k + 1) / 7, t), d = bank(s, k / 7, t + 1.2), e = bank(s, (k + 1) / 7, t + 1.2); s > 0 ? S.to('grassBaked').one(a, d, e, b) : S.to('grassBaked').one(b, e, d, a); }
  { const e = k => bank(-1, k, DECK), f = k => bank(1, k, DECK); for (let k = 0; k < 7; k++) S.to('stone').face(e((k + 1) / 7), e(k / 7), f(k / 7), f((k + 1) / 7)); }        // dæmningens ende ind mod porten
  skraa(S, rampeNu);
  // mindestenen over C.M. Smidt foran ruinen, muret af munkesten. Formen er skønnet
  { const c = at(9.5, BRIDGE + 5), Z = terrain(...c), b = (w, d, z0, z1, m) => S.to(m).prism([at(9.5 - w, BRIDGE + 5 - d), at(9.5 + w, BRIDGE + 5 - d), at(9.5 + w, BRIDGE + 5 + d), at(9.5 - w, BRIDGE + 5 + d)], Z + z0, Z + z1); b(.75, .45, -.4, .22, 'stone'); b(.55, .3, .22, 1.35, 'brick2'); b(.63, .37, 1.35, 1.45, 'stone'); S.to('lime').prism([at(9.15, BRIDGE + 5.29), at(9.85, BRIDGE + 5.29), at(9.85, BRIDGE + 5.33), at(9.15, BRIDGE + 5.33)], Z + .65, Z + 1.1); }
  { const c = ENU(46, 6), Z = terrain(...c); for (let k = 0; k < 11; k++) { const a = k * .57 + .2, r0 = 1.35 + noise(k, 2, 3) * .15, p = [c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0], s = .2 + .1 * noise(k, 7, 3); S.to('stone').prism([[p[0] - s, p[1] - s * .8], [p[0] + s, p[1] - s], [p[0] + s * .8, p[1] + s], [p[0] - s, p[1] + s * .8]], Z - .3, Z + .14 + .06 * noise(k, 1, 1)); } }
  // pigstensstien gennem porten og ind i forgården
  for (let t = -.3; t > -17; t -= .5) { const g = q => mid0 + svingUd(q), v = (e, q) => { const l = g(q) + e * .75 + noise(q, e + 3, 3) * .12; return [...at(l, q), korridor(l, Math.min(q, -9.1)) + (q > -9.1 ? rampe(q) - korridor(l, -9.1) : 0) + .045 + noise(l * 3, q * 3, 6) * .02]; }; S.to('vej').one(v(-1, t - .5), v(-1, t), v(1, t), v(1, t - .5)); }
  return S.group(mats);
}

// ---------- ruinen i dag (højder skønnet efter fotos) ----------
export function buildRuin(mats) {
  const S = new Set3();
  const rubble = (q, zf, m, step, z0 = -1.6) => {
    const [a, b, c, d] = area(q) > 0 ? q : [q[1], q[0], q[3], q[2]], nu = Math.max(2, Math.round(len(sub(b, a)) / step)), nv = Math.max(2, Math.round(len(sub(d, a)) / step)), B = S.to(m), v = [];
    for (let j = 0; j <= nv; j++) { v.push([]); for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv, p = [0, 1].map(k => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t); v[j].push([...p, zf(p[0], p[1])]); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) B.one(v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i]);
    const w = (p, r) => B.one([p[0], p[1], z0], [r[0], r[1], z0], r, p);
    for (let i = 0; i < nu; i++) { w(v[0][i], v[0][i + 1]); w(v[nv][i + 1], v[nv][i]); } for (let j = 0; j < nv; j++) { w(v[j + 1][0], v[j][0]); w(v[j][nu], v[j + 1][nu]); }
  };
  const top = h => (x, y) => h + noise(x * .15, y * .15, 7) * .4 + noise(x * .9, y * .9, 8) * .25 + noise(x * 2.6, y * 2.6, 9) * .15;
  const tq = ccw(pt(PLAN.tower)), ti = inset(tq, 3);
  const tz = (x, y) => { let h = H.ruinTower + noise(x * .2, y * .2, 2) * 1.1 + noise(x * .8, y * .8, 3) * .6 + noise(x * 2.3, y * 2.3, 4) * .25; const g = Math.atan2(y, x); for (const [c, w, d] of [[-1.25, .17, 3.4], [1.9, .2, 3], [.35, .13, 2.4], [2.75, .12, 3.2]]) h -= d * Math.exp(-(((g - c) / w) ** 2)); return h; };
  // tårnet: glat murværk med åbninger forneden, brudt krone foroven. Indvendig er skakten åben fra kampestensgulvet til himlen
  { const q = pt(PLAN.tower), I = insets(q, [3, 3, 3, 3]), f = quadAt(I), n = [solids.castle.length, floors.length], c = [[955, 1018], [1064, 1085], [990, 1191], [884, 1120]], Z = 5.9;
    quadWalls(S.to('ruin'), q, I, KLD - .6, Z, c.map((p, k) => [win(...p, .42, 1.5, 1.2), win(...p, .69, UP + 1.1, 1.95), ...(k === 0 ? [{ p: P0(p, q, 2.1), w: .95, z0: .02, z1: 1.8, arch: false, blind: true }] : [])]));
    solids.castle.length = n[0]; floors.length = n[1]; tq.forEach((a, i) => rubble([a, tq[(i + 1) % 4], ti[(i + 1) % 4], ti[i]], tz, 'ruin', .4, Z)); kampegulv(S.to('stone'), I, KLD); { const r = rnd(23); for (let k = 0; k < 26; k++) { const p = f(.06 + r() * .88, r() < .6 ? .05 + r() * .12 : .06 + r() * .88), R = .1 + r() * .17; S.to(k % 3 ? 'stone' : 'ruin').prism(ring(...p, R, 6), KLD - .1, KLD + R * .9); } }
    // kampestenssylden, den lyse fuge efter en vinterpause og hullerne efter bjælkelagene
    I.forEach((a, i) => { const b = I[(i + 1) % 4], u = unit(sub(b, a)), m = [u[1], -u[0]], L = len(sub(b, a)); for (let j = 0, x = 0; x < L - .1; j++) { const w = Math.min(L - x, .5 + .35 * Math.abs(noise(j * 1.7, i * 9, 3))), h = .55 + .3 * noise(j * 2.3, i * 7, 4); S.to('stone').prism([add(a, u, x + .02), add(a, u, x + w - .02), add(add(a, u, x + w - .05), m, .1), add(add(a, u, x + .05), m, .1)], KLD - .1, KLD + h); x += w; }
      const lag = i % 2 ? [] : [-.25, UP - .25]; for (const z of lag) for (let k = 0; k < 6; k++) { const x = (k + .5) / 6 * L; if (z > 0 && k > 1 && k < 4) continue; S.to('dark').one([...add(add(a, u, x + .15), m, .012), z - .3], [...add(add(a, u, x - .15), m, .012), z - .3], [...add(add(a, u, x - .15), m, .012), z], [...add(add(a, u, x + .15), m, .012), z]); } });
    q.forEach((a, i) => { const b = q[(i + 1) % 4], u = unit(sub(b, a)), m = [-u[1], u[0]], L = len(sub(b, a)); S.to('lime').one([...add(a, m, .012), 4.25], [...add(b, m, .012), 4.25], [...add(b, m, .012), 4.31], [...add(a, m, .012), 4.31]); });
    // trappen fra 2016: stål beklædt med træ, tre løb og fire reposer. Løbenes plads er gæt
    const W = S.to('planke'), D = S.to('dark'), rep = (s0, s1, t0, t1, z) => { const q = [f(s0, t0), f(s1, t0), f(s1, t1), f(s0, t1)]; W.prism(q, z - .07, z); D.prism(q, z - .24, z - .07); }, rail = (a, b, z0, z1) => { const u = unit(sub(b, a)), m = [-u[1] * .025, u[0] * .025], L = len(sub(b, a)), k = Math.max(1, Math.round(L / .95)); for (let i = 0; i <= k; i++) { const p = lerp2(a, b, i / k), z = z0 + (z1 - z0) * i / k; D.prism(ring(...p, .022, 5), z - .1, z + 1.05); } const h = (o, w) => W.face([...add(a, m, w), z0 + o], [...add(b, m, w), z1 + o], [...add(b, m, w), z1 + o + .09], [...add(a, m, w), z0 + o + .09]); h(1, 1); h(1, -1); W.face([...add(a, m), z0 + 1.09], [...add(b, m), z1 + 1.09], [...add(b, m, -1), z1 + 1.09], [...add(a, m, -1), z0 + 1.09]); }, loeb = (a, b, z0, z1) => { const d = sub(b, a), L = len(d), u = unit(d), k = Math.round((z1 - z0) / .18), N = [-u[1] * .45, u[0] * .45]; for (let i = 0; i < k; i++) { const p = add(a, u, i * L / k), g = add(a, u, (i + 1) * L / k + .03), z = z0 + (i + 1) * (z1 - z0) / k; W.prism([add(p, N, -1), add(g, N, -1), add(g, N), add(p, N)], z - .06, z - .005); } for (const e of [-1, 1]) { const A = add(a, N, e), B = add(b, N, e); D.face([...A, z0 - .3], [...B, z1 - .3], [...B, z1 - .02], [...A, z0 - .02]); rail(A, B, z0, z1); } };
    const y = [.05, 3.35, 6.65, 10]; rep(.03, .97, .02, .19, y[0]); loeb(f(.9, .19), f(.9, .82), y[0], y[1]); rep(.8, .98, .82, .98, y[1]); rep(.62, .8, .82, .98, y[1]); loeb(f(.62, .9), f(.2, .9), y[1], y[2] - 1.1); rep(.02, .2, .82, .98, y[2] - 1.1); loeb(f(.11, .82), f(.11, .2), y[2] - 1.1, y[3] - .9); rep(.02, .5, .02, .2, y[3] - .9);
    rail(f(.03, .19), f(.8, .19), y[0], y[0]); rail(f(.62, .82), f(.8, .82), y[1], y[1]); rail(f(.2, .2), f(.5, .2), y[3] - .9, y[3] - .9); rail(f(.5, .2), f(.5, .02), y[3] - .9, y[3] - .9);
    for (const [s, t, z] of [[.06, .17, y[0]], [.94, .17, y[0]], [.66, .85, y[1]], [.17, .85, y[2] - 1.1]]) D.prism(ring(...f(s, t), .05, 6), KLD, z - .2); D.prism(ring(...f(.47, .18), .05, 6), y[0], y[3] - 1.1); }
  PLAN.walls.forEach(([line, th], i) => strips(line, th).forEach(s => { rubble(s.quad, top([1.3, 1.5, 1, .9, 1.1, 1][i]), i < 2 ? 'ruin' : 'stone', .55); solids.ruin.push(ccw(s.quad)); }));
  const low = (a, b, t = 1.1, h = .55) => { a = P(...a); b = P(...b); const u = unit(sub(b, a)), n = [-u[1] * t, u[0] * t], q = [a, b, add(b, n), add(a, n)]; rubble(q, top(h), 'stone', .55); if (h > .9) solids.ruin.push(ccw(q)); };
  low([272, 1212], [828, 1172], 1.5, 1); low([390, 1068], [800, 1026]); low([620, 1050], [628, 1165]); low([1067, 358], [1085, 1062]); low([1083, 1085], [1262, 1062], 1.4, 1.2);
  // murrester, som planen viser, men som ingen kender brugen af: ved skriverstuen (11), Erik Menveds murstump mod nord, hjørnet i gården og stykket ved tårnet
  { const m = (q, h) => rubble(ccw(pt(q)), top(h), 'stone', .4); m([[738, 361], [820, 357], [824, 371], [742, 380]], .35); m([[939, 268], [971, 266], [973, 313], [942, 315]], .3); m([[1024, 619], [1050, 619], [1050, 627], [1024, 629]], .25); m([[1043, 627], [1050, 627], [1050, 637], [1043, 637]], .25); m([[1064, 1187], [1087, 1183], [1096, 1194], [1048, 1204]], .3); m([[1128, 247], [1141, 246], [1144, 352], [1131, 353]], .4); }
  for (const y of [610, 740, 850, 915]) low([1080, y], [1245, y - 6], .8, .3);
  const bi = (s, t) => add(add(G[3], sub(G[2], G[3]), s), sub(add(G[0], sub(G[1], G[0]), s), add(G[3], sub(G[2], G[3]), s)), t);
  const pm = maerk(S);
  // porttårnet: fronten står kun til jordhøjde, siderne stiger indad, bagmuren er lav med åbning til venstre
  const slope = (x, y) => { const t = dot(sub([x, y], gateMid), gateN) / -9.6; return .06 + 1.35 * sm(.12, .95, t) + noise(x * .9, y * .9, 8) * .16 + noise(x * 2.6, y * 2.6, 9) * .1; }, flat = (x, y) => .07 + Math.abs(noise(x * 2.4, y * 2.4, 4)) * .14;
  const gb = (a, b, c, d) => [bi(a, c), bi(b, c), bi(b, d), bi(a, d)], a0 = .10, a1 = .35;
  S.to('brick').prism(G, -9, -.03); for (const [q, f] of [[gb(0, .1, 0, 1), slope], [gb(.91, 1, 0, 1), slope], [gb(0, a0, 0, .07), flat], [gb(a1, 1, 0, .08), flat], [gb(.1, .16, .91, 1), top(.75)], [gb(.36, .91, .91, 1), top(.8)]]) { rubble(q, f, 'ruin', .4, -.5); if (f !== flat) solids.ruin.push(ccw(q)); }
  skub(pm, GZ); const grassy = new Set3(), gb0 = grassy.to('grassBaked'); gb0.poly(ccw(G), GZ); { const n = gb0.p.length; gb0.poly(EDGE, .01, SKAKT); gb0.hul(inset(G, .4), n); nedIRampe(gb0, n); }
  { const [x, y] = P(...PLAN.round); S.to('stone').prism(ring(x, y, 2.7), -5, .8); solids.ruin.push(ring(x, y, 2.7)); }
  const g = S.group(mats); g.add(...grassy.group(mats).children); return g;
}

// ---------- landskab ----------
export function buildLand(mats) {
  const g = new THREE.Group(), N = 300, R = 640, pos = [], uv = [], idx = [], ax = i => { const s = 2 * i / (N - 1) - 1; return R * Math.abs(s) ** 2.05 * Math.sign(s); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ax(i) - 12, y = ax(j) - 5, z = mainland(x, y) > SEA - 9 ? SEA - 9 : tid.aar !== 1313 && polyDist([x, y], EDGE) <= 0 && polyDist([x, y], ccw(G)) < 3 ? GZ - .5 : terrain(x, y) - (polyDist([x, y], EDGE) < -1.5 && Math.hypot(x, y) > 11 ? .3 : 0); pos.push(x, z, -y); uv.push(x, y); if (i < N - 1 && j < N - 1) { const k = j * N + i; idx.push(k, k + 1, k + N + 1, k, k + N + 1, k + N); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx.filter((_, i) => { const t = i - i % 3; return pos[idx[t] * 3 + 1] > SEA - 6 || pos[idx[t + 1] * 3 + 1] > SEA - 6 || pos[idx[t + 2] * 3 + 1] > SEA - 6; })); geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, mats.grass); land.receiveShadow = true; land.userData.mat = 'grass'; g.add(land);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(6800, 96), mats.sea); sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.userData.mat = 'sea'; g.add(sea);
  const strip = (rows, name) => { const p = [], u = [], q = [], w = rows[0].length; rows.forEach((row, i) => row.forEach((v, k) => { p.push(v[0], v[2], -v[1]); u.push(v[3], v[4]); if (i && k) { const a = (i - 1) * w + k - 1; q.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } })); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setIndex(q); G.computeVertexNormals(); const m = new THREE.Mesh(G, mats[name]); m.userData.mat = name; m.receiveShadow = true; g.add(m); };
  const side = (r, l) => [r.p[0] + r.u[1] * l, r.p[1] - r.u[0] * l], row = (r, ls, z) => ls.map(l => { const p = side(r, l); return [...p, z(r, l, p), l, r.s]; }), tail = road;
  strip(tail.map(r => row(r, [-2.4, -1.6, -.8, 0, .8, 1.6, 2.4], (r, l, p) => r.z + .11 * (1 - (l / 2.4) ** 2) + noise(p[0] * .8, p[1] * .8, 12) * .05)), 'landevej');
  // dæmningens skuldre: græs øverst, sten ned mod vandet
  for (const e of [-1, 1]) { const f = [2.3, 3.4, 4.8, 6.2, 8, 10.5].map(v => v * e), ls = e > 0 ? f : [...f].reverse(); strip(tail.map(r => row(r, ls, (r, l, p) => { const a = Math.abs(l), k = base(...p); return a < 2.5 ? r.z + .02 : Math.max(k < SEA ? -99 : k - .25, r.z - .1 - (a - 2.3) * .14 - Math.max(0, a - 5) * .55 + noise(p[0] * .4, p[1] * .4, 14) * .22); })), 'grass'); }
  if (nyere()) for (const q of PONDS) { const c = [0, 1].map(k => q.reduce((s, a) => s + a[k], 0) / q.length), o = q.map(a => add(c, sub(a, c), 1.03)), G = new THREE.ShapeGeometry(new THREE.Shape(o.map(a => new THREE.Vector2(a[0], a[1])))); G.rotateX(-Math.PI / 2); const m = new THREE.Mesh(G, mats.sea); m.position.y = POND; m.userData.mat = 'sea'; g.add(m); }
  if (tid.aar === 2026) for (const [e, n, a, b, v, d] of [[23.5, 81, 14, 6, -.2, .16], [335, -28, 8, 22, .12, .12], [355, -89, 8, 24, .1, .12]]) {      // de tre små vandhuller, som kortet viser i dag
    const o = Array.from({ length: 28 }, (_, i) => { const t = i / 28 * 6.283, k = 1 + .13 * noise(Math.cos(t) * 1.7 + e, Math.sin(t) * 1.7, 5), x = Math.cos(t) * a * k, y = Math.sin(t) * b * k; return ENU(e + x * Math.cos(v) - y * Math.sin(v), n + x * Math.sin(v) + y * Math.cos(v)); }), G = new THREE.ShapeGeometry(new THREE.Shape(o.map(p => new THREE.Vector2(p[0], p[1])))); G.rotateX(-Math.PI / 2); const m = new THREE.Mesh(G, mats.sea); m.position.y = o.map(p => terrain(...p)).sort((a, b) => a - b)[14] + d; m.userData.mat = 'sea'; g.add(m); }
  farLand(g, mats); painted(g, mats);
  const r = rnd(77), ball = new THREE.IcosahedronGeometry(1, 2); { const p = ball.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .25 * noise(p.getX(i) * 2.1 + 5, p.getY(i) * 2.1 + p.getZ(i) * 1.7, 3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } ball.computeVertexNormals(); }
  { const isl = REGION.island, st = []; for (let i = 0; i < isl.length; i++) { const a = isl[i], b = isl[(i + 1) % isl.length], L = len(sub(b, a)), vest = Math.min(a[0], b[0]) < 60; for (let k = 0; k < L * (vest ? 2.6 : .5); k++) { const p = lerp2(a, b, r()), q = [p[0] + (r() - .5) * 8, p[1] + (r() - .5) * 8], z = terrain(...q); if (z < SEA - .5 || z > SEA + 1.8 || road.some(k => Math.hypot(k.p[0] - q[0], k.p[1] - q[1]) < 7)) continue; st.push([...q, z, .16 + r() ** 2 * .62]); } } const I = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mats.kampe, st.length), M4 = new THREE.Matrix4(); st.forEach(([x, y, z, s], i) => { M4.makeRotationY(i * 1.9).scale(new THREE.Vector3(s * 1.25, s * .72, s)).setPosition(x, z + s * .2, -y); I.setMatrixAt(i, M4); }); I.userData.mat = 'kampe'; I.frustumCulled = false; g.add(I); }
  const list = []; for (let i = 0; i < 260 && list.length < 110; i++) { const a = r() * 6.283, d = 40 + r() * 120, x = C0[0] + Math.cos(a) * d, y = C0[1] + Math.sin(a) * d, z = terrain(x, y), [l, t] = lateral(x, y); if (polyDist([x, y], EDGE) < 11 || (Math.abs(l) < 12 && t > 0) || road.some(k => Math.hypot(k.p[0] - x, k.p[1] - y) < 7) || z < SEA + 2 || boxDist(l, t + RS, RIDE.l0, RIDE.t0, RIDE.l1, RIDE.t1) < 4 || boxDist(...ladeInv(x, y), 250, 400, 1200, 1800) < 60 || len(sub([x, y], ENU(123, 36))) < 24 || len(sub([x, y], ENU(46, 6))) < 5 || VIEWPOINTS.some(v => Math.hypot(v.at[0] - x, v.at[1] - y) < 16 || segDist([x, y], v.at, lerp2(v.at, v.look, Math.min(1, 45 / Math.hypot(v.look[0] - v.at[0], v.look[1] - v.at[1])))) < 7)) continue; list.push([x, y, z, .6 + r() * 1.5]); }
  const inst = new THREE.InstancedMesh(ball, mats.bush, list.length), m = new THREE.Matrix4(); list.forEach(([x, y, z, s], i) => { m.makeRotationY(i * 2.4).scale(new THREE.Vector3(s * 1.2, s * .85, s * 1.1)).setPosition(x, z + s * .3, -y); inst.setMatrixAt(i, m); }); inst.castShadow = true; inst.userData.mat = 'bush'; g.add(inst);
  return g;
}

// fastlandet: kystlinje og skove fra kortet, højder skønnet
function farLand(g, mats) {
  const p = [], c = [], q = [], NX = 300, NY = 200, a = M(150, -230), col = new THREE.Color(), nx = i => -510 + 2640 * i / (NX - 1), ny = j => -320 + 2140 * j / (NY - 1), r = rnd(5), fields = ['#8b9a52', '#a8a45f', '#77904a', '#b9ab6a', '#93a65a', '#6f8a47', '#c0b272'], dark = ['#33482a', '#3c5230', '#2e4226', '#475a34'];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const [x, y] = M(nx(i), ny(j)), z = mainland(x, y), f = Math.max(...REGION.forests.map(k => -polyDist([x, y], k))), wood = z > SEA + .5 ? sm(0, 14, f) : 0, h = z + wood * (13 + noise(x * .03, y * .03, 41) * 4 + noise(x * .09, y * .09, 42) * 2.5);
    p.push(x, h, -y); const w = noise(x * .011, y * .011, 45) * 60, cx = Math.floor((x * .8 + y * .6 + w) / 210), cy = Math.floor((y * .8 - x * .6 + w) / 150); col.set(wood > .4 ? dark[((hash(i, j, 3) + 1) * 2) | 0] : z < SEA + .45 ? '#8f8a6e' : z < SEA + 2.4 ? '#77864f' : fields[Math.min(6, ((hash(cx, cy, 9) + 1) * 3.5) | 0)]); c.push(col.r, col.g, col.b);
    if (i < NX - 1 && j < NY - 1) { const k = j * NX + i; q.push(k, k + NX, k + NX + 1, k, k + NX + 1, k + 1); } }
  const under = k => p[k * 3 + 1] < SEA - 4, keep = []; for (let t = 0; t < q.length; t += 3) if (!(under(q[t]) && under(q[t + 1]) && under(q[t + 2]))) keep.push(q[t], q[t + 1], q[t + 2]);
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.setIndex(keep); G.computeVertexNormals(); const m = new THREE.Mesh(G, mats.fjern); m.userData.mat = 'fjern'; g.add(m);
  // træer i skovbrynet og spredt på markerne
  const one = [0, 1, 2].map(k => new THREE.PlaneGeometry(1, 1).translate(0, .5, 0).rotateY(k * Math.PI / 3)), tp = [], tu = [], tn = [], ti = []; one.forEach((o, k) => { tp.push(...o.attributes.position.array); tu.push(...o.attributes.uv.array); for (let i = 0; i < 4; i++) { const a = o.attributes.position; tn.push(a.getX(i) * .9, .75, a.getZ(i) * .9); } ti.push(...[...o.index.array].map(v => v + k * 4)); });
  const T = new THREE.BufferGeometry(); T.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); T.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); T.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3)); T.setIndex(ti);
  const list = [], put = (x, y, h) => { const z = mainland(x, y); if (z > SEA + 1) list.push([x, y, z, h]); };
  for (const f of REGION.forests) for (let i = 0; i < f.length; i++) { const A = f[i], B = f[(i + 1) % f.length], L = len(sub(B, A)), near = Math.min(len(A), len(B)) < 1900; if (!near) continue; const u = unit(sub(B, A)), n = [-u[1], u[0]]; for (let s = 0; s < L; s += 7 + r() * 5) put(...add(add(A, u, s), n, r() * 26 - 3), 13 + r() * 9); }
  for (let i = 0; i < 260; i++) { const [x, y] = M(860 + r() * 420, 480 + r() * 330); if (REGION.forests.every(f => polyDist([x, y], f) > 10) && road.every(k => Math.hypot(k.p[0] - x, k.p[1] - y) > 38)) put(x, y, 6 + r() * 9); }
  const I = new THREE.InstancedMesh(T, mats.trae, list.length), mt = new THREE.Matrix4(); list.sort((a, b) => hash(a[0] | 0, a[1] | 0, 7) - hash(b[0] | 0, b[1] | 0, 7)); list.forEach(([x, y, z, h], i) => { mt.makeRotationY(i * 1.7).scale(new THREE.Vector3(h * (.8 + (i % 5) * .07), h, h * (.8 + (i % 5) * .07))).setPosition(x, z - .4, -y); I.setMatrixAt(i, mt); }); I.frustumCulled = false; I.userData.mat = 'trae'; g.add(I);
}
// baggrundsmaleriet: de fjerne kyster malet på et bånd yderst i horisonten. Retninger efter kortet og egnens geografi, konturer skønnet
function painted(g, mats) {
  const R = 5600, top = 330, G = new THREE.CylinderGeometry(R, R, top, 128, 1, true); G.translate(0, SEA + top / 2 - 6, 0); const m = new THREE.Mesh(G, mats.panorama); m.rotation.y = 0; m.userData.mat = 'panorama'; m.renderOrder = -9; g.add(m);
}
// højden af landet i en retning (grader fra nord), i meter på båndet. [fra, til, højde, ujævnhed, dis]
export const HORIZON = [[330, 110, 78, 16, .60], [20, 75, 104, 14, .70], [92, 158, 116, 34, .62], [104, 146, 150, 40, .74], [150, 188, 50, 14, .80], [232, 300, 40, 10, .76], [262, 345, 62, 14, .66], [212, 240, 24, 5, .86]];

// ---------- omrids til indpasning på stedet: det, der står i dag ----------
export function buildOutline() {
  const p = [], line = (a, b) => { const A = V3(...a), B = V3(...b); p.push(A.x, A.y, A.z, B.x, B.y, B.z); }, loop = (q, z) => q.forEach((a, i) => line([...a, z], [...q[(i + 1) % q.length], z]));
  const t = pt(PLAN.tower); loop(t, 0); loop(t, H.ruinTower - .5); t.forEach(a => line([...a, 0], [...a, H.ruinTower - .5])); const n = p.length / 3;
  for (const [l] of PLAN.walls) { const q = pt(l); for (let i = 0; i < q.length - 1; i++) line([...q[i], 1], [...q[i + 1], 1]); }
  loop(pt(PLAN.gate), .05); loop(ring(...P(...PLAN.round), 2.7, 16), .8);
  const mk = (a, col, r) => {                              // tykke streger, så de kan ses i sollys
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(r, r, 1), new THREE.MeshBasicMaterial({ color: col, depthTest: false, transparent: true, toneMapped: false }), a.length / 6), o = new THREE.Object3D(), A = new THREE.Vector3(), B = new THREE.Vector3();
    for (let i = 0; i < a.length / 6; i++) { A.fromArray(a, i * 6); B.fromArray(a, i * 6 + 3); o.position.copy(A).add(B).multiplyScalar(.5); o.lookAt(B); o.scale.set(1, 1, A.distanceTo(B)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; return m;
  };
  const g = new THREE.Group(); g.add(mk(p.slice(n * 3), '#3fd0ff', .12), mk(p.slice(0, n * 3), '#ffd23f', .22)); return g;
}

// ---------- seks foreslåede udsigtspunkter ----------
const beforeDeck = add(add(gateMid, gateU, .2), gateN, DECK + 5);
export const VIEWPOINTS = [
  { alle: true, id: 'bro', n72: 'Broen', t72: 'Lige før broen. Alt, hvad der blev brudt ned, måtte ud gennem den samme port og over broen.', n13: 'Broen', t13: 'Lige før broen. Her er den gættet som en enkel træbro, og bag den ses palisaden, ringmuren og det firkantede tårn.', name: 'Broen', at: beforeDeck, look: [...add(add(beforeDeck, gateN, -20), gateU, 3.2), .6], text: 'Lige før broen mod hovedborgen. I dag en kort træbro. I 1400-tallet rejste porttårnet sig foran dig.', where: 'Stil dig midt på pigstensvejen, cirka 5 meter før træbroen.' },
  { alle: true, id: 'ridebane', n72: 'Ridebanen', t72: 'Vognene kører over den gamle ridebane og ned til havnen. Vejen syd om ladegården er sandsynligvis anlagt i 1672.', h72: rlane(24.5, 60), n13: 'Forborgen', t13: 'Den flade plads foran broen. Stenhuset og palisaden er fundet ved udgravning og er fra begyndelsen af 1300-tallet. Telte og byggematerialer er gæt.', h13: rlane(24.5, 60), name: 'Ridebanen', at: rlane(12, 34), home: rlane(40, 74), h14: rlane(24.5, 63), look: [-8, -30, 4], n14: 'Forborgen', t14: 'Den flade plads foran broen. Udgravninger har fundet palisade og rester af et stenhus. Husenes udseende er gæt.', text: 'Fladen var først borgens forborg. I begyndelsen af 1500-tallet blev den til ridebane med grus. Skranke, telte og ryttere er gæt.', where: 'Stil dig på kanten af ridebanen mod borgen.' },
  { alle: true, id: 'grav', n72: 'Østre grav', t72: 'Muren er brudt halvt ned. Den nederste del blev stående, og den ses endnu.', n13: 'Østre grav', t13: 'Ringmuren set udefra. Her er mindst 37 meter af den ældste mur fundet under den senere. Den lille dør er en udfaldsport.', name: 'Østre grav', at: P(1730, 620), look: [4, 2, 6], text: 'Østfløjen med den store sal, ringmuren og det runde hjørnetårn.', where: 'Stil dig på ydersiden af den østre voldgrav, midt for muren.' },
  { alle: true, id: 'forgaard', n72: 'Forgården', t72: 'Murene om forgården er brudt halvt ned. Vognene holder klar til næste læs.', n13: 'Pladsen foran porten', t13: 'Muren om forgården kom først senere. Her er pladsen lukket med en palisade, og det er gæt.', name: 'Forgården', at: P(420, 1390), home: [-29.5, -20], look: [1, -2, 8], text: 'Lige inden for porttårnet. Hovedtårnet vogter den smalle port til borggården.', where: 'Gå gennem porttårnet, og stil dig i venstre side af forgården.' },
  { alle: true, id: 'gaard', n72: 'Borggården', t72: 'Slottet er blevet en byggeplads baglæns. Tag, tømmer og mursten bliver sorteret, så det kan bruges igen.', n13: 'Borggården', t13: 'Borgen er næsten kvadratisk, ligesom den senere. Husene i gården er gæt, for der er ikke fundet spor af dem.', name: 'Borggården', at: P(470, 560), look: [1, 1, 7], text: 'Midt i dagliglivet: østfløjen, fruerstuen og hovedtårnet rundt om gården.', where: 'Stil dig i borggården i hjørnet længst fra tårnet.' },
  { alle: true, id: 'taarn', n72: 'Tårnet', t72: 'Øverst på tårnet, mens det bliver brudt ned. Kranen og stilladset er gæt.', h72: [-5, 3.7], n13: 'Det gamle porttårn', t13: 'Toppen af det firkantede tårn, mens der stadig mures. Kun tårnets hjørne er fundet, så størrelse og højde er gæt.', h13: [2, -1], name: 'Tårnet', at: [0, 0], home: [-4.4, 3.3], get look() { return tid.aar === 1672 ? [-24, 19, 1] : [-30, 26, 13]; }, get up() { return tid.aar === 1313 ? 12.6 : tid.aar === 1672 ? 9.2 : H.tower + .5; }, upToday: 9.1, text: 'Fra hovedtårnets udkigspost over tage, gård og vig.', where: 'Stil dig øverst på trappen i tårnruinen.' },
];

// steder i omgivelserne (ikke til kameraet på stedet)
const byMap = (x, y) => { const p = M(x, y); return road.reduce((b, r) => Math.hypot(r.p[0] - p[0], r.p[1] - p[1]) < Math.hypot(b.p[0] - p[0], b.p[1] - p[1]) ? r : b); };
const naerVej = p => road.reduce((b, r) => Math.hypot(r.p[0] - p[0], r.p[1] - p[1]) < Math.hypot(b.p[0] - p[0], b.p[1] - p[1]) ? r : b).p;      // vejen ligger forskelligt fra årstal til årstal
export const AROUND = [
  { aar: 1500, name: 'Ladegården', at: LADE(585, 900), look: [...LADE(900, 1500), ladeZ(900) + 2], text: 'Lade, kostald, hestestald og bolig om en gård, efter udgravningens plan. Bygget i begyndelsen af 1500-tallet. Husenes udseende er gæt.' },
  { alle: true, name: 'Vejen mod dæmningen', get at() { return naerVej(ENU(262, 60)); }, look: [...ENU(350, 212), SEA + 1], text: 'Vejen ned over øen mod dæmningen og fastlandet.' },
  { alle: true, name: 'Dæmningen', at: byMap(886, 958).p, look: [-10, 10, 4], text: 'Midt på dæmningen, med vandet på begge sider og borgen foran dig.' },
  { alle: true, name: 'Kysten', at: byMap(1026, 800).p, look: [-10, 10, 0], text: 'Hvor dæmningen når fastlandet. Sådan så gæsterne borgen, når de ankom.' },
];
export const whereOut = (x, y) => boxDist(lateral(x, y)[0], lateral(x, y)[1] + RS, RIDE.l0, RIDE.t0, RIDE.l1, RIDE.t1) < 1 ? (nyere() ? 'Ridebanen' : 'Forborgen') : nyere() && boxDist(...ladeInv(x, y), 300, 440, 1140, 1750) < 1 ? 'Ladegården' : tilENU(x, y)[1] > 520 ? 'Fastlandet' : polyDist([x, y], REGION.island) < 0 ? (polyDist([x, y], EDGE) < 45 ? 'Uden for murene' : 'Borgøen') : 'Dæmningen';
// istapper langs tagskæggene, kun om vinteren
export function buildIcicles(mats, aar) {
  const r = rnd(19), l = []; for (const e of eaves) if (e.aar === aar) { const [a, b] = e, L = dist3(a, b); for (let s = r() * .4; s < L; s += .16 + r() * .5) { if (noise(s * .7 + a[0], a[1], 8) < -.25) continue; const f = s / L; l.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f + .03, .12 + r() * r() * .62]); } }
  const I = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5).rotateX(Math.PI).translate(0, -.5, 0), mats.istap, l.length), m = new THREE.Matrix4(); l.forEach(([x, y, z, h], i) => { m.makeRotationY(i).scale(new THREE.Vector3(.02 + h * .05, h, .02 + h * .05)).setPosition(x, z, -y); I.setMatrixAt(i, m); }); I.frustumCulled = false; I.userData.mat = 'istap'; return I;
}
