// Progression de révision, mémorisée dans le navigateur (propre à chaque appareil).
//   reponses : { "09-03": { ok, essais, reussis } }  (ok = résultat de la dernière tentative)
//   derniere : id de la dernière question répondue (sert à « Continuer »)
//   reglages : { melange, strict }
import { useSyncExternalStore } from 'react';

const CLE = 'erudit-revision';
const VIDE = { v: 1, reponses: {}, derniere: null, reglages: { melange: false, strict: false } };

function lire() {
  try {
    const v = JSON.parse(localStorage.getItem(CLE));
    if (v && v.v === 1) {
      return { ...VIDE, ...v, reponses: v.reponses || {}, reglages: { ...VIDE.reglages, ...v.reglages } };
    }
  } catch { /* stockage absent ou illisible : on repart de zéro */ }
  return JSON.parse(JSON.stringify(VIDE));
}

let etat = lire();
const abonnes = new Set();

function changer(suivant) {
  etat = suivant;
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* navigateur sans stockage */ }
  abonnes.forEach(f => f());
}

export const progression = () => etat;
export const useProgression = () => useSyncExternalStore(f => { abonnes.add(f); return () => abonnes.delete(f); }, progression);

export function enregistrer(id, ok) {
  const avant = etat.reponses[id] || { essais: 0, reussis: 0 };
  changer({
    ...etat,
    derniere: id,
    reponses: { ...etat.reponses, [id]: { ok, essais: avant.essais + 1, reussis: avant.reussis + (ok ? 1 : 0) } },
  });
}

export function regler(cle, valeur) {
  changer({ ...etat, reglages: { ...etat.reglages, [cle]: valeur } });
}

/** Efface les résultats des questions données (un exposé, ou tout). */
export function effacer(ids) {
  const reponses = { ...etat.reponses };
  ids.forEach(id => delete reponses[id]);
  const derniere = etat.derniere && reponses[etat.derniere] ? etat.derniere : null;
  changer({ ...etat, reponses, derniere });
}

// ---------- calculs d'affichage ----------
export function bilan(questions, p = etat) {
  let repondues = 0, reussies = 0;
  for (const q of questions) {
    const r = p.reponses[q.id];
    if (r) { repondues++; if (r.ok) reussies++; }
  }
  return { repondues, reussies, erreurs: repondues - reussies, total: questions.length };
}

export const pourcent = (a, b) => (b ? Math.round((100 * a) / b) : 0);
