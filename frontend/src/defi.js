// Mémorise dans le navigateur que le défi du jour a été joué (un essai par jour et par pseudo).
const CLE = 'erudit-defi';

/** Date du jour au Cameroun (même fuseau que le serveur), ex. « 2026-12-12 ». */
export const jourCourant = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Africa/Douala' });

export function defiDuJour() {
  try {
    const v = JSON.parse(localStorage.getItem(CLE));
    return v && v.jour === jourCourant() ? v : null;
  } catch { return null; }
}

export function memoriserDefi(score) {
  try { localStorage.setItem(CLE, JSON.stringify({ jour: jourCourant(), score })); } catch { /* ignoré */ }
}
