import { useEffect, useRef } from 'react';
import { jouer, vibrer } from '../son.js';

/** Déclenche sons et vibrations à partir des changements de la vue envoyée par le serveur. */
export function useEffets(vue) {
  const avant = useRef(null);
  useEffect(() => {
    const p = avant.current;
    avant.current = vue;
    if (!vue || !p || p.code !== vue.code) return;
    const selection = vue.phase === 'SELECTION';
    const mon = vue.actif === vue.moi;

    if (vue.phase === 'TERMINE' && p.phase !== 'TERMINE') {
      if (vue.vainqueur === vue.moi) { jouer('victoire'); vibrer('victoire'); } else jouer('fin');
      return;
    }
    if (vue.phase !== p.phase && vue.phase !== 'ATTENTE' && vue.phase !== 'TERMINE') jouer('annonce');

    if (vue.revelation && !p.revelation) {
      if (selection) {
        if (vue.monChoix != null) {
          const juste = vue.monChoix === vue.revelation.bonne;
          jouer(juste ? 'bonne' : 'mauvaise'); vibrer(juste ? 'bonne' : 'mauvaise');
        }
      } else {
        jouer(vue.revelation.juste ? 'bonne' : 'mauvaise');
        if (mon) vibrer(vue.revelation.juste ? 'bonne' : 'mauvaise');
      }
    }
    const sorti = j => vue.joueurs.filter(x => x.elimine).length > p.joueurs.filter(x => x.elimine).length ? j : null;
    if (sorti(1)) {
      jouer('elimination');
      const moi = vue.joueurs.find(j => j.pseudo === vue.moi), moiAvant = p.joueurs.find(j => j.pseudo === vue.moi);
      if (moi && moi.elimine && moiAvant && !moiAvant.elimine) vibrer('elimination');
    }
    if (!selection && !vue.revelation && mon && (vue.numero !== p.numero) && vue.phase !== 'TERMINE') { jouer('tour'); vibrer('tour'); }
  }, [vue]);
}

/** Tic-tac des 5 dernières secondes quand c'est à moi de répondre. */
export function useTic(reste, actif) {
  const dernier = useRef(null);
  const s = Math.ceil(reste / 1000);
  useEffect(() => {
    if (actif && s >= 1 && s <= 5 && dernier.current !== s) jouer('tic');
    dernier.current = actif ? s : null;
  }, [s, actif]);
}
