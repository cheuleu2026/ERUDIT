import { useSyncExternalStore } from 'react';
import { DevicePhoneMobileIcon, MusicalNoteIcon, SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/react/24/solid';
import { abonner, etat, regler } from '../son.js';

function Bouton({ id, actif, Icone, titre, onClick }) {
  return (
    <button id={id} data-muet="1" type="button" title={titre} aria-label={titre} aria-pressed={actif} onClick={onClick}
            className={'grid h-10 w-10 place-items-center rounded-full transition ' + (actif ? 'bg-or text-encre' : 'bg-white/15 text-white/70')}>
      <Icone className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

/** Trois interrupteurs : effets sonores, musique, vibrations. */
export default function Reglages() {
  const r = useSyncExternalStore(abonner, etat);
  const vibre = typeof navigator !== 'undefined' && 'vibrate' in navigator;
  return (
    <div id="reglages-son" className="fixed bottom-3 left-3 z-40 flex gap-2 rounded-full bg-black/40 p-1.5 backdrop-blur">
      <Bouton id="son-effets" actif={r.effets} Icone={r.effets ? SpeakerWaveIcon : SpeakerXMarkIcon}
              titre={r.effets ? 'Couper les effets sonores' : 'Activer les effets sonores'} onClick={() => regler('effets', !r.effets)} />
      <Bouton id="son-musique" actif={r.musique} Icone={MusicalNoteIcon}
              titre={r.musique ? 'Couper la musique' : 'Activer la musique'} onClick={() => regler('musique', !r.musique)} />
      {vibre && <Bouton id="son-vibrations" actif={r.vibrations} Icone={DevicePhoneMobileIcon}
              titre={r.vibrations ? 'Couper les vibrations' : 'Activer les vibrations'} onClick={() => regler('vibrations', !r.vibrations)} />}
    </div>
  );
}
