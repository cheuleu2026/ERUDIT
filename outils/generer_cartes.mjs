// Génère une carte SVG par continent et banque/cartes.txt (une question par pays).
// Données : Natural Earth via le paquet world-atlas (domaine public).
// Lancer : cd outils && npm install && node generer_cartes.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as topojson from 'topojson-client';
import { geoNaturalEarth1, geoPath, geoCentroid, geoDistance } from 'd3-geo';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SORTIE = path.join(ICI, '../frontend/public/medias/cartes');
fs.rmSync(SORTIE, { recursive: true, force: true });
fs.mkdirSync(SORTIE, { recursive: true });

const atlas = JSON.parse(fs.readFileSync(path.join(ICI, 'node_modules/world-atlas/countries-110m.json')));
const monde = topojson.feature(atlas, atlas.objects.countries).features;
const parNom = Object.fromEntries(monde.map(f => [f.properties.name, f]));

// nom dans l'atlas -> nom français
const CONTINENTS = {
  afrique: { de: "d'Afrique", vue: [-20, -36, 52, 38], pays: {
    'Algeria': 'Algérie', 'Angola': 'Angola', 'Benin': 'Bénin', 'Botswana': 'Botswana', 'Burkina Faso': 'Burkina Faso',
    'Burundi': 'Burundi', 'Cameroon': 'Cameroun', 'Central African Rep.': 'Centrafrique', 'Chad': 'Tchad',
    'Congo': 'Congo-Brazzaville', 'Dem. Rep. Congo': 'RD Congo', "Côte d'Ivoire": "Côte d'Ivoire", 'Djibouti': 'Djibouti',
    'Egypt': 'Égypte', 'Eq. Guinea': 'Guinée équatoriale', 'Eritrea': 'Érythrée', 'eSwatini': 'Eswatini',
    'Ethiopia': 'Éthiopie', 'Gabon': 'Gabon', 'Gambia': 'Gambie', 'Ghana': 'Ghana', 'Guinea': 'Guinée',
    'Guinea-Bissau': 'Guinée-Bissau', 'Kenya': 'Kenya', 'Lesotho': 'Lesotho', 'Liberia': 'Liberia', 'Libya': 'Libye',
    'Madagascar': 'Madagascar', 'Malawi': 'Malawi', 'Mali': 'Mali', 'Mauritania': 'Mauritanie', 'Morocco': 'Maroc',
    'Mozambique': 'Mozambique', 'Namibia': 'Namibie', 'Niger': 'Niger', 'Nigeria': 'Nigeria', 'Rwanda': 'Rwanda',
    'Senegal': 'Sénégal', 'Sierra Leone': 'Sierra Leone', 'Somalia': 'Somalie', 'South Africa': 'Afrique du Sud',
    'S. Sudan': 'Soudan du Sud', 'Sudan': 'Soudan', 'Tanzania': 'Tanzanie', 'Togo': 'Togo', 'Tunisia': 'Tunisie',
    'Uganda': 'Ouganda', 'Zambia': 'Zambie', 'Zimbabwe': 'Zimbabwe' } },
  europe: { de: "d'Europe", vue: [-12, 35, 34, 71], pays: {
    'Albania': 'Albanie', 'Austria': 'Autriche', 'Belarus': 'Biélorussie', 'Belgium': 'Belgique',
    'Bosnia and Herz.': 'Bosnie-Herzégovine', 'Bulgaria': 'Bulgarie', 'Croatia': 'Croatie', 'Czechia': 'Tchéquie',
    'Denmark': 'Danemark', 'Estonia': 'Estonie', 'Finland': 'Finlande', 'France': 'France', 'Germany': 'Allemagne',
    'Greece': 'Grèce', 'Hungary': 'Hongrie', 'Ireland': 'Irlande', 'Italy': 'Italie', 'Latvia': 'Lettonie',
    'Lithuania': 'Lituanie', 'Moldova': 'Moldavie', 'Montenegro': 'Monténégro', 'Netherlands': 'Pays-Bas',
    'Macedonia': 'Macédoine du Nord', 'Norway': 'Norvège', 'Poland': 'Pologne', 'Portugal': 'Portugal',
    'Romania': 'Roumanie', 'Serbia': 'Serbie', 'Slovakia': 'Slovaquie', 'Slovenia': 'Slovénie', 'Spain': 'Espagne',
    'Sweden': 'Suède', 'Switzerland': 'Suisse', 'Ukraine': 'Ukraine', 'United Kingdom': 'Royaume-Uni' } },
  asie: { de: "d'Asie", vue: [25, -11, 146, 56], pays: {
    'Afghanistan': 'Afghanistan', 'Bangladesh': 'Bangladesh', 'Bhutan': 'Bhoutan', 'Cambodia': 'Cambodge', 'China': 'Chine',
    'India': 'Inde', 'Indonesia': 'Indonésie', 'Iran': 'Iran', 'Iraq': 'Irak', 'Japan': 'Japon', 'Jordan': 'Jordanie',
    'Kazakhstan': 'Kazakhstan', 'Kuwait': 'Koweït', 'Kyrgyzstan': 'Kirghizistan', 'Laos': 'Laos', 'Malaysia': 'Malaisie',
    'Mongolia': 'Mongolie', 'Myanmar': 'Myanmar', 'Nepal': 'Népal', 'North Korea': 'Corée du Nord', 'Oman': 'Oman',
    'Pakistan': 'Pakistan', 'Philippines': 'Philippines', 'Saudi Arabia': 'Arabie saoudite', 'South Korea': 'Corée du Sud',
    'Sri Lanka': 'Sri Lanka', 'Syria': 'Syrie', 'Tajikistan': 'Tadjikistan', 'Thailand': 'Thaïlande',
    'Turkmenistan': 'Turkménistan', 'Turkey': 'Turquie', 'United Arab Emirates': 'Émirats arabes unis',
    'Uzbekistan': 'Ouzbékistan', 'Vietnam': 'Viêt Nam', 'Yemen': 'Yémen', 'Azerbaijan': 'Azerbaïdjan', 'Georgia': 'Géorgie' } },
  'amerique-du-sud': { de: "d'Amérique du Sud", vue: [-83, -57, -33, 14], pays: {
    'Argentina': 'Argentine', 'Bolivia': 'Bolivie', 'Brazil': 'Brésil', 'Chile': 'Chili', 'Colombia': 'Colombie',
    'Ecuador': 'Équateur', 'Guyana': 'Guyana', 'Paraguay': 'Paraguay', 'Peru': 'Pérou', 'Suriname': 'Suriname',
    'Uruguay': 'Uruguay', 'Venezuela': 'Venezuela' } },
};

// petit générateur pseudo-aléatoire reproductible
let graine = 7;
const alea = () => (graine = (graine * 1664525 + 1013904223) % 4294967296) / 4294967296;

const L = 800, H = 640;
const lignes = ['# Généré par outils/generer_cartes.mjs : ne pas modifier à la main.', '@theme=cartes', '@series=cartes'];
let total = 0;

for (const [id, c] of Object.entries(CONTINENTS)) {
  const [x0, y0, x1, y1] = c.vue;
  const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;   // des points (et non un polygone, dont le sens d'enroulement inverserait la zone)
  const cadre = { type: 'MultiPoint', coordinates: [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [xm, y0], [xm, y1], [x0, ym], [x1, ym]] };
  const projection = geoNaturalEarth1().fitExtent([[6, 6], [L - 6, H - 6]], cadre).clipExtent([[0, 0], [L, H]]);
  const chemin = geoPath(projection).digits(0);
  const listes = Object.keys(c.pays).filter(n => parNom[n]);
  const centres = Object.fromEntries(listes.map(n => [n, geoCentroid(parNom[n])]));

  const fond = monde.filter(f => !c.pays[f.properties.name])
    .map(f => chemin(f)).filter(Boolean).map(d => `<path d="${d}"/>`).join('');
  const siens = listes.map(n => ({ n, d: chemin(parNom[n]) })).filter(x => x.d);

  // un seul fichier par continent : le pays à trouver est mis en surbrillance par le navigateur
  // (identifiants opaques pour que la réponse ne se lise pas dans l'adresse de l'image)
  const ids = {};
  for (const { n } of siens) ids[n] = 'k' + Math.floor(alea() * 0xfffffff).toString(16).padStart(7, '0');
  const trace = siens.map(x => `<path id="${ids[x.n]}" d="${x.d}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${H}" role="img" aria-label="Carte ${c.de}">` +
    `<rect width="${L}" height="${H}" fill="#e3f1ff"/><g fill="#ced4da">${fond}</g>` +
    `<g fill="#b8c4e0" stroke="#fff" stroke-width=".8" stroke-linejoin="round">${trace}</g></svg>`;
  fs.writeFileSync(path.join(SORTIE, `${id}.svg`), svg);

  for (const { n } of siens) {
    const autres = siens.filter(x => x.n !== n)
      .map(x => ({ n: x.n, dist: geoDistance(centres[n], centres[x.n]) })).sort((a, b) => a.dist - b.dist);
    const proches = autres.slice(0, 6);
    const faux = [];
    while (faux.length < 3) {
      const k = Math.floor(alea() * proches.length);
      const nom = c.pays[proches[k].n];
      if (!faux.includes(nom)) faux.push(nom);
    }
    lignes.push(`Quel pays est en surbrillance sur cette carte ${c.de} ?|${c.pays[n]}|${faux.join('|')}|image=medias/cartes/${id}.svg#${ids[n]}`);
    total++;
  }
}
fs.writeFileSync(path.join(ICI, 'banque/cartes.txt'), lignes.join('\n') + '\n');
console.log(total, 'cartes générées');
