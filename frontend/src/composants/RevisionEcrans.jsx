import { AcademicCapIcon, ArrowPathIcon, ArrowRightIcon, CheckIcon, FlagIcon, PlayIcon, TrashIcon, TrophyIcon } from '@heroicons/react/24/solid';
import { bilan, pourcent } from '../revision/progression.js';
import { carte, discret, principal, secondaire } from '../ui.js';

/** Barre à deux tons : réussies (vert), erreurs (rouge), reste à faire (gris). */
function Barre({ b, grande = false }) {
  const t = b.total || 1;
  return (
    <div className={`flex w-full overflow-hidden rounded-full bg-slate-200 ${grande ? 'h-4' : 'h-2.5'}`}
         role="img" aria-label={`${b.reussies} réussies, ${b.erreurs} erreurs, sur ${b.total} questions`}>
      <span className="bg-vert transition-all" style={{ width: (100 * b.reussies) / t + '%' }} />
      <span className="bg-rouge transition-all" style={{ width: (100 * b.erreurs) / t + '%' }} />
    </div>
  );
}

function appreciation(pc) {
  if (pc >= 90) return 'Excellent : cet exposé est maîtrisé.';
  if (pc >= 70) return 'Bien : il reste quelques points à revoir.';
  if (pc >= 50) return 'Moyen : relis les explications des questions ratées.';
  return 'À retravailler : refais cet exposé avant l\'examen.';
}

export function Interrupteur({ id, actif, onClick, titre, aide }) {
  return (
    <button id={id} type="button" role="switch" aria-checked={actif} onClick={onClick}
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-slate-50">
      <span aria-hidden="true" className={'relative h-7 w-12 flex-none rounded-full transition ' + (actif ? 'bg-vert' : 'bg-slate-300')}>
        <span className={'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ' + (actif ? 'left-[22px]' : 'left-0.5')} />
      </span>
      <span className="leading-tight"><b className="block">{titre}</b><span className="text-sm text-doux">{aide}</span></span>
    </button>
  );
}

// ------------------------------------------------------------------ sommaire
export function Sommaire({ d, prog, actions }) {
  const g = bilan(d.toutes, prog);
  const derniere = prog.derniere ? d.parId.get(prog.derniere) : null;
  const suivante = derniere ? d.toutes[derniere.global] : d.toutes[0];     // global est numéroté à partir de 1
  const termine = derniere && !suivante;
  const etiquette = !derniere ? 'Commencer par l\'exposé 1'
    : termine ? 'Tout est répondu : refaire un tour complet'
    : `Continuer : exposé ${suivante.expose + 1}, question ${suivante.rang} (${suivante.global}/${g.total})`;

  return (
    <section id="revision" className="mx-auto max-w-3xl pt-2">
      <div className="mb-3 text-center">
        <AcademicCapIcon className="mx-auto h-12 w-12 text-or drop-shadow-lg" aria-hidden="true" />
        <h1 className="text-3xl font-black">Révision : administration réseau</h1>
        <p className="mt-1 text-white/90">{g.total} questions en {d.exposes.length} exposés, dans l'ordre des documents.</p>
      </div>

      <div className={`${carte} mb-4`}>
        <p id="progression" className="mb-2 font-extrabold">
          {g.repondues}/{g.total} questions répondues
          {g.repondues > 0 && <> · {pourcent(g.reussies, g.repondues)} % de réussite</>}
        </p>
        <Barre b={g} grande />
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button id="continuer" className={`${principal} flex-1`} onClick={actions.continuer}>
            <PlayIcon className="h-5 w-5" aria-hidden="true" />{etiquette}
          </button>
          <button id="erreurs" className={secondaire} disabled={g.erreurs === 0} onClick={actions.erreurs}>
            <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />Refaire mes erreurs ({g.erreurs})
          </button>
        </div>
      </div>

      <ol id="exposes" className="space-y-2.5">
        {d.exposes.map(e => {
          const b = bilan(e.questions, prog);
          const fait = b.repondues === b.total;
          return (
            <li key={e.numero} className="flex items-stretch gap-2">
              <button id={'expose-' + e.numero} type="button" onClick={() => actions.expose(e)}
                      className="expose flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white p-3.5 text-left text-encre shadow-[0_4px_0_rgb(0_0_0/.22)] transition hover:-translate-y-0.5 hover:ring-4 hover:ring-or/60">
                <span className={'grid h-11 w-11 flex-none place-items-center rounded-xl text-lg font-black ' +
                  (fait ? 'bg-vert text-white' : 'bg-indigo-100 text-indigo-900')}>
                  {fait ? <CheckIcon className="h-6 w-6" aria-hidden="true" /> : e.numero}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block leading-tight">{e.titre}</b>
                  <span className="mb-1.5 block text-sm text-doux">
                    {b.total} questions{e.multiple ? ' · choix multiples' : ''}
                    {b.repondues > 0 && <> · {b.reussies} réussies, {b.erreurs} erreur{b.erreurs > 1 ? 's' : ''}</>}
                  </span>
                  <Barre b={b} />
                </span>
              </button>
              {b.repondues > 0 && (
                <button type="button" title={`Effacer ma progression de l'exposé ${e.numero}`} aria-label={`Effacer ma progression de l'exposé ${e.numero}`}
                        onClick={() => actions.effacerExpose(e)}
                        className="recommencer grid w-12 flex-none place-items-center rounded-2xl bg-white/15 text-white transition hover:bg-white/25">
                  <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <div id="options-revision" className={`${carte} mt-5 space-y-1`}>
        <h2 className="mb-1 text-xl font-black">Réglages de révision</h2>
        <Interrupteur id="reg-melange" actif={prog.reglages.melange} onClick={() => actions.regler('melange', !prog.reglages.melange)}
                      titre="Mélanger l'ordre des propositions"
                      aide="Évite de retenir « la réponse B ». Les questions du type « Toutes ces réponses » ne sont jamais mélangées." />
        <Interrupteur id="reg-strict" actif={prog.reglages.strict} onClick={() => actions.regler('strict', !prog.reglages.strict)}
                      titre="Mode examen pour les choix multiples"
                      aide="Exposé OpenLDAP : coche toutes les bonnes réponses puis valide. Sinon, un seul clic suffit et les autres bonnes réponses sont révélées." />
        <button id="reg-effacer" type="button" onClick={actions.toutEffacer}
                className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-rouge transition hover:bg-rose-50">
          <TrashIcon className="h-6 w-6 flex-none" aria-hidden="true" />
          <b>Effacer toute ma progression</b>
        </button>
      </div>
      <p className="mt-3 text-center text-sm text-white/80">Ta progression est enregistrée sur cet appareil, dans ce navigateur.</p>
    </section>
  );
}

// ------------------------------------------------------------------ transition entre exposés
export function Transition({ d, ecran, prog, actions }) {
  const { fini, suivant, session } = ecran;
  const b = fini ? bilan(fini.questions, prog) : null;
  const pc = b ? pourcent(b.reussies, b.total) : 0;
  const nb = suivant ? session.file.filter(id => d.parId.get(id).expose === suivant.index).length : 0;
  const revue = session.mode === 'erreurs';

  return (
    <section id="transition" className={`${carte} mx-auto mt-4 max-w-xl text-center`}>
      {fini && (
        <div id="fin-expose">
          <FlagIcon className="mx-auto h-12 w-12 text-or" aria-hidden="true" />
          <p className="mt-1 text-sm font-extrabold uppercase tracking-wide text-doux">Exposé {fini.numero} terminé</p>
          <h2 className="text-2xl font-black leading-tight">{fini.titre}</h2>
          <p id="score-expose" className="mt-2 text-5xl font-black text-indigo-700">{b.reussies}/{b.total}</p>
          <p className="mb-2 font-bold text-doux">{pc} % de réussite</p>
          <Barre b={b} grande />
          <p className="mt-3 font-bold">{appreciation(pc)}</p>
          {b.erreurs > 0 && !revue && (
            <button id="revoir" className={`${secondaire} mt-3`} onClick={() => actions.revoir(fini)}>
              <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />Revoir mes {b.erreurs} erreur{b.erreurs > 1 ? 's' : ''} de cet exposé
            </button>
          )}
          {suivant && <hr className="my-5 border-2 border-dashed border-slate-200" />}
        </div>
      )}
      {suivant && (
        <div id="debut-expose">
          <p className="text-sm font-extrabold uppercase tracking-wide text-doux">
            {fini ? 'Prochain exposé : n°' : 'Exposé n°'}{suivant.numero} sur {d.exposes.length}
          </p>
          <h2 className="text-2xl font-black leading-tight">{suivant.titre}</h2>
          <p className="mt-1 text-doux">
            {revue ? `${nb} question${nb > 1 ? 's' : ''} à revoir` : `${suivant.questions.length} questions`}
            {suivant.multiple && ' · choix multiples (1 à 3 bonnes réponses)'}
          </p>
          <button id="continuer-expose" className={`${principal} mt-4 w-full`} onClick={actions.continuer}>
            Continuer<ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
      <button id="vers-sommaire" className={`${discret} mt-3 !bg-slate-100 !text-encre`} onClick={actions.sommaire}>Sommaire</button>
    </section>
  );
}

// ------------------------------------------------------------------ bilan de fin de parcours
export function Bilan({ d, prog, actions }) {
  const g = bilan(d.toutes, prog);
  const lignes = d.exposes.map(e => ({ e, b: bilan(e.questions, prog) }));
  const faibles = lignes.filter(l => l.b.repondues > 0 && l.b.erreurs > 0)
    .sort((a, c) => pourcent(a.b.reussies, a.b.total) - pourcent(c.b.reussies, c.b.total)).slice(0, 3);
  return (
    <section id="bilan" className={`${carte} mx-auto mt-4 max-w-2xl`}>
      <div className="text-center">
        <TrophyIcon className="mx-auto h-16 w-16 text-or drop-shadow-lg" aria-hidden="true" />
        <h2 className="text-2xl font-black">Parcours terminé</h2>
        <p id="score-global" className="mt-1 text-4xl font-black text-indigo-700">{g.reussies}/{g.repondues}</p>
        <p className="font-bold text-doux">{pourcent(g.reussies, g.repondues)} % de réussite sur les questions répondues</p>
      </div>
      {faibles.length > 0 && (
        <p id="points-faibles" className="mt-4 rounded-xl bg-amber-50 p-3 font-bold">
          À revoir en priorité : {faibles.map(l => `${l.e.titre} (${pourcent(l.b.reussies, l.b.total)} %)`).join(' ; ')}.
        </p>
      )}
      <ul className="my-4 space-y-1.5">
        {lignes.map(({ e, b }) => (
          <li key={e.numero} className="flex items-center gap-3 text-sm">
            <span className="w-6 flex-none text-right font-black text-doux">{e.numero}</span>
            <span className="w-40 flex-none truncate font-bold sm:w-64">{e.titre}</span>
            <span className="min-w-0 flex-1"><Barre b={b} /></span>
            <span className="w-12 flex-none text-right font-extrabold">{b.reussies}/{b.total}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-center gap-2.5">
        <button id="erreurs-bilan" className={principal} disabled={g.erreurs === 0} onClick={actions.erreurs}>
          <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />Refaire mes erreurs ({g.erreurs})
        </button>
        <button id="vers-sommaire" className={secondaire} onClick={actions.sommaire}>Sommaire</button>
      </div>
    </section>
  );
}
