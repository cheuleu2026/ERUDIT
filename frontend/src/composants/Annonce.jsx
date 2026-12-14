import { useEffect, useRef, useState } from 'react';
import { MANCHES } from '../outils.js';

const A_ANNONCER = ['SELECTION', 'ENVOI', 'PAR_COUP', 'FATAL'];

/** Bandeau bref à chaque changement de manche. */
export default function Annonce({ phase }) {
  const [texte, setTexte] = useState('');
  const [clef, setClef] = useState(0);
  const avant = useRef(null);

  useEffect(() => {
    if (phase !== avant.current && A_ANNONCER.includes(phase)) {
      setTexte(MANCHES[phase][0]);
      setClef(k => k + 1);
      const id = setTimeout(() => setTexte(''), 1400);
      avant.current = phase;
      return () => clearTimeout(id);
    }
    avant.current = phase;
    return undefined;
  }, [phase]);

  return (
    <div id="annonce" aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-[34vh] z-50 grid justify-items-center">
      {texte && (
        <span key={clef} className="animate-annonce rounded-2xl bg-or px-7 py-2.5 text-3xl font-black uppercase text-indigo-950 shadow-2xl shadow-black/40 sm:text-4xl">
          {texte}
        </span>
      )}
    </div>
  );
}
