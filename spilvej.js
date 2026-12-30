// Når spillet spilles hjemmefra, skal man selv gå rundt på borgen og finde stederne. Her ligger ledetrådene, fodsporene og kontrollen af, om man er fremme.
import { tr } from './sprog.js';
import { THREE } from './model.js';
import { findVej, skridt, hentNet } from './vej.js';
import { mk, l, knap, raekke } from './spil.js';
// ledetråd til hvert sted. Vejen er den, man faktisk skal gå i modellen
const HVOR = {
  'Porten': 'Porten er i det brede tårn for enden af broen. Gå over broen.',
  'Broen': 'Broen ligger foran porttårnet, uden for forgården. Gå ud gennem porten.',
  'Smedjen': 'Gå over broen og gennem porten. Smedjen er det lille bindingsværkshus med stråtag i forgården.',
  'Porttårnets vagtrum': 'Gå over broen og ind i porten. Døren til vagtrummet er inde i selve porten, på højre side.',
  'Borggården': 'Gå gennem forgården og videre gennem den indre port ved det høje tårn. Så står I i borggården.',
  'Køkkenet': 'Køkkenet er i det lange hus i venstre side af borggården, når I kommer ind ad den indre port.',
  'Kornloftet': 'Kornloftet er over bryggerset. Gå ind i køkkenet, og find trappen op.',
  'Den store sal': 'Salen er ovenpå i det store hus i højre side af borggården. Find døren midt på huset, og gå op ad trappen.',
  'Kapellet': 'Kapellet er ovenpå i det store hus i højre side af borggården. Gå op ad trappen midt i huset, og gå så mod det høje tårn.',
  'Fruerstuen': 'Fruerstuen er ovenpå i huset ved siden af den indre port. Gå ind i rummet nedenunder, og find trappen op.',
  'Lensmandens stue': 'Lensmandens stue er ovenpå i huset ved siden af den indre port. Gå ind i rummet nedenunder, og find trappen op.',
  'Hemmeligheden': 'Hemmeligheden er borgens fine ord for lokummet. Det sidder ovenpå i huset ved den indre port, helt ud til muren bag fruerstuen.',
  'Brøndkælderen': 'Brøndkælderen er nederst i huset ved siden af den indre port. Den har sin egen dør ud mod borggården.',
  'Hovedtårnet, 1. etage': 'Tårnet har ingen dør i jordhøjde. Gå op i huset ved siden af den indre port, der hvor fruerstuen er. Derfra er der en gang over til tårnet.',
  'Tårnets øvre kælder': 'Gå først op i huset ved siden af den indre port, og tag gangen over til tårnet. Gå så en trappe ned inde i tårnet.',
  'Tårnets underetage': 'Det er bunden af det høje tårn. Når I er inde i tårnet, skal I hele vejen ned ad trapperne.',
  'Tårnet': 'Det er toppen af det høje tårn. Gå op i huset ved siden af den indre port, tag gangen over til tårnet, og gå så op ad alle trapperne.',
  'Hjørnetårnet, vagtrum': 'Hjørnetårnet står i det fjerneste hjørne af borggården, på den anden side af den store sal. Gå op ad to trapper.',
  'Dæmningen': 'Gå ud over broen, og følg vejen væk fra borgen, til I kan se dæmningen over vandet.',
  'Østmuren': 'Gå ud over broen, og gå til højre rundt om borgen, når I ser mod porten. Den høje mur på den side er østmuren.',
  'Nordmuren': 'Den ligger på bagsiden af borgen. Gå hele vejen rundt om borgen udenfor.',
  'Vestskrænten': 'Gå ud over broen, og gå til venstre rundt om borgen, når I ser mod porten. Skrænten går ned mod vandet.',
};
const PILE = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'];

export function lavFind(C) {
  const { A } = C, MAX = 60, matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), op = new THREE.Vector3(0, 1, 0), et = new THREE.Vector3(1, 1, 1); let maal = null, net = null, spor = null, vejen = null, sidst = 0, pil = '', besked = '', slutBesked = 0, tegnet = '', beregnet = -99;
  // ---------- sporene på jorden: sko eller klove
  const billede = klov => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), tegn = () => { x.beginPath(); if (klov) { x.ellipse(24, 32, 8, 19, .16, 0, 7); x.moveTo(48, 32); x.ellipse(40, 32, 8, 19, -.16, 0, 7); } else { x.ellipse(32, 23, 10, 15, 0, 0, 7); x.moveTo(40, 50); x.ellipse(32, 50, 8, 9, 0, 0, 7); } }; tegn(); x.lineWidth = 7; x.strokeStyle = '#10242b'; x.stroke(); tegn(); x.fillStyle = '#ffd23f'; x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .3, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide }), maps = {}, g = new THREE.InstancedMesh(new THREE.PlaneGeometry(.42, .42).rotateX(-Math.PI / 2), mat, MAX); g.frustumCulled = false; g.visible = false; g.count = 0;
  const pos = () => { const m = A.me(); return [m.x, m.y, m.f]; }, sted = n => typeof n === 'string' ? A.sted(n) : n;
  const punkt = s => s.q ? [...s.pos, s.z] : [...s.at, s.up ?? A.support(...s.at, 1)];
  async function beregn(nu) {                                  // vejen fra spilleren til målet
    if (!maal) return; beregnet = nu; net ??= await hentNet(); if (!maal || !net) return; const v = findVej(A, net[A.aar()], pos(), maal.punkt ?? punkt(sted(maal.sted))); vejen = v; spor = v && skridt(v, A.support, maal.klov ? .55 : .75); tegnSpor();
  }
  function tegnSpor() {                                        // de næste skridt foran spilleren
    g.visible = !!(maal?.spor && spor?.length); if (!g.visible) return A.tegn(); if (g.parent !== A.scene) A.scene.add(g); const k = maal.klov ? 'klov' : 'sko'; if (mat.map !== (maps[k] ??= billede(maal.klov))) { mat.map = maps[k]; mat.needsUpdate = true; }
    const [i0] = naermest(), l = spor.slice(i0 + 1, i0 + 1 + MAX); l.forEach(([x, y, f, v], i) => { const s = (i0 + i) % 2 ? .13 : -.13; q.setFromAxisAngle(op, v - Math.PI / 2); matrix.compose(new THREE.Vector3(x - Math.sin(v) * s, f + .09, -(y + Math.cos(v) * s)), q, et); g.setMatrixAt(i, matrix); }); g.count = l.length; g.instanceMatrix.needsUpdate = true; A.tegn();
  }
  const naermest = () => { const p = pos(); let b = -1, m = Infinity; spor.forEach((s, i) => { const d = Math.hypot(s[0] - p[0], s[1] - p[1], (s[2] - p[2]) * 3); if (d < m) { m = d; b = i; } }); return [b, m]; };
  const slip = () => { maal = null; spor = null; pil = ''; g.visible = false; A.tegn(); };
  function hjaelp() {                                          // ledetråd: først ord, så fodspor, og til sidst et hop
    if (!maal) return C.luk(); const m = maal, t = HVOR[m.hvor ?? m.sted];
    C.kort(tr('Find: {x}', { x: tr(m.navn) }), t && l(tr(t)), m.spor ? l(tr(m.klov ? 'Følg klovsporene på jorden. Pilen nederst viser, hvilken vej I skal dreje jer.' : 'Følg fodsporene på jorden. Pilen nederst viser, hvilken vej I skal dreje jer.')) : null,
      raekke(knap(tr('Gå videre'), C.luk), !m.spor && knap(tr('Vis fodspor'), () => { m.spor = true; beregn(0); C.luk(); C.bar(); }, 'svar'), knap(tr('Se kortet'), () => { C.luk(); A.kort(); }, 'tool')), m.spor ? raekke(knap(tr('Vi sidder fast. Hop derhen'), () => { C.luk(); C.gaa(m.hop ?? m.sted); }, 'tool')) : null);
  }
  return {
    // o: { sted, navn, hvor, ved, spor, klov, punkt, hop, naer }. ved kaldes, når spilleren er fremme
    find(o) { const foer = maal; slip(); maal = { navn: o.sted, ...o }; if (foer?.spor && foer.navn === maal.navn) o.spor = maal.spor = true; pil = ''; if (o.spor) beregn(0); C.bar(); },
    slip, hjaelp, get maal() { return maal; }, get spor() { return spor; }, get vejen() { return vejen; },
    sig(t) { besked = t; slutBesked = performance.now() + 2600; C.bar(); },
    get besked() { return besked; },
    bar: () => maal && { status: besked || tr('Find: {x}', { x: tr(maal.navn) }) + (maal.spor && pil ? ' ' + pil : ''), knap: [tr('Ledetråd'), () => C.vis(hjaelp)] },
    tick(t) {
      if (besked && performance.now() > slutBesked) { besked = ''; C.bar(); } if (!maal || t - sidst < .2) return; sidst = t; if (document.querySelector('dialog[open]')) return;
      if (maal.naer ? maal.naer() : A.iSted(sted(maal.sted))) { const f = maal.ved; slip(); C.pling([784, 1175]); C.bar(); return f?.(); }
      if (!maal.spor) return; if (!spor) { if (t - beregnet > 3) beregn(t); return; } const [i, m] = naermest(); if (m > 5 && t - beregnet > 2) return void beregn(t); tegnSpor();
      const p = pos(), s = spor[Math.min(spor.length - 1, i + (maal.klov ? 7 : 5))], w = Math.atan2(-(s[0] - p[0]), s[1] - p[1]) - A.yaw(), n = PILE[(Math.round(w / (Math.PI / 4)) % 8 + 8) % 8]; if (n !== pil) { pil = n; C.bar(); }
    },
  };
}
