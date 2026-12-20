import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRightIcon, CheckCircleIcon, LightBulbIcon, ListBulletIcon, XCircleIcon } from '@heroicons/react/24/solid';
import { memeEnsemble, ordrePropositions } from '../revision/donnees.js';
import { carte, discret, principal } from '../ui.js';

const LETTRES = 'ABCD';

export const ETATS = {
  neutre: 'border-transparent bg-white text-encre enabled:hover:border-or',
  selection: 'border-or bg-amber-50 text-encre',
  bon: 'border-white bg-vert text-white animate-pop',
  oublie: 'border-dashed border-white bg-vert/75 text-white',
  faux: 'border-white bg-rouge text-white animate-secousse',
  efface: 'border-transparent bg-white/60 text-slate-500',
};

function message(q, strict, choisis, ok) {
  const n = q.bonnes.length;
  if (!strict) {
    if (ok) return n > 1 ? `Bonne réponse ! Il y avait ${n} bonnes réponses : elles sont toutes en vert.` : 'Bonne réponse !';
    return n > 1 ? `Raté. Les ${n} bonnes réponses sont en vert.` : 'Raté. La bonne réponse est en vert.';
  }
  if (ok) return n > 1 ? `Parfait : tu as trouvé les ${n} bonnes réponses.` : 'Parfait : tu as trouvé la bonne réponse.';
  const trouvees = choisis.filter(i => q.bonnes.includes(i)).length;
  const fausses = choisis.length - trouvees;
  return `Raté : ${trouvees}/${n} bonne${n > 1 ? 's' : ''} réponse${n > 1 ? 's' : ''} trouvée${n > 1 ? 's' : ''}` +
    (fausses > 0 ? `, ${fausses} proposition${fausses > 1 ? 's' : ''} fausse${fausses > 1 ? 's' : ''} cochée${fausses > 1 ? 's' : ''}` : '') + '.';
}

export default function RevisionQuestion({ q, expose, session, reglages, total, onReponse, onSuivant, onSommaire }) {
  const ordre = useMemo(() => ordrePropositions(q, reglages.melange), [q.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  // en mode examen, TOUTES les questions d'un exposé à choix multiples se cochent (on ne révèle pas lesquelles ont une seule bonne réponse)
  const strict = reglages.strict && expose.multiple;
  const [choisis, setChoisis] = useState([]);
  const [valide, setValide] = useState(false);
  const [ok, setOk] = useState(false);
  const suivantRef = useRef(null);

  const revue = session.mode === 'erreurs';
  const dernier = session.pos === session.file.length - 1;
  const fait = expose.questions.length;
  const avance = revue ? session.pos + (valide ? 1 : 0) : q.rang - 1 + (valide ? 1 : 0);
  const sur = revue ? session.file.length : fait;

  function valider(liste) {
    if (valide || liste.length === 0) return;
    const juste = strict ? memeEnsemble(liste, q.bonnes) : q.bonnes.includes(liste[0]);
    setChoisis(liste); setOk(juste); setValide(true);
    onReponse(q, juste);
  }
  function cliquer(orig) {
    if (valide) return;
    if (strict) setChoisis(c => (c.includes(orig) ? c.filter(x => x !== orig) : [...c, orig]));
    else valider([orig]);
  }

  // raccourcis clavier : A à D (ou 1 à 4) pour répondre, Entrée pour valider puis passer à la suite
  useEffect(() => {
    function touche(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        const bouton = e.target.closest ? e.target.closest('button') : null;
        if (bouton && !bouton.classList.contains('prop')) return;      // les autres boutons gèrent déjà Entrée
        e.preventDefault();                                            // sur une proposition cochée : Entrée valide
        if (!valide) { if (strict) valider(choisis); } else onSuivant();
        return;
      }
      if (e.key.length !== 1) return;
      const lettre = LETTRES.indexOf(e.key.toUpperCase());
      const place = lettre >= 0 ? lettre : '1234'.indexOf(e.key);
      if (place >= 0 && place < ordre.length) cliquer(ordre[place]);
    }
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  });

  useEffect(() => { if (valide && suivantRef.current) suivantRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [valide]);

  function etat(orig) {
    const bonne = q.bonnes.includes(orig), pris = choisis.includes(orig);
    if (!valide) return pris ? 'selection' : 'neutre';
    if (bonne) return pris || !strict ? 'bon' : 'oublie';
    return pris ? 'faux' : 'efface';
  }

  return (
    <section id="revision-question" className="mx-auto max-w-3xl">
      <div className="mb-2 flex items-center justify-between gap-2">
        <button id="sommaire" className={discret} onClick={onSommaire}>
          <ListBulletIcon className="h-5 w-5" aria-hidden="true" />Sommaire
        </button>
        <p id="compteur" className="text-sm font-bold text-white/90">Question {q.global}/{total}</p>
      </div>

      <div className="mb-3">
        <p id="expose-titre" className="text-lg font-black leading-tight">Exposé {expose.numero} · {expose.titre}</p>
        <div className="mt-1.5 flex items-center gap-3">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuemin={0} aria-valuemax={sur} aria-valuenow={avance}>
            <div className="h-full rounded-full bg-or transition-all" style={{ width: (100 * avance) / sur + '%' }} />
          </div>
          <span id="rang" className="text-sm font-extrabold">{revue ? `Erreur ${session.pos + 1}/${sur}` : `${q.rang}/${sur}`}</span>
        </div>
      </div>

      <div className={`${carte} mb-3`}>
        {expose.multiple && (
          <p className="mb-2 inline-block rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wide text-indigo-700">
            Choix multiples · 1 à 3 bonnes réponses
          </p>
        )}
        <h2 id="enonce" className="text-xl font-extrabold leading-snug">{q.enonce}</h2>
        {strict && !valide && <p id="consigne" className="mt-2 text-sm font-bold text-doux">Coche toutes les bonnes réponses, puis valide.</p>}
      </div>

      <div id="choix" className="space-y-2.5">
        {ordre.map((orig, place) => {
          const e = etat(orig);
          const Icone = valide && (e === 'bon' || e === 'oublie') ? CheckCircleIcon : valide && e === 'faux' ? XCircleIcon : null;
          return (
            <button key={orig} id={'prop-' + LETTRES[place]} data-orig={orig} data-etat={e} type="button"
                    disabled={valide} aria-pressed={strict ? choisis.includes(orig) : undefined}
                    onClick={() => cliquer(orig)}
                    className={`prop flex w-full items-start gap-3 rounded-2xl border-[3px] px-3.5 py-3 text-left font-bold shadow-[0_4px_0_rgb(0_0_0/.2)] transition animate-entree disabled:cursor-default ${ETATS[e]}`}
                    style={{ animationDelay: place * 50 + 'ms' }}>
              <b aria-hidden="true" className={'grid h-8 w-8 flex-none place-items-center rounded-lg ' +
                (e === 'bon' || e === 'faux' || e === 'oublie' ? 'bg-white/25 text-white' : e === 'selection' ? 'bg-or text-encre' : 'bg-indigo-100 text-indigo-900')}>
                {LETTRES[place]}
              </b>
              <span className="min-w-0 flex-1 break-words pt-0.5">
                {q.options[orig]}
                {valide && choisis.includes(orig) && <small className="ml-2 inline-block rounded-full bg-black/20 px-2 py-0.5 text-xs font-extrabold uppercase">ta réponse</small>}
                {valide && e === 'oublie' && <small className="ml-2 inline-block rounded-full bg-black/20 px-2 py-0.5 text-xs font-extrabold uppercase">oubliée</small>}
              </span>
              {Icone && <Icone className="h-7 w-7 flex-none" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {strict && !valide && (
        <button id="valider" className={`${principal} mt-3 w-full`} disabled={choisis.length === 0} onClick={() => valider(choisis)}>
          Valider ma réponse
        </button>
      )}

      {valide && (
        <div className="mt-3 space-y-3">
          <p id="resultat" role="status"
             className={'flex items-start gap-2 rounded-2xl p-3 text-lg font-extrabold ' + (ok ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900')}>
            {ok ? <CheckCircleIcon className="h-7 w-7 flex-none" aria-hidden="true" /> : <XCircleIcon className="h-7 w-7 flex-none" aria-hidden="true" />}
            <span>{message(q, strict, choisis, ok)}</span>
          </p>
          <div id="explication" className={`${carte} !p-4`}>
            <p className="mb-1 flex items-center gap-2 font-black text-indigo-700">
              <LightBulbIcon className="h-5 w-5" aria-hidden="true" />Explication
            </p>
            <p className="leading-snug">{q.explication}</p>
          </div>
          <button id="suivant" ref={suivantRef} className={`${principal} w-full`} onClick={onSuivant} autoFocus>
            {dernier ? 'Terminer' : 'Question suivante'}<ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
