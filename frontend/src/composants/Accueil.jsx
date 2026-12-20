import { useState } from 'react';
import { AcademicCapIcon, ArrowRightIcon, CalendarDaysIcon, PlayIcon, UsersIcon } from '@heroicons/react/24/solid';
import { carte, principal, secondaire } from '../ui.js';
import Ampoule from './Ampoule.jsx';
import { defiDuJour } from '../defi.js';

const champ = 'mt-1.5 block w-full rounded-xl border-2 border-slate-300 bg-white p-3.5 text-lg text-encre placeholder:text-slate-400';

export default function Accueil({ entrer, signaler, reviser }) {
  const [pseudo, setPseudo] = useState('');
  const [code, setCode] = useState('');
  const fait = defiDuJour();

  function valider(type) {
    if (!pseudo.trim()) { signaler('Écris ton pseudo.'); return; }
    if (type === 'defi' && fait) { signaler(`Défi du jour déjà joué : ${fait.score} points. Reviens demain !`); return; }
    if (type === 'rejoindre' && !/^\d{4}$/.test(code.trim())) { signaler('Le code a 4 chiffres.'); return; }
    entrer(type, pseudo.trim(), code.trim());
  }

  return (
    <section id="accueil" className="mx-auto max-w-[440px] pt-4 text-center">
      <Ampoule rayons className="mx-auto h-56 drop-shadow-[0_0_30px_rgb(255_194_51/.55)]" />
      <h1 className="pl-3 text-5xl font-black tracking-[.3em] text-or drop-shadow-[0_4px_0_rgb(0_0_0/.35)] sm:text-6xl">ERUDIT</h1>
      <p className="mb-5 mt-1 text-white/90">Le quiz où seul le plus savant reste debout</p>

      <form className={carte} onSubmit={e => { e.preventDefault(); valider(code ? 'rejoindre' : 'creer'); }}>
        <label className="mt-2 block text-left font-bold">Ton pseudo
          <input id="pseudo" type="text" value={pseudo} maxLength={15} autoComplete="nickname"
                 className={champ} onChange={e => setPseudo(e.target.value)} />
        </label>
        <button type="button" id="creer" className={`${principal} mt-3 w-full`} onClick={() => valider('creer')}>
          <PlayIcon className="h-5 w-5" aria-hidden="true" />Créer une partie
        </button>
        <button type="button" id="defi" className={`${secondaire} mt-3 w-full`} onClick={() => valider('defi')}>
          <CalendarDaysIcon className="h-5 w-5" aria-hidden="true" />
          {fait ? `Défi du jour : ${fait.score} pts (reviens demain)` : 'Défi du jour (solo, 10 questions)'}
        </button>
        <p className="my-4 flex items-center gap-3 text-sm font-bold text-doux before:h-0.5 before:flex-1 before:bg-slate-200 after:h-0.5 after:flex-1 after:bg-slate-200">
          ou rejoins tes amis
        </p>
        <label className="block text-left font-bold">Code de la partie
          <input id="code" type="text" value={code} maxLength={4} inputMode="numeric" placeholder="1234"
                 className={champ} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
        </label>
        <button type="button" id="rejoindre" className={`${secondaire} mt-3 w-full`} onClick={() => valider('rejoindre')}>
          Rejoindre<ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>

      <div className={`${carte} mt-4 text-left`}>
        <p className="font-extrabold">Préparer l'examen d'administration réseau</p>
        <p className="mb-3 text-sm text-doux">318 QCM en 15 exposés, dans l'ordre, avec les explications. Seul (sans pseudo) ou en groupe avec un code, comme une partie.</p>
        <button type="button" id="reviser" className={`${secondaire} w-full`} onClick={reviser}>
          <AcademicCapIcon className="h-5 w-5" aria-hidden="true" />Réviser : administration réseau
        </button>
        <button type="button" id="creer-revision" className={`${secondaire} mt-2.5 w-full`} onClick={() => valider('creerRevision')}>
          <UsersIcon className="h-5 w-5" aria-hidden="true" />Réviser en groupe (crée une salle)
        </button>
        <p className="mt-1.5 text-xs text-doux">Pour rejoindre une salle de révision, utilise « Rejoindre » avec son code.</p>
      </div>

      <details className="mt-4 rounded-2xl bg-white/10 px-4 py-2.5 text-left backdrop-blur">
        <summary className="cursor-pointer font-extrabold">Comment jouer ?</summary>
        <ul className="mt-2 space-y-2 leading-snug">
          <li><b>2 joueurs :</b> Coup fatal direct.</li>
          <li><b>3 joueurs :</b> Coup d'envoi puis Coup fatal.</li>
          <li><b>4 joueurs :</b> Coup d'envoi, Coup par coup, Coup fatal.</li>
          <li><b>5 à 8 :</b> sélection (5 questions pour tous), les 4 meilleurs continuent.</li>
          <li><b>Jauge :</b> deux erreurs te mettent au rouge. Tu défies alors un adversaire : l'un de vous deux sort.</li>
          <li><b>Seul ?</b> Crée une partie et ajoute des robots.</li>
        </ul>
      </details>
    </section>
  );
}
