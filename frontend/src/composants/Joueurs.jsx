import { ExclamationTriangleIcon } from '@heroicons/react/24/solid';
import Avatar from './Avatar.jsx';

const ETATS = ['Vert · 3/3', 'Orange · 2/3', 'ROUGE · 1/3'];

export default function Joueurs({ vue, reste }) {
  return (
    <ul id="joueurs" className="mb-3 grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2">
      {vue.joueurs.map((j, i) => {
        const e = Math.min(j.erreurs, 2);
        const actif = j.pseudo === vue.actif;
        const chrono = actif && vue.reste ? Math.ceil(reste / 1000) : Math.ceil(j.chrono / 1000);
        return (
          <li key={j.pseudo}
              className={`joueur n${e} flex flex-col items-center gap-1 rounded-2xl border-4 bg-white px-2 py-2.5 text-encre transition duration-200 ` +
                (actif ? '-translate-y-1 border-or shadow-[0_0_22px_rgb(255_194_51/.75)] ' : 'border-transparent ') +
                (j.elimine ? 'opacity-40 grayscale' : '')}>
            <Avatar pseudo={j.pseudo} rang={i} robot={j.robot} />
            <span className="max-w-full truncate font-extrabold">{j.pseudo}{j.pseudo === vue.moi ? ' (toi)' : ''}</span>
            {j.elimine ? <span className="text-xs font-extrabold text-doux">Éliminé</span>
              : vue.phase === 'FATAL' ? (<><span className="text-3xl font-black leading-none tabular-nums">{chrono}</span><span className="text-xs font-extrabold text-doux">secondes</span></>)
              : vue.phase === 'SELECTION' ? (<><span className="text-3xl font-black leading-none tabular-nums">{j.points}</span><span className="text-xs font-extrabold text-doux">{j.aRepondu ? '✓ a répondu' : 'points'}</span></>)
              : (<>
                  <span className="vies flex w-full gap-[3px]" aria-hidden="true"><i /><i /><i /></span>
                  <span className={'text-xs font-extrabold ' + (e === 2 ? 'text-rouge' : 'text-doux')}>{ETATS[e]}</span>
                </>)}
            {!j.connecte && !j.robot && (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700">
                <ExclamationTriangleIcon className="h-3.5 w-3.5" aria-hidden="true" />déconnecté
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
