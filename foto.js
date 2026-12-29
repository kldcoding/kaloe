// Billedet, man tager med hjem: det, der er på skærmen lige nu, med navn og adresse i hjørnet. Deles gennem telefonens egen delemenu eller gemmes. Intet sendes fra siden.
import { tr } from './sprog.js';
const $ = id => document.getElementById(id);
export function lavFoto({ gl, tegn, tilstand, link, besked }) {
  let fil = null, url = '';
  async function tag() {
    const s = tilstand(), W = innerWidth, H = innerHeight, k = Math.min(2, 2200 / Math.max(W, H), Math.max(1.5, devicePixelRatio)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(W * k); c.height = Math.round(H * k); x.scale(k, k);
    if (s.ar) { const v = $('cam'), a = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * a, h = v.videoHeight * a; x.drawImage(v, (W - w) / 2, (H - h) / 2, w, h); }
    tegn(); x.drawImage(gl.domElement, 0, 0, W, H);            // tegnes og kopieres i samme åndedrag, ellers er lærredet tomt
    if (s.del > .02 && s.del < .98) { x.fillStyle = '#fff'; x.fillRect(s.del * W - 1.5, 0, 3, H); }
    const f = Math.max(24, Math.min(W, H) * .082), g = x.createLinearGradient(0, H - f * 3.6, 0, H); g.addColorStop(0, '#0c2b2c00'); g.addColorStop(1, '#0c2b2cc8'); x.fillStyle = g; x.fillRect(0, H - f * 3.6, W, f * 3.6);
    await document.fonts?.load?.('700 40px Grenze').catch(() => {}); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.font = `700 ${f}px Grenze, Georgia, serif`; x.fillText(s.navn, f * .7, H - f * 1.35); x.font = `700 ${f * .56}px "Alegreya Sans", sans-serif`; x.fillText(s.tid + ' · kaloeslot.dk', f * .7, H - f * .6);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); if (!b) return; fil = new File([b], 'kaloe-slot.jpg', { type: 'image/jpeg' }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); $('foto-img').src = url; $('foto-gem').href = url; $('foto-link').hidden = !link();
    $('foto-del').hidden = !navigator.canShare?.({ files: [fil] }); navigator.vibrate?.(25); $('foto').showModal();
  }
  $('foto-del').onclick = () => navigator.share({ files: [fil], title: 'Kalø Slot', text: tr('Kalø Slot, som borgen kan have set ud') + ' · ' + (link() || 'https://kaloeslot.dk') }).catch(() => {});
  $('foto-link').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('foto').close(); besked(tr('Linket er kopieret')); } catch { prompt(tr('Kopiér linket her'), link()); } };
  $('foto-luk').onclick = () => $('foto').close(); $('foto').addEventListener('click', e => { if (e.target === $('foto')) $('foto').close(); });
  return { tag };
}
