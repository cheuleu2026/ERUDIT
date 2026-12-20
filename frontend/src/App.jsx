import { useEffect, useState } from 'react';
import { ArrowRightOnRectangleIcon, SignalSlashIcon } from '@heroicons/react/24/outline';
import { useJeu } from './hooks/useJeu.js';
import { discret } from './ui.js';
import Fond from './composants/Fond.jsx';
import Ampoule from './composants/Ampoule.jsx';
import Accueil from './composants/Accueil.jsx';
import Attente from './composants/Attente.jsx';
import Jeu from './composants/Jeu.jsx';
import Fin from './composants/Fin.jsx';
import Annonce from './composants/Annonce.jsx';
import Reglages from './composants/Reglages.jsx';
import Revision from './composants/Revision.jsx';
import RevisionGroupe from './composants/RevisionGroupe.jsx';
import { useEffets } from './hooks/useEffets.js';

export default function App() {
  const jeu = useJeu();
  const { vue } = jeu;
  const groupe = !!vue && !!vue.revision;                // salle de révision en groupe (autre vue que le jeu)
  useEffets(groupe ? null : vue);
  const [revision, setRevision] = useState(false);       // mode révision : local au navigateur, sans partie
  const page = revision ? 'revision' : !vue ? 'accueil' : groupe ? 'groupe' : vue.phase === 'ATTENTE' ? 'attente' : vue.phase === 'TERMINE' ? 'fin' : 'jeu';

  useEffect(() => { window.scrollTo(0, 0); }, [page]);

  function quitter() {
    if (revision) { setRevision(false); return; }
    if (groupe) { jeu.quitter(); return; }
    const enCours = vue && vue.phase !== 'ATTENTE' && vue.phase !== 'TERMINE';
    if (enCours && !window.confirm('Quitter la partie en cours ? Tu seras éliminé.')) return;
    jeu.quitter();
  }

  return (
    <div className="relative min-h-screen">
      <Fond />
      {page !== 'accueil' && (
        <header className="mx-auto flex max-w-4xl items-center justify-between px-3.5 pb-1 pt-3">
          <span className="inline-flex items-center gap-2 text-xl font-black tracking-[.25em]">
            <Ampoule className="h-9 w-9 drop-shadow-[0_0_10px_rgb(255_194_51/.7)]" />ERUDIT
          </span>
          <button id="quitter" className={discret} onClick={quitter}>
            <ArrowRightOnRectangleIcon className="h-5 w-5" aria-hidden="true" />Quitter
          </button>
        </header>
      )}
      <main className="mx-auto max-w-4xl px-3.5 pb-24 pt-2">
        {page === 'accueil' && <Accueil entrer={jeu.entrer} signaler={jeu.signaler} reviser={() => setRevision(true)} />}
        {page === 'revision' && <Revision />}
        {page === 'groupe' && <RevisionGroupe vue={vue} envoyer={jeu.envoyer} />}
        {page === 'attente' && <Attente vue={vue} envoyer={jeu.envoyer} />}
        {page === 'jeu' && <Jeu vue={vue} recu={jeu.recu} verrou={jeu.verrou} repondre={jeu.repondre} />}
        {page === 'fin' && <Fin vue={vue} envoyer={jeu.envoyer} />}
      </main>
      <Annonce phase={vue && !groupe ? vue.phase : null} />
      <Reglages />
      {jeu.coupure && (
        <p className="coupure fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-ambre p-2 text-center font-extrabold text-encre" role="status">
          <SignalSlashIcon className="h-5 w-5" aria-hidden="true" />Connexion perdue, reconnexion…
        </p>
      )}
      <div id="erreur" role="alert"
           className="fixed bottom-4 left-1/2 z-50 w-[min(92vw,460px)] -translate-x-1/2 rounded-xl bg-rouge p-3 text-center font-bold shadow-xl empty:hidden">
        {jeu.erreur}
      </div>
    </div>
  );
}
