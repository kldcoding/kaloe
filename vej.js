// Finder vej gennem borgen, også gennem døre og op ad trapper. Vejnettet er regnet ud på forhånd (vejnet.json) og består af punkter og lige stykker, man kan gå.
let net = null;
export const hentNet = () => net ??= fetch('./vejnet.json').then(r => r.json()).catch(() => { net = null; return null; });
const naboer = new Map();
// verden: { support(x, y, f), blocked(x, y, f) }. fra: [x, y, fødder]. til: samme, eller en funktion, der siger, om et punkt i nettet er fremme. Returnerer punkter eller null
export function findVej({ support, blocked }, N, fra, til) {
  if (!N) return null; if (!naboer.has(N)) { const l = N.n.map(() => []); for (let i = 0; i < N.k.length; i += 2) { const a = N.k[i], b = N.k[i + 1], d = Math.hypot(N.n[a][0] - N.n[b][0], N.n[a][1] - N.n[b][1], N.n[a][2] - N.n[b][2]); l[a].push([b, d]); l[b].push([a, d]); } naboer.set(N, l); }
  const lige = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / .2)); let f = a[2]; for (let i = 1; i <= m; i++) { const x = a[0] + (b[0] - a[0]) * i / m, y = a[1] + (b[1] - a[1]) * i / m, z = support(x, y, f); if (Math.abs(z - f) > .8 || blocked(x, y, z)) return false; f = z; } return Math.abs(f - b[2]) < .7; };
  const P = N.n, D = P.map(p => Math.hypot(p[0] - fra[0], p[1] - fra[1], (p[2] - fra[2]) * 3)), l = P.map((_, i) => i).filter(i => D[i] < 45).sort((a, b) => D[a] - D[b]).slice(0, 160), g = P.map(() => Infinity), f = P.map(() => -1), koe = []; let n = 0;
  for (const i of l) if (lige(fra, P[i])) { g[i] = D[i]; koe.push(i); if (++n >= 6) break; } if (!n) { if (!l.length) return null; g[l[0]] = D[l[0]]; koe.push(l[0]); }
  const maal = typeof til === 'function' ? til : (() => { let b = 0, m = Infinity; P.forEach((p, i) => { const d = Math.hypot(p[0] - til[0], p[1] - til[1], (p[2] - til[2]) * 3); if (d < m) { m = d; b = i; } }); return (_, i) => i === b; })();
  while (koe.length) { let q = 0; for (let i = 1; i < koe.length; i++) if (g[koe[i]] < g[koe[q]]) q = i; const a = koe.splice(q, 1)[0]; if (maal(P[a], a)) { const ud = []; for (let i = a; i >= 0; i = f[i]) ud.push(P[i]); ud.push(fra); return ud.reverse(); } for (const [b, d] of naboer.get(N)[a]) if (g[a] + d < g[b]) { if (g[b] === Infinity) koe.push(b); g[b] = g[a] + d; f[b] = a; } }
  return null;
}
// skridt langs vejen med fast afstand: [x, y, fødder, retning]
export function skridt(vej, support, d = .62) {
  const ud = []; let f = vej[0][2], rest = d; for (let i = 1; i < vej.length; i++) { const a = vej[i - 1], b = vej[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Math.atan2(b[1] - a[1], b[0] - a[0]), m = Math.max(1, Math.ceil(L / .2)); for (let k = 1; k <= m; k++) { const x = a[0] + (b[0] - a[0]) * k / m, y = a[1] + (b[1] - a[1]) * k / m; const h = support(x, y, f); if (h > f - .7) f = h; rest -= L / m; if (rest <= 0) { rest += d; ud.push([x, y, f, v]); } } } return ud;
}
