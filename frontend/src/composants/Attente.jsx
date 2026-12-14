import { CheckIcon, MinusIcon, PlayIcon, PlusIcon } from '@heroicons/react/24/solid';
import { carte, principal, secondaire } from '../ui.js';
import Avatar from './Avatar.jsx';
import { FORMATS, SERIES, iconeTheme, nomSerie, nomTheme } from '../outils.js';

export default function Attente({ vue, envoyer }) {
  // source de vérité : le serveur. Tout le monde voit la même sélection ; seul l'hôte la modifie.
  const choisis = new Set(vue.themesChoisis);
  const n = vue.joueurs.length;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const tous = choisis.size === vue.themes.length;

  const serie = vue.serie || '';
  const series = (vue.series || []).filter(id => SERIES[id]);
  function choisirSerie(id) { envoyer({ type: 'serie', serie: id === serie ? '' : id }); }
  function envoyerThemes(liste) { envoyer({ type: 'themes', themes: liste }); }
  function basculer(t) {
    const suite = new Set(choisis);
    if (suite.has(t)) suite.delete(t); else suite.add(t);
    envoyerThemes([...suite]);
  }

  return (
    <section id="attente" className="pt-2 text-center">
      <p className="font-bold text-white/85">Code de la partie</p>
      <div id="grandCode" className="pl-[.18em] text-6xl font-black leading-tight tracking-[.18em] text-or drop-shadow-[0_4px_0_rgb(0_0_0/.3)] sm:text-7xl">
        {vue.code}
      </div>
      <p className="mt-1 text-sm text-white/85">
        {local ? 'Les téléphones utilisent l\'adresse affichée dans la console du serveur.'
               : <>Rendez-vous sur <b>{location.host}</b></>}
      </p>

      <ul className="mb-2.5 mt-5 flex flex-wrap justify-center gap-2" aria-label="Candidats inscrits">
        {vue.joueurs.map((j, i) => (
          <li key={j.pseudo} className="puce inline-flex animate-pop items-center gap-2 rounded-full bg-white/15 py-1.5 pl-1.5 pr-4 font-extrabold backdrop-blur">
            <Avatar pseudo={j.pseudo} rang={i} robot={j.robot} />
            {j.pseudo}{j.pseudo === vue.moi ? ' (toi)' : ''}
          </li>
        ))}
      </ul>
      <p className="mb-4 text-white/90">{n} candidat{n > 1 ? 's' : ''} · {FORMATS[n] || 'Sélection puis duels'}</p>

      <div id="reglages" className={carte}>
        {series.length > 0 && (
          <div id="series" className="mb-4">
            <h2 className="text-xl font-black">{vue.hote ? 'Séries prêtes à jouer' : 'Série de la partie'}</h2>
            <div className="my-2.5 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2">
              {series.map(id => {
                const [nom, Icone, desc] = SERIES[id];
                const actif = serie === id;
                return (
                  <button key={id} id={'serie-' + id} type="button" disabled={!vue.hote} aria-pressed={actif}
                          onClick={() => choisirSerie(id)}
                          className={'flex items-center gap-2 rounded-xl border-[3px] p-2.5 text-left transition disabled:cursor-default ' +
                            (actif ? 'border-or bg-amber-50 text-encre' : 'border-slate-200 text-slate-600 enabled:hover:border-indigo-300')}>
                    <Icone className="h-6 w-6 flex-none text-indigo-600" aria-hidden="true" />
                    <span className="leading-tight"><b className="block">{nom}</b><span className="text-xs">{desc}</span></span>
                  </button>
                );
              })}
            </div>
            {serie && <p id="serieActive" className="font-bold text-indigo-700">Série active : {nomSerie(serie)} (les thèmes ci-dessous sont ignorés)</p>}
          </div>
        )}
        <h2 className="text-xl font-black">{vue.hote ? 'Ou choisis les thèmes' : 'Thèmes de la partie'}</h2>
        {!vue.hote && <p className="mt-1 text-sm text-slate-500">Seul l'hôte peut les modifier.</p>}
        <div id="themes" className={'my-3.5 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2 ' + (serie ? 'opacity-40' : '')}>
          {vue.themes.map(t => {
            const Icone = iconeTheme(t);
            const actif = choisis.has(t);
            return (
              <label key={t} className={'theme relative flex items-center gap-2 rounded-xl border-[3px] p-3 text-left font-bold transition focus-within:outline focus-within:outline-4 focus-within:outline-or ' +
                (vue.hote ? 'cursor-pointer ' : 'cursor-default ') +
                (actif ? 'border-indigo-600 bg-indigo-50 text-indigo-950' : 'border-slate-200 text-slate-400 line-through decoration-slate-300')}>
                <input type="checkbox" value={t} checked={actif} disabled={!vue.hote}
                       onChange={() => basculer(t)} className="peer sr-only" />
                <Icone className="h-6 w-6 flex-none" aria-hidden="true" />
                <span className="leading-tight">{nomTheme(t)}</span>
                {actif && <CheckIcon className="absolute right-1.5 top-1.5 h-4 w-4 text-indigo-600" aria-hidden="true" />}
              </label>
            );
          })}
        </div>
        {vue.hote ? (
          <>
            <button id="tous" className={secondaire} onClick={() => envoyerThemes(tous ? [] : vue.themes)}>
              {tous ? 'Tout décocher' : 'Tout cocher'}
            </button>
            <div className="mt-3 flex flex-wrap justify-center gap-2.5">
              <button id="robot" className={secondaire} disabled={n >= 8} onClick={() => envoyer({ type: 'robot' })}>
                <PlusIcon className="h-5 w-5" aria-hidden="true" />Robot
              </button>
              <button id="moinsRobot" className={secondaire} disabled={!vue.joueurs.some(j => j.robot)}
                      onClick={() => envoyer({ type: 'retirerRobot' })}>
                <MinusIcon className="h-5 w-5" aria-hidden="true" />Robot
              </button>
            </div>
            <button id="lancer" className={`${principal} mt-3 w-full`} disabled={n < 2 || (!serie && choisis.size === 0)}
                    onClick={() => envoyer({ type: 'lancer', themes: serie ? [] : [...choisis] })}>
              <PlayIcon className="h-5 w-5" aria-hidden="true" />Lancer la partie
            </button>
          </>
        ) : (
          <p id="patience" className="mt-2 text-slate-600">L'hôte prépare la partie…</p>
        )}
      </div>
    </section>
  );
}
