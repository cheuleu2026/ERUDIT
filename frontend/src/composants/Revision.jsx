import { useEffect, useState } from 'react';
import { charger } from '../revision/donnees.js';
import { effacer, enregistrer, regler, useProgression } from '../revision/progression.js';
import { jouer, vibrer } from '../son.js';
import { carte, principal } from '../ui.js';
import RevisionQuestion from './RevisionQuestion.jsx';
import { Bilan, Sommaire, Transition } from './RevisionEcrans.jsx';

/**
 * Mode révision « Administration réseau » : questions dans l'ordre des documents, sans mélange,
 * sans éliminations. Tout se passe dans le navigateur (aucune partie, aucun serveur de jeu).
 *
 * Une session = { mode, file, pos } :
 *   mode  'suite' (tout le parcours), 'expose' (un exposé) ou 'erreurs' (questions ratées) ;
 *   file  identifiants des questions à parcourir, dans l'ordre ;
 *   pos   position courante dans la file.
 */
export default function Revision() {
  const [d, setD] = useState(null);
  const [echec, setEchec] = useState(false);
  const [essai, setEssai] = useState(0);
  const [ecran, setEcran] = useState({ type: 'sommaire' });
  const prog = useProgression();

  useEffect(() => {
    let vivant = true;
    setEchec(false);
    charger().then(x => vivant && setD(x)).catch(() => vivant && setEchec(true));
    return () => { vivant = false; };
  }, [essai]);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (ecran.type === 'transition') { jouer('annonce'); vibrer('court'); }
    if (ecran.type === 'bilan') { jouer('victoire'); vibrer('victoire'); }
  }, [ecran]);

  if (echec) {
    return (
      <section className={`${carte} mx-auto mt-6 max-w-md text-center`}>
        <p className="mb-3 font-bold">Impossible de charger les questions. Vérifie ta connexion.</p>
        <button id="reessayer" className={principal} onClick={() => setEssai(n => n + 1)}>Réessayer</button>
      </section>
    );
  }
  if (!d) return <p id="chargement" className="mt-10 text-center text-lg font-bold">Chargement des questions…</p>;

  // ---------- construction des sessions ----------
  const idsExpose = e => e.questions.map(q => q.id);
  const premiereNonFaite = ids => Math.max(0, ids.findIndex(id => !prog.reponses[id]));
  const erreursDe = liste => liste.filter(q => prog.reponses[q.id] && !prog.reponses[q.id].ok).map(q => q.id);

  /** Affiche la première question d'une session ; un message d'ouverture annonce l'exposé quand on l'entame. */
  function demarrer(session) {
    const q = d.parId.get(session.file[session.pos]);
    if (!q) return;
    const debut = q.rang === 1 || session.mode === 'erreurs';
    setEcran(debut ? { type: 'transition', fini: null, suivant: d.exposes[q.expose], session } : { type: 'question', session });
  }

  function continuer() {
    const ids = d.toutes.map(q => q.id);
    const derniere = prog.derniere ? d.parId.get(prog.derniere) : null;
    const pos = derniere && derniere.global < ids.length ? derniere.global : 0;      // global est numéroté à partir de 1
    demarrer({ mode: 'suite', file: ids, pos });
  }
  function ouvrirExpose(e) {
    const file = idsExpose(e);
    demarrer({ mode: 'expose', file, pos: premiereNonFaite(file) });
  }
  function refaireErreurs(liste = d.toutes) {
    const file = erreursDe(liste);
    if (file.length) demarrer({ mode: 'erreurs', file, pos: 0 });
  }
  function effacerExpose(e) {
    if (window.confirm(`Effacer ta progression de l'exposé ${e.numero} (${e.titre}) ?`)) effacer(idsExpose(e));
  }
  function toutEffacer() {
    if (window.confirm('Effacer toute ta progression de révision ? Cette action est définitive.')) effacer(d.toutes.map(q => q.id));
  }

  // ---------- déroulement ----------
  function repondre(q, ok) {
    enregistrer(q.id, ok);
    jouer(ok ? 'bonne' : 'mauvaise');
    vibrer(ok ? 'bonne' : 'mauvaise');
  }

  function suivante(session, q) {
    const pos = session.pos + 1;
    const prochaine = d.parId.get(session.file[pos]);
    if (!prochaine) return finDeFile(session, q);
    const s = { ...session, pos };
    if (prochaine.expose !== q.expose) {
      // changement d'exposé : bilan de celui qu'on quitte + annonce du suivant
      setEcran({ type: 'transition', fini: d.exposes[q.expose], suivant: d.exposes[prochaine.expose], session: s });
    } else {
      setEcran({ type: 'question', session: s });
    }
  }

  function finDeFile(session, q) {
    const e = d.exposes[q.expose];
    if (session.mode === 'expose' && e.index < d.exposes.length - 1) {
      const suivant = d.exposes[e.index + 1];
      const file = idsExpose(suivant);
      setEcran({ type: 'transition', fini: e, suivant, session: { mode: 'expose', file, pos: premiereNonFaite(file) } });
    } else {
      setEcran({ type: 'bilan' });
    }
  }

  // ---------- affichage ----------
  const versSommaire = () => setEcran({ type: 'sommaire' });

  if (ecran.type === 'question') {
    const { session } = ecran;
    const q = d.parId.get(session.file[session.pos]);
    return (
      <RevisionQuestion key={`${session.mode}-${session.pos}-${q.id}`} q={q} expose={d.exposes[q.expose]} session={session}
                        reglages={prog.reglages} total={d.total} onReponse={repondre}
                        onSuivant={() => suivante(session, q)} onSommaire={versSommaire} />
    );
  }
  if (ecran.type === 'transition') {
    return (
      <Transition d={d} ecran={ecran} prog={prog}
                  actions={{ continuer: () => setEcran({ type: 'question', session: ecran.session }), sommaire: versSommaire,
                            revoir: e => refaireErreurs(e.questions) }} />
    );
  }
  if (ecran.type === 'bilan') {
    return <Bilan d={d} prog={prog} actions={{ erreurs: () => refaireErreurs(), sommaire: versSommaire }} />;
  }
  return (
    <Sommaire d={d} prog={prog}
              actions={{ continuer, expose: ouvrirExpose, erreurs: () => refaireErreurs(), effacerExpose, toutEffacer, regler }} />
  );
}
