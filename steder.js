// Stederne i "Hvor vil du hen?": rækkefølge, én kort linje og billede til hvert sted. Billederne i steder/ er optaget i modellen med vaerktoej/stedbilleder.py.
import * as K from './model.js';
const vaegtergang = { name: 'Vægtergangen', at: K.P(840, 268), up: K.H.ringN, look: [...K.P(500, 296), 8.6], text: 'Den overdækkede gang oven på ringmuren, hvor vagterne gik i læ. Vist på tegningerne i bogen.' };
export const LINJE = {
  'Borggården': 'Dagligliv midt i borgen', 'Den store sal': 'Fest og høje gæster', 'Tårnet': 'Udsigt over hele vigen', 'Køkkenet': 'Åben ild og store gryder', 'Smedjen': 'Hammer, glød og hestesko', 'Broen': 'Eneste vej ind',
  'Forgården': 'Lige inden for porten', 'Ridebanen': 'Pladsen foran broen', 'Østre grav': 'Muren set udefra', 'Vægtergangen': 'Vagternes gang på muren', 'Ladegården': 'Lade og stalde fra 1500-tallet', 'Vejen mod dæmningen': 'Ned over øen', 'Dæmningen': 'Vand på begge sider', 'Kysten': 'Gæsternes første blik', 'Havnen': 'Her blev stenene sejlet væk',
  'Kapellet': 'Borgens eget gudshus', 'Bøssekælderen': 'Kanoner og våben', 'Fruerstuen': 'Kvindernes stue', 'Lensmandens stue': 'Kongens mand på egnen', 'Svendekælderen': 'Her spiste svendene', 'Brøndkælderen': 'Vand uden at gå ud', 'Køkkenfolkenes kammer': 'Her sov køkkenets folk', 'Kornloftet': 'Korn i tørvejr', 'Skriverstuen': 'Regnskab og breve', 'Småhusene': 'Værksteder i gården',
  'Hovedtårnet, 1. etage': 'Den høje indgang', 'Tårnets underetage': 'Her lå 66 mønter', 'Porttårnets vagtrum': 'Vagtens varme rum', 'Det runde tårn': 'Skydeskår til alle sider', 'Det runde tårn, øverst': 'Under kegletaget', 'Hjørnetårnet': 'Vagt mod nord',
  'Hjørnetårnets vagtrum': 'Udsigt langs begge mure', 'Det gamle porttårn': 'Mens det bliver bygget', 'Det gamle hjørnetårn': 'Rundt tårn med tykke mure',
};
export function lavGrupper(rum) {
  const v = n => K.VIEWPOINTS.find(v => v.name === n), o = n => K.AROUND.find(v => v.name === n), r = n => rum.find(r => r.name === n);
  return [['Se først', [v('Borggården'), r('Den store sal'), v('Tårnet'), r('Køkkenet'), r('Smedjen'), v('Broen')]],
    ['Den første borg', K.ROOMS.filter(q => q.aar === 1313).map(q => r(q.name))],
    ['Udenfor', [o('Havnen'), v('Forgården'), v('Ridebanen'), v('Østre grav'), vaegtergang, o('Ladegården'), o('Vejen mod dæmningen'), o('Dæmningen'), o('Kysten')]],
    ['Indenfor', ['Kapellet', 'Bøssekælderen', 'Fruerstuen', 'Lensmandens stue', 'Svendekælderen', 'Brøndkælderen', 'Køkkenfolkenes kammer', 'Kornloftet', 'Skriverstuen', 'Småhusene', 'Hovedtårnet, 1. etage', 'Tårnets underetage', 'Porttårnets vagtrum', 'Det runde tårn', 'Det runde tårn, øverst', 'Hjørnetårnet'].map(r)]].map(([n, l]) => [n, l.filter(Boolean)]);
}
export const slug = n => n.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ude = p => p.at && !p.q;                                  // udenfor ser stedet forskelligt ud fra årstal til årstal
export const billede = (p, aar) => `./steder/${slug(p.name)}${ude(p) && aar !== 1400 && !(p.aar === 1500) ? '-' + aar : ''}.webp`;
