import { useCallback, useEffect, useRef, useState } from 'react';

// Mémoire de l'onglet : permet de reprendre sa place après un rechargement.
const CLE = 'erudit';
const lire = () => { try { return JSON.parse(sessionStorage.getItem(CLE)); } catch { return null; } };
const garder = v => { try { sessionStorage.setItem(CLE, JSON.stringify({ code: v.code, pseudo: v.moi, jeton: v.jeton })); } catch { /* ignoré */ } };
const oublier = () => { try { sessionStorage.removeItem(CLE); } catch { /* ignoré */ } };

/**
 * Tout le réseau est ici. Les composants ne connaissent que :
 *   vue     : la dernière situation envoyée par le serveur (le serveur est l'arbitre)
 *   recu    : l'heure locale de réception (pour animer le minuteur)
 *   verrou  : { numero, choix } une fois qu'on a répondu, pour bloquer les doubles clics
 */
export function useJeu() {
  const [etat, setEtat] = useState({ vue: null, recu: 0 });
  const [erreur, setErreur] = useState('');
  const [coupure, setCoupure] = useState(false);
  const [verrou, setVerrou] = useState(null);
  const ws = useRef(null);
  const essais = useRef(0);
  const premiere = useRef(true);       // true tant que le serveur n'a pas répondu à la demande d'entrée
  const delaiErreur = useRef();
  const delaiRelance = useRef();

  const signaler = useCallback(texte => {
    setErreur(texte);
    clearTimeout(delaiErreur.current);
    delaiErreur.current = setTimeout(() => setErreur(''), 4000);
  }, []);

  const fermer = useCallback(() => {
    clearTimeout(delaiRelance.current);
    const s = ws.current;
    ws.current = null;
    if (!s) return;
    s.onopen = s.onmessage = s.onclose = null;
    s.close();
  }, []);

  const accueil = useCallback(() => {
    fermer();
    oublier();
    setEtat({ vue: null, recu: 0 });
    setVerrou(null);
    setCoupure(false);
  }, [fermer]);

  const connecter = useCallback(premier => {
    fermer();
    premiere.current = true;
    const s = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/jeu');
    ws.current = s;
    s.onopen = () => s.send(JSON.stringify(premier));
    s.onmessage = e => {
      const v = JSON.parse(e.data);
      if (v.quitte) { accueil(); return; }
      if (v.erreur) {
        signaler(v.erreur);
        setVerrou(null);
        if (premiere.current) accueil();      // entrée refusée : retour à l'accueil
        return;
      }
      premiere.current = false;
      essais.current = 0;
      garder(v);
      setCoupure(false);
      setEtat({ vue: v, recu: performance.now() });
    };
    s.onclose = () => {                        // téléphone verrouillé, Wi-Fi instable : on réessaie
      const place = lire();
      if (place && essais.current++ < 10) {
        setCoupure(true);
        delaiRelance.current = setTimeout(() => connecter({ type: 'rejoindre', ...place }), 1500);
      } else {
        accueil();
        signaler('Serveur injoignable.');
      }
    };
  }, [fermer, accueil, signaler]);

  useEffect(() => {
    const place = lire();
    if (place) connecter({ type: 'rejoindre', ...place });
    return fermer;
  }, [connecter, fermer]);

  const envoyer = useCallback(message => {
    if (ws.current && ws.current.readyState === 1) ws.current.send(JSON.stringify(message));
    else signaler('Pas de connexion, patiente un instant.');
  }, [signaler]);

  const entrer = useCallback((type, pseudo, code) => {
    oublier();
    essais.current = 0;
    connecter({ type, pseudo, code });
  }, [connecter]);

  /** Envoie une réponse et verrouille l'écran jusqu'à la prochaine situation. */
  const repondre = useCallback((message, choix) => {
    setVerrou({ numero: etat.vue.numero, choix });
    envoyer(message);
  }, [envoyer, etat.vue]);

  const quitter = useCallback(() => {
    if (ws.current && ws.current.readyState === 1) envoyer({ type: 'quitter' });
    else accueil();
  }, [envoyer, accueil]);

  return { vue: etat.vue, recu: etat.recu, erreur, coupure, verrou, entrer, envoyer, repondre, quitter, signaler };
}

/** Temps restant en ms, rafraîchi 10 fois par seconde ; le serveur reste l'arbitre. */
export function useReste(vue, recu) {
  const [, setTic] = useState(0);
  const actif = !!vue && vue.reste > 0;
  useEffect(() => {
    if (!actif) return undefined;
    const id = setInterval(() => setTic(t => t + 1), 100);
    return () => clearInterval(id);
  }, [actif, vue && vue.numero]);
  return actif ? Math.max(0, vue.reste - (performance.now() - recu)) : 0;
}
