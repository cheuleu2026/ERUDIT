// Sons synthétisés (aucun fichier audio), musique d'ambiance générée et vibrations.
// Tout est désactivable ; les choix sont retenus dans le navigateur.
const CLE = 'erudit-reglages';
const DEFAUT = { effets: true, musique: false, vibrations: true };

function lire() {
  try { return { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE)) }; } catch { return { ...DEFAUT }; }
}
let reglages = lire();
const abonnes = new Set();

export const etat = () => reglages;
export function abonner(fn) { abonnes.add(fn); return () => abonnes.delete(fn); }
export function regler(cle, valeur) {
  reglages = { ...reglages, [cle]: valeur };
  try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch { /* navigateur sans stockage */ }
  abonnes.forEach(f => f());
  if (cle === 'musique') (valeur ? lancerMusique() : arreterMusique());
  if (cle === 'effets' && valeur) jouer('clic');
  if (cle === 'vibrations' && valeur) vibrer('court');
}

// ---------- moteur audio ----------
let ctx = null, maitre = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); maitre = ctx.createGain(); maitre.gain.value = 0.5; maitre.connect(ctx.destination); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function note(freq, debut, duree, { type = 'sine', vol = 0.2, vers, sortie } = {}) {
  const c = ctx, t = c.currentTime + debut;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g); g.connect(sortie || maitre);
  o.start(t); o.stop(t + duree + 0.05);
}

const SONS = {
  clic: () => note(880, 0, 0.05, { type: 'triangle', vol: 0.12 }),
  tour: () => { note(660, 0, 0.09, { type: 'triangle' }); note(880, 0.1, 0.12, { type: 'triangle' }); },
  annonce: () => [392, 523, 659, 784].forEach((f, i) => note(f, i * 0.09, 0.22, { type: 'triangle', vol: 0.18 })),
  bonne: () => [523, 659, 784].forEach((f, i) => note(f, i * 0.08, 0.2, { type: 'triangle', vol: 0.2 })),
  mauvaise: () => { note(220, 0, 0.35, { type: 'sawtooth', vol: 0.14, vers: 110 }); },
  tic: () => note(1000, 0, 0.05, { type: 'square', vol: 0.07 }),
  elimination: () => [440, 349, 262].forEach((f, i) => note(f, i * 0.13, 0.25, { type: 'square', vol: 0.09 })),
  victoire: () => {
    [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.11, 0.3, { type: 'triangle', vol: 0.22 }));
    [523, 659, 784].forEach(f => note(f, 0.5, 0.8, { type: 'sine', vol: 0.12 }));
  },
  fin: () => [392, 330, 262].forEach((f, i) => note(f, i * 0.16, 0.3, { type: 'triangle', vol: 0.14 })),
};

export function jouer(nom) {
  if (!reglages.effets || !SONS[nom]) return;
  try { if (audio()) SONS[nom](); } catch { /* le son ne doit jamais casser le jeu */ }
}

// ---------- vibrations ----------
const MOTIFS = { court: 25, tour: [40, 40, 40], bonne: [30, 40, 30], mauvaise: [180], elimination: [120, 60, 240], victoire: [60, 50, 60, 50, 200] };
export function vibrer(nom) {
  if (!reglages.vibrations || !MOTIFS[nom]) return;
  try { if (navigator.vibrate) navigator.vibrate(MOTIFS[nom]); } catch { /* non supporté */ }
}

// ---------- musique d'ambiance générée ----------
let horlogeMusique = null, pas = 0, prochain = 0, sortieMusique = null;
const GAMME = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];   // la mineur pentatonique/naturel
const BASSES = [110, 87.31, 130.81, 98];                            // Am, F, C, G

function programmer() {
  const c = ctx;
  while (prochain < c.currentTime + 0.6) {
    const t = Math.max(0, prochain - c.currentTime), mesure = Math.floor(pas / 8) % BASSES.length;
    if (pas % 8 === 0) note(BASSES[mesure], t, 1.8, { type: 'sine', vol: 0.5, sortie: sortieMusique });
    if (pas % 2 === 0) note(GAMME[(pas * 3 + mesure * 2) % GAMME.length] * (pas % 4 === 0 ? 2 : 1), t, 0.5, { type: 'triangle', vol: 0.25, sortie: sortieMusique });
    pas++;
    prochain += 0.3;
  }
}
export function lancerMusique() {
  if (horlogeMusique || !reglages.musique || !audio()) return;
  sortieMusique = ctx.createGain();
  sortieMusique.gain.value = 0.16;
  sortieMusique.connect(maitre);
  prochain = ctx.currentTime + 0.1;
  horlogeMusique = setInterval(() => { try { programmer(); } catch { /* ignoré */ } }, 200);
}
export function arreterMusique() {
  if (horlogeMusique) { clearInterval(horlogeMusique); horlogeMusique = null; }
  if (sortieMusique) { try { sortieMusique.disconnect(); } catch { /* déjà déconnecté */ } sortieMusique = null; }
}

// Les navigateurs exigent un geste de l'utilisateur avant de produire du son.
export function initialiser() {
  const premier = () => { if (reglages.musique) lancerMusique(); };
  window.addEventListener('pointerdown', premier, { once: true });
  // petit clic sur tous les boutons, sauf ceux qui jouent leur propre son
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button');
    if (b && !b.disabled && !b.dataset.muet) jouer('clic');
  }, true);
}
