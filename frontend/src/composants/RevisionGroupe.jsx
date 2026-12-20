import { useEffect, useState } from 'react';
import { AcademicCapIcon, ArrowRightIcon, CheckCircleIcon, ClockIcon, FlagIcon, ForwardIcon, StarIcon, TrophyIcon, UsersIcon, XCircleIcon } from '@heroicons/react/24/solid';
import { carte, principal, secondaire } from '../ui.js';
import { jouer, vibrer } from '../son.js';
import { ETATS } from './RevisionQuestion.jsx';
import { Interrupteur } from './RevisionEcrans.jsx';

const LETTRES = ['A', 'B', 'C', 'D'];

/** Révision en groupe : le serveur est l'arbitre, ce composant affiche la vue reçue et envoie des actions. */
export default function RevisionGroupe({ vue, envoyer }) {
  // sons et vibrations aux changements de situation
  useEffect(() => {
    if (vue.phase === 'REVELATION') {
      const ok = vue.revelation && vue.revelation.monOk;
      if (ok === true) { jouer('bonne'); vibrer('bonne'); } else if (ok === false) { jouer('mauvaise'); vibrer('mauvaise'); }
    } else if (vue.phase === 'TRANSITION') jouer('annonce');
    else if (vue.phase === 'FIN') jouer('fin');
  }, [vue.phase, vue.numero]);   // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section id="groupe" data-phase={vue.phase} className="mx-auto max-w-2xl">
      <Participants vue={vue} />
      {vue.phase === 'ATTENTE' && <Salle vue={vue} envoyer={envoyer} />}
      {vue.phase === 'QUESTION' && <Question key={vue.numero} vue={vue} envoyer={envoyer} />}
      {vue.phase === 'REVELATION' && <Revelation vue={vue} envoyer={envoyer} />}
      {vue.phase === 'TRANSITION' && <Transition vue={vue} envoyer={envoyer} />}
      {vue.phase === 'FIN' && <Fin vue={vue} envoyer={envoyer} />}
    </section>
  );
}

function Participants({ vue }) {
  const question = vue.phase === 'QUESTION';
  const nb = vue.participants.filter(p => p.aRepondu).length;
  return (
    <div className="mb-3">
      <p className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-white/90">
        <UsersIcon className="h-5 w-5" aria-hidden="true" />{vue.participants.length} participant{vue.participants.length > 1 ? 's' : ''}
        <span className="ml-auto rounded-full bg-white/15 px-2.5 py-0.5">Salle {vue.code}</span>
      </p>
      <ul id="participants" className="flex flex-wrap gap-1.5">
        {vue.participants.map(p => (
          <li key={p.pseudo} data-pseudo={p.pseudo} data-repondu={p.aRepondu}
              className={'inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ' +
                (!p.connecte ? 'bg-white/20 text-white/60 line-through' :
                  vue.phase === 'REVELATION' ? (p.ok === true ? 'bg-vert text-white' : p.ok === false ? 'bg-rouge text-white' : 'bg-white/80 text-encre') :
                  question && p.aRepondu ? 'bg-vert text-white' : 'bg-white text-encre')}>
            {p.hote && <StarIcon className="h-4 w-4 text-or" aria-label="hôte" />}
            {p.pseudo}{p.pseudo === vue.moi ? ' (moi)' : ''}
            {question && p.aRepondu && <CheckCircleIcon className="h-4 w-4" aria-label="a répondu" />}
          </li>
        ))}
      </ul>
      {question && <p id="compteur" className="mt-1.5 text-sm font-bold text-white/90">{nb}/{vue.participants.filter(p => p.connecte).length} ont répondu</p>}
    </div>
  );
}

// ------------------------------------------------------------------ salle d'attente
function Salle({ vue, envoyer }) {
  const r = vue.reglages;
  const regler = changement => envoyer({ type: 'rv-regler', expose: r.expose, enchainer: r.enchainer, strict: r.strict, ...changement });
  const exposeChoisi = vue.exposes.find(e => e.numero === r.expose);
  return (
    <div className={carte}>
      <p className="text-center text-sm font-bold text-doux">Code à donner à tes camarades</p>
      <p id="rv-code" className="text-center text-6xl font-black tracking-[.2em] text-encre">{vue.code}</p>
      <h2 className="mt-4 flex items-center gap-2 text-xl font-black"><AcademicCapIcon className="h-6 w-6" aria-hidden="true" />Révision en groupe</h2>
      <p className="mb-3 text-sm text-doux">Tout le monde voit la même question. Chacun répond, puis les réponses et l'explication s'affichent pour tous.</p>

      <label className="block font-bold">Exposé de départ
        <select id="rv-expose" value={r.expose} disabled={!vue.hote} onChange={e => regler({ expose: Number(e.target.value) })}
                className="mt-1.5 block w-full rounded-xl border-2 border-slate-300 bg-white p-3 text-encre disabled:bg-slate-100">
          {vue.exposes.map(e => <option key={e.numero} value={e.numero}>{e.numero}. {e.titre} ({e.nb} questions)</option>)}
        </select>
      </label>
      <div className="mt-2">
        {vue.hote ? (
          <>
            <Interrupteur id="rv-enchainer" actif={r.enchainer} onClick={() => regler({ enchainer: !r.enchainer })}
                          titre="Enchaîner les exposés suivants" aide="Sinon, la séance s'arrête à la fin de l'exposé choisi." />
            <Interrupteur id="rv-strict" actif={r.strict} onClick={() => regler({ strict: !r.strict })}
                          titre="Mode examen pour les choix multiples" aide="Exposé OpenLDAP : cocher toutes les bonnes réponses avant de valider." />
          </>
        ) : (
          <p id="rv-resume" className="rounded-xl bg-slate-100 p-3 text-sm font-bold">
            Réglé par l'hôte : exposé {r.expose}{exposeChoisi ? ` (${exposeChoisi.titre})` : ''} · {r.enchainer ? 'exposés enchaînés' : 'un seul exposé'} · {r.strict ? 'mode examen' : 'un clic'}
          </p>
        )}
      </div>
      {vue.hote ? (
        <button id="rv-lancer" className={`${principal} mt-3 w-full`} onClick={() => envoyer({ type: 'rv-lancer' })}>
          <ForwardIcon className="h-5 w-5" aria-hidden="true" />Lancer la révision
        </button>
      ) : (
        <p id="rv-attente" className="mt-3 flex items-center justify-center gap-2 font-bold text-doux"><ClockIcon className="h-5 w-5" aria-hidden="true" />En attente de l'hôte…</p>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ entête de question
function Entete({ vue }) {
  const e = vue.expose;
  return (
    <div className="mb-3">
      <p id="expose-titre" className="text-lg font-black leading-tight">Exposé {e.numero} · {e.titre}</p>
      <div className="mt-1.5 flex items-center gap-3">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-or transition-all" style={{ width: (100 * vue.rangExpose) / vue.totalExpose + '%' }} />
        </div>
        <span id="rang" className="text-sm font-extrabold">{vue.rangExpose}/{vue.totalExpose}</span>
      </div>
    </div>
  );
}

function Tuile({ i, place, texte, etat, onClick, disabled, pressed, nb, Icone }) {
  return (
    <button id={'prop-' + LETTRES[place]} data-orig={i} data-etat={etat} type="button" disabled={disabled} aria-pressed={pressed}
            onClick={onClick}
            className={`prop flex w-full items-start gap-3 rounded-2xl border-[3px] px-3.5 py-3 text-left font-bold shadow-[0_4px_0_rgb(0_0_0/.2)] transition disabled:cursor-default ${ETATS[etat]}`}>
      <b aria-hidden="true" className={'grid h-8 w-8 flex-none place-items-center rounded-lg ' +
        (etat === 'bon' || etat === 'faux' || etat === 'oublie' ? 'bg-white/25 text-white' : etat === 'selection' ? 'bg-or text-encre' : 'bg-indigo-100 text-indigo-900')}>{LETTRES[place]}</b>
      <span className="min-w-0 flex-1 break-words pt-0.5">{texte}</span>
      {nb != null && <span data-nb className="flex-none rounded-full bg-black/20 px-2 py-0.5 text-xs font-extrabold">{nb}</span>}
      {Icone && <Icone className="h-7 w-7 flex-none" aria-hidden="true" />}
    </button>
  );
}

// ------------------------------------------------------------------ question
function Question({ vue, envoyer }) {
  const q = vue.question;
  const [coches, setCoches] = useState([]);
  const repondu = q.maReponse != null;
  const choisis = repondu ? q.maReponse : coches;
  const envoyerReponse = reponses => envoyer({ type: 'rv-repondre', numero: vue.numero, reponses });
  const cliquer = i => {
    if (repondu) return;
    if (q.strict) setCoches(c => (c.includes(i) ? c.filter(x => x !== i) : [...c, i]));
    else envoyerReponse([i]);
  };
  return (
    <>
      <Entete vue={vue} />
      <div className={`${carte} mb-3`}>
        {vue.expose.multiple && <p className="mb-2 inline-block rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wide text-indigo-700">Choix multiples · 1 à 3 bonnes réponses</p>}
        <h2 id="enonce" className="text-xl font-extrabold leading-snug">{q.enonce}</h2>
        {q.strict && !repondu && <p id="consigne" className="mt-2 text-sm font-bold text-doux">Coche toutes les bonnes réponses, puis valide.</p>}
      </div>
      <div id="choix" className="space-y-2.5">
        {q.options.map((texte, i) => (
          <Tuile key={i} i={i} place={i} texte={texte} disabled={repondu} pressed={q.strict ? choisis.includes(i) : undefined}
                 etat={choisis.includes(i) ? 'selection' : repondu ? 'efface' : 'neutre'} onClick={() => cliquer(i)} />
        ))}
      </div>
      {q.strict && !repondu && (
        <button id="valider" className={`${principal} mt-3 w-full`} disabled={coches.length === 0} onClick={() => envoyerReponse(coches)}>Valider ma réponse</button>
      )}
      {repondu && <p id="attente-autres" className="mt-3 flex items-center justify-center gap-2 font-bold"><ClockIcon className="h-5 w-5" aria-hidden="true" />Réponse envoyée, on attend les autres…</p>}
      {vue.hote && (
        <button id="rv-reveler" className={`${secondaire} mt-3 w-full`} onClick={() => envoyer({ type: 'rv-reveler', numero: vue.numero })}>
          Révéler maintenant
        </button>
      )}
    </>
  );
}

// ------------------------------------------------------------------ révélation
function Revelation({ vue, envoyer }) {
  const q = vue.question, r = vue.revelation, mienne = q.maReponse || [];
  const etat = i => r.bonnes.includes(i) ? (mienne.includes(i) ? 'bon' : 'oublie') : mienne.includes(i) ? 'faux' : 'efface';
  const dernier = vue.rang >= vue.total;
  return (
    <>
      <Entete vue={vue} />
      <div className={`${carte} mb-3`}><h2 id="enonce" className="text-xl font-extrabold leading-snug">{q.enonce}</h2></div>
      <div id="choix" className="space-y-2.5">
        {q.options.map((texte, i) => {
          const e = etat(i);
          return <Tuile key={i} i={i} place={i} texte={texte} etat={e} disabled nb={r.comptes[i]}
                        Icone={e === 'bon' || e === 'oublie' ? CheckCircleIcon : e === 'faux' ? XCircleIcon : null} />;
        })}
      </div>
      <div className={`${carte} mt-3 space-y-2`}>
        <p id="resultat" role="status" className="font-extrabold">
          {r.monOk === true ? 'Bonne réponse !' : r.monOk === false ? (r.bonnes.length > 1 ? `Raté. Les ${r.bonnes.length} bonnes réponses sont en vert.` : 'Raté. La bonne réponse est en vert.') : 'Tu n\'as pas répondu à cette question.'}
        </p>
        <p id="qui" className="text-sm">
          <b className="text-vert">Justes ({r.justes.length}) :</b> {r.justes.join(', ') || '—'}<br />
          <b className="text-rouge">Ratés ({r.rates.length}) :</b> {r.rates.join(', ') || '—'}
        </p>
        <p id="explication" className="rounded-xl bg-amber-50 p-3 text-sm leading-snug"><b>Explication : </b>{r.explication}</p>
      </div>
      {vue.hote ? (
        <button id="rv-suivant" className={`${principal} mt-3 w-full`} onClick={() => envoyer({ type: 'rv-suivant', numero: vue.numero })}>
          {dernier ? 'Terminer' : 'Question suivante'}<ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : <p className="mt-3 text-center text-sm font-bold text-white/90">L'hôte fait avancer le groupe.</p>}
    </>
  );
}

// ------------------------------------------------------------------ entre deux exposés
function Bilan({ titre, b }) {
  const pc = b.repondues ? Math.round((100 * b.reussies) / b.repondues) : 0;
  return (
    <div className="rounded-2xl bg-slate-100 p-3 text-center">
      <p className="text-sm font-bold text-doux">{titre}</p>
      <p className="text-3xl font-black">{b.reussies}/{b.repondues}</p>
      <p className="text-sm font-extrabold">{pc} %</p>
    </div>
  );
}

function Transition({ vue, envoyer }) {
  const t = vue.transition;
  return (
    <div id="transition" className={`${carte} text-center`}>
      <FlagIcon className="mx-auto h-10 w-10 text-or" aria-hidden="true" />
      {t.fini ? (
        <>
          <h2 className="mt-1 text-2xl font-black">Exposé {t.fini.numero} terminé</h2>
          <p className="text-doux">{t.fini.titre}</p>
          <div className="mt-3 grid grid-cols-2 gap-3"><Bilan titre="Le groupe" b={t.groupe} /><Bilan titre="Moi" b={t.moi} /></div>
        </>
      ) : <h2 className="mt-1 text-2xl font-black">C'est parti !</h2>}
      {t.suivant && (
        <p id="annonce-suivant" className="mt-4 rounded-xl bg-indigo-50 p-3 font-extrabold text-indigo-900">
          {t.fini ? 'Prochain exposé' : 'Exposé'} : n°{t.suivant.numero} sur 15<br />{t.suivant.titre}<br />
          <span className="text-sm font-bold">{t.suivant.nb} questions{t.suivant.multiple ? ' · choix multiples' : ''}</span>
        </p>
      )}
      {vue.hote ? (
        <button id="rv-suivant" className={`${principal} mt-4 w-full`} onClick={() => envoyer({ type: 'rv-suivant', numero: vue.numero })}>
          Continuer<ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : <p className="mt-4 text-sm font-bold text-doux">L'hôte fait avancer le groupe.</p>}
    </div>
  );
}

// ------------------------------------------------------------------ fin
function Fin({ vue, envoyer }) {
  const f = vue.fin;
  return (
    <div id="fin-groupe" className="space-y-3">
      <div className={carte}>
        <h2 className="flex items-center gap-2 text-2xl font-black"><TrophyIcon className="h-7 w-7 text-or" aria-hidden="true" />Révision terminée</h2>
        <ol id="classement" className="mt-2 space-y-1">
          {f.classement.map((l, i) => (
            <li key={l.pseudo} className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 font-bold">
              <span className="w-6 text-doux">{i + 1}.</span><span className="flex-1">{l.pseudo}{l.pseudo === vue.moi ? ' (moi)' : ''}</span>
              <span>{l.reussies}/{l.repondues}</span>
            </li>
          ))}
        </ol>
      </div>
      {f.plusRatees.length > 0 && (
        <div className={carte}>
          <h3 className="font-black">Les plus ratées par le groupe</h3>
          <ul id="plus-ratees" className="mt-2 space-y-2 text-sm">
            {f.plusRatees.map(r => <li key={r.id}><b className="text-rouge">{r.pourcent} %</b> · exposé {r.expose} · {r.enonce}</li>)}
          </ul>
        </div>
      )}
      <div className={carte}>
        <h3 className="font-black">Par exposé</h3>
        <ul id="par-expose" className="mt-2 space-y-1 text-sm">
          {f.parExpose.map(p => <li key={p.numero} className="flex gap-2"><span className="flex-1">{p.numero}. {p.titre}</span><b>{p.reussies}/{p.repondues}</b></li>)}
        </ul>
      </div>
      {vue.hote
        ? <button id="rv-retour" className={`${principal} w-full`} onClick={() => envoyer({ type: 'rv-retour' })}>Retour à la salle</button>
        : <p className="text-center text-sm font-bold text-white/90">L'hôte peut relancer une séance.</p>}
    </div>
  );
}
