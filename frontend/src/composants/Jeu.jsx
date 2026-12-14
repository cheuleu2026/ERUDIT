import { BoltIcon, CheckCircleIcon, CursorArrowRaysIcon, EyeIcon, XCircleIcon } from '@heroicons/react/24/solid';
import { useReste } from '../hooks/useJeu.js';
import { useTic } from '../hooks/useEffets.js';
import { LETTRES, MANCHES, PALETTE, nomTheme } from '../outils.js';
import Joueurs from './Joueurs.jsx';
import Minuteur from './Minuteur.jsx';
import Media from './Media.jsx';

const ETATS = {
  '': '',
  mien: '!opacity-100 outline outline-[5px] outline-or',
  bon: '!bg-vert !opacity-100 outline outline-[5px] outline-white animate-pop',
  faux: '!bg-rouge !opacity-100 animate-secousse',
  efface: 'opacity-25',
  prise: '!bg-slate-800 !text-slate-500 !opacity-100 line-through shadow-none saturate-0',
};

function Tuile({ i, texte, actif, etat, onClick, lettre = true, icone: Icone }) {
  return (
    <button onClick={onClick} disabled={!actif}
            className={'tuile flex min-h-[72px] items-center gap-3 rounded-2xl px-3.5 py-3 text-left font-extrabold text-white shadow-[0_4px_0_rgb(0_0_0/.28)] transition animate-entree break-words enabled:hover:brightness-110 enabled:active:translate-y-[3px] enabled:active:shadow-[0_1px_0_rgb(0_0_0/.28)] disabled:opacity-80 sm:min-h-[84px] ' + ETATS[etat]}
            style={{ background: PALETTE[i % PALETTE.length], animationDelay: i * 60 + 'ms' }}>
      {lettre && <b aria-hidden="true" className="hidden h-[34px] w-[34px] flex-none place-items-center rounded-lg bg-white/25 sm:grid">{LETTRES[i]}</b>}
      {Icone && <Icone className="h-6 w-6 flex-none" aria-hidden="true" />}
      <span>{texte}</span>
    </button>
  );
}

function Info({ vue, rev, selection, elimine, libre }) {
  const ligne = (Icone, texte, couleur = '') => (
    <><Icone className={`h-6 w-6 ${couleur}`} aria-hidden="true" />{texte}</>
  );
  if (rev) {
    if (!selection) return vue.message;
    if (elimine) return 'Réponse affichée';
    return vue.monChoix === rev.bonne ? ligne(CheckCircleIcon, 'Bravo !', 'text-emerald-300') : ligne(XCircleIcon, 'Raté', 'text-rose-300');
  }
  if (elimine) return ligne(EyeIcon, 'Tu es éliminé : regarde la suite');
  if (selection) return libre ? 'Réponds vite !' : 'Réponse enregistrée, attends les autres';
  return vue.actif === vue.moi ? ligne(CursorArrowRaysIcon, 'À TOI DE JOUER !', 'text-or') : `Au tour de ${vue.actif}`;
}

export default function Jeu({ vue, recu, verrou, repondre }) {
  const reste = useReste(vue, recu);
  const [titre, regle] = MANCHES[vue.defi ? 'DEFI' : vue.phase];
  const selection = vue.phase === 'SELECTION';
  const rev = vue.revelation;
  const moi = vue.joueurs.find(j => j.pseudo === vue.moi);
  const elimine = moi ? moi.elimine : true;
  const dejaRepondu = verrou && verrou.numero === vue.numero;
  const libre = !rev && !elimine && !dejaRepondu && (selection ? vue.monChoix == null : vue.actif === vue.moi);
  useTic(reste, libre);

  // la clef change avec la question : les tuiles rejouent alors leur animation d'entrée
  const clef = vue.phase + '|' + vue.enonce + '|' + vue.choix.join('|');
  let tuiles;
  if (vue.phase === 'CHOIX') {
    tuiles = vue.joueurs.filter(j => !j.elimine && j.pseudo !== vue.actif).map((j, i) => (
      <Tuile key={j.pseudo} i={i} texte={j.pseudo} lettre={false} icone={BoltIcon} actif={libre}
             etat={dejaRepondu && verrou.choix === j.pseudo ? 'mien' : ''}
             onClick={() => repondre({ type: 'choisir', numero: vue.numero, cible: j.pseudo }, j.pseudo)} />
    ));
  } else {
    tuiles = vue.choix.map((texte, i) => {
      let etat = '';
      if (vue.pris.includes(i)) etat = 'prise';
      if ((selection && vue.monChoix === i) || (dejaRepondu && verrou.choix === i)) etat = 'mien';
      if (rev) {
        if (vue.phase === 'PAR_COUP') {
          if (i === rev.choisi) etat = rev.juste ? 'bon' : 'faux';
          else if (i === rev.bonne) etat = 'faux';
        } else if (i === rev.bonne) etat = 'bon';
        else if (i === rev.choisi || (selection && i === vue.monChoix)) etat = 'faux';
        else etat = 'efface';
      }
      return (
        <Tuile key={i} i={i} texte={texte} etat={etat} actif={libre && !vue.pris.includes(i)}
               onClick={() => repondre({ type: 'repondre', numero: vue.numero, choix: i }, i)} />
      );
    });
  }

  return (
    <section id="jeu">
      <div className="my-1.5 mb-3 flex items-center justify-between gap-3">
        <div>
          <p id="manche" className="text-xl font-black uppercase tracking-wide">{titre}{selection ? ` · ${vue.rang}/${vue.total}` : ''}</p>
          <p className="mt-0.5 text-sm text-white/85">{regle}</p>
        </div>
        <Minuteur reste={reste} duree={vue.duree} visible={vue.reste > 0} />
      </div>
      <Joueurs vue={vue} reste={reste} />
      <div id="question" className="flex min-h-[120px] flex-col justify-center gap-2 rounded-3xl bg-white p-5 text-center text-encre shadow-2xl shadow-black/30">
        {vue.theme && (
          <p className="self-center rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wide text-indigo-700">
            {nomTheme(vue.theme)}
          </p>
        )}
        <h2 id="enonce" className="text-xl font-extrabold leading-snug sm:text-3xl">{vue.enonce}</h2>
        {(vue.image || vue.audio) && <Media image={vue.image} audio={vue.audio} />}
      </div>
      <p id="info" aria-live="polite" className="my-3 flex min-h-[1.6em] items-center justify-center gap-2 text-center text-lg font-extrabold">
        <Info vue={vue} rev={rev} selection={selection} elimine={elimine} libre={libre} />
      </p>
      <div id="choix" key={clef} className="grid grid-cols-2 gap-2.5">{tuiles}</div>
    </section>
  );
}
