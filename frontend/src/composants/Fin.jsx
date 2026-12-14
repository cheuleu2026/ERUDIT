import { useEffect, useMemo, useState } from 'react';
import { ArrowPathIcon, HomeIcon, ShareIcon, SparklesIcon, TrophyIcon } from '@heroicons/react/24/solid';
import { jourCourant, memoriserDefi } from '../defi.js';
import { carte, principal, secondaire } from '../ui.js';

const COULEURS = ['#ffc233', '#059669', '#e11d48', '#38bdf8', '#a78bfa'];
const MEDAILLES = ['bg-white text-encre', 'bg-slate-300 text-slate-800', 'bg-amber-700 text-white'];

function Confettis() {
  const pieces = useMemo(() => Array.from({ length: 70 }, (_, i) => ({
    gauche: Math.random() * 100, delai: Math.random() * 1.2, couleur: COULEURS[i % COULEURS.length],
  })), []);
  const [visible, setVisible] = useState(true);
  useEffect(() => { const id = setTimeout(() => setVisible(false), 4500); return () => clearTimeout(id); }, []);
  if (!visible) return null;
  return (
    <div aria-hidden="true">
      {pieces.map((p, i) => (
        <span key={i} className="pointer-events-none fixed -top-4 z-40 h-4 w-2 animate-chute"
              style={{ left: p.gauche + 'vw', background: p.couleur, animationDelay: p.delai + 's' }} />
      ))}
    </div>
  );
}

function FinDefi({ vue, envoyer }) {
  const score = vue.joueurs[0] ? vue.joueurs[0].points : 0;
  const [copie, setCopie] = useState(false);
  useEffect(() => { memoriserDefi(score); }, [score]);
  async function partager() {
    const texte = `ERUDIT, défi du ${jourCourant()} : ${score} points ! Fais mieux : ${location.origin}`;
    try {
      if (navigator.share) await navigator.share({ text: texte });
      else { await navigator.clipboard.writeText(texte); setCopie(true); }
    } catch { /* partage annulé */ }
  }
  return (
    <section id="fin" className={`${carte} mx-auto mt-4 max-w-[480px] text-center`}>
      <Confettis />
      <TrophyIcon className="mx-auto h-20 w-20 text-or drop-shadow-lg" aria-hidden="true" />
      <h2 id="gagnant" className="mt-1 text-2xl font-black">Défi du jour terminé</h2>
      <p id="scoreDefi" className="text-4xl font-black text-indigo-700">{score} points</p>
      <p className="text-sm text-doux">Maximum possible : 10 000. Reviens demain pour de nouvelles questions.</p>
      {vue.tableau.length > 0 && (
        <ol id="tableau" className="my-4 space-y-1.5 text-left">
          {vue.tableau.map((l, i) => (
            <li key={l} className={`rounded-xl px-4 py-2 font-extrabold ${i === 0 ? 'bg-or' : 'bg-slate-100'}`}>{i + 1}. {l}</li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap justify-center gap-2.5">
        <button id="partager" className={principal} onClick={partager}>
          <ShareIcon className="h-5 w-5" aria-hidden="true" />{copie ? 'Copié !' : 'Partager mon score'}
        </button>
        <button id="accueil-defi" className={secondaire} onClick={() => envoyer({ type: 'quitter' })}>
          <HomeIcon className="h-5 w-5" aria-hidden="true" />Accueil
        </button>
      </div>
    </section>
  );
}

export default function Fin({ vue, envoyer }) {
  if (vue.defi) return <FinDefi vue={vue} envoyer={envoyer} />;
  const gagne = vue.vainqueur === vue.moi;
  return (
    <section id="fin" className={`${carte} mx-auto mt-4 max-w-[480px] text-center`}>
      <Confettis />
      <TrophyIcon className="mx-auto h-20 w-20 text-or drop-shadow-lg" aria-hidden="true" />
      <h2 id="gagnant" className="mt-1 text-2xl font-black">
        {gagne ? 'Bravo, tu es l\'ERUDIT !' : `${vue.vainqueur} est l'ERUDIT !`}
      </h2>
      <ol className="podium my-4 space-y-1.5">
        {vue.classement.map((nom, i) => (
          <li key={nom} className={`flex items-center justify-between rounded-xl px-4 py-3 font-extrabold ${i === 0 ? 'bg-or text-xl' : 'bg-slate-100'}`}>
            <span className={`grid h-8 w-8 place-items-center rounded-full text-sm ${MEDAILLES[i] || 'bg-slate-200 text-slate-700'}`}>{i + 1}</span>
            <span>{nom}</span>
          </li>
        ))}
      </ol>
      {vue.hote ? (
        <div id="suite" className="flex flex-wrap justify-center gap-2.5">
          <button id="rejouer" className={principal} onClick={() => envoyer({ type: 'rejouer' })}>
            <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />Rejouer (mêmes joueurs et thèmes)
          </button>
          <button id="nouvelle" className={secondaire} onClick={() => envoyer({ type: 'nouvelle' })}>
            <SparklesIcon className="h-5 w-5" aria-hidden="true" />Nouvelle partie
          </button>
        </div>
      ) : (
        <p id="attendreHote" className="mt-4 text-doux">L'hôte décide de la suite…</p>
      )}
    </section>
  );
}
