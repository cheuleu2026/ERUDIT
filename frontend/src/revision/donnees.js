// Chargement des QCM d'administration réseau.
// Le fichier /revision/admin-reseau.json est produit par outils/importer_admin_reseau.py.
// Aucun serveur de jeu n'est nécessaire : tout se passe dans le navigateur.
let promesse = null;

export function charger() {
  if (!promesse) {
    promesse = fetch('/revision/admin-reseau.json')
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(preparer)
      .catch(e => { promesse = null; throw e; });   // permet de réessayer
  }
  return promesse;
}

/** Ajoute à chaque question son exposé, son rang dans l'exposé et son rang global (ordre des documents). */
function preparer(brut) {
  let g = 0;
  const exposes = brut.exposes.map((e, index) => ({
    ...e,
    index,
    questions: e.questions.map((q, k) => ({ ...q, expose: index, rang: k + 1, global: ++g })),
  }));
  const toutes = exposes.flatMap(e => e.questions);
  return { exposes, toutes, parId: new Map(toutes.map(q => [q.id, q])), total: toutes.length };
}

// Propositions dont la place compte (« Toutes ces réponses »…) : on ne les mélange jamais.
const ORDRE_COMPTE = /\b(toutes ces|toutes les réponses|aucune de ces|aucune de ces réponses|les deux)\b|\b[A-D] et [A-D]\b/i;

/** Ordre d'affichage des propositions : l'ordre d'origine, ou un tirage si le mélange est demandé. */
export function ordrePropositions(q, melange) {
  const ordre = q.options.map((_, i) => i);
  if (!melange || q.options.some(o => ORDRE_COMPTE.test(o))) return ordre;
  for (let i = ordre.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
  }
  return ordre;
}

/** Vrai si les deux listes contiennent les mêmes indices. */
export const memeEnsemble = (a, b) => a.length === b.length && a.every(x => b.includes(x));
