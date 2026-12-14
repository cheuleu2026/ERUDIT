import { useMemo } from 'react';
import { LightBulbIcon, QuestionMarkCircleIcon, SparklesIcon, StarIcon, TrophyIcon } from '@heroicons/react/24/solid';

// Générateur pseudo-aléatoire à graine : le fond est le même à chaque affichage de la page.
function graine(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FORMES = [
  { type: 'texte', texte: '?' }, { type: 'icone', Icone: LightBulbIcon }, { type: 'texte', texte: 'A' },
  { type: 'icone', Icone: QuestionMarkCircleIcon }, { type: 'texte', texte: 'B' }, { type: 'icone', Icone: StarIcon },
  { type: 'texte', texte: '?' }, { type: 'icone', Icone: TrophyIcon }, { type: 'texte', texte: 'C' },
  { type: 'icone', Icone: SparklesIcon }, { type: 'texte', texte: 'D' }, { type: 'icone', Icone: LightBulbIcon },
];
const TUILES = ['#e11d48', '#2563eb', '#d97706', '#059669'];

/**
 * Décor du quiz : un plateau de jeu télévisé avec des projecteurs qui balaient,
 * et des « ? », lettres de réponse, ampoules, étoiles et trophées qui montent doucement.
 * Il n'utilise que des transformations CSS (fluide, même sur un petit téléphone).
 */
export default function Fond() {
  const elements = useMemo(() => {
    const hasard = graine(2026);
    return Array.from({ length: 24 }, (_, i) => {
      const duree = 18 + hasard() * 20;
      return {
        forme: FORMES[i % FORMES.length],
        gauche: hasard() * 96,
        taille: 28 + hasard() * 44,
        duree,
        delai: -hasard() * duree,
        dx: (hasard() - .5) * 120,
        rot: (hasard() - .5) * 360,
        opacite: .12 + hasard() * .16,
        couleur: TUILES[i % TUILES.length],
      };
    });
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#4c1d95] via-[#312e81] to-[#0e7490]" aria-hidden="true">
      <div className="motion-reduce:hidden">
        <div className="absolute -top-10 left-[8%] h-[130vh] w-[38vw] origin-top animate-balaye bg-gradient-to-b from-white/20 to-transparent [clip-path:polygon(42%_0,58%_0,100%_100%,0_100%)]" />
        <div className="absolute -top-10 right-[8%] h-[130vh] w-[38vw] origin-top animate-balaye bg-gradient-to-b from-white/15 to-transparent [animation-direction:alternate-reverse] [clip-path:polygon(42%_0,58%_0,100%_100%,0_100%)]" />
        {elements.map((e, i) => (
          <span key={i} className="absolute -bottom-24 grid place-items-center text-white animate-flotte will-change-transform"
                style={{ left: e.gauche + '%', width: e.taille, height: e.taille, opacity: e.opacite,
                         '--duree': e.duree + 's', '--delai': e.delai + 's', '--dx': e.dx + 'px', '--rot': e.rot + 'deg' }}>
            {e.forme.type === 'texte'
              ? <span className="grid h-full w-full place-items-center rounded-xl font-black" style={{ background: e.couleur, fontSize: e.taille * .6 }}>{e.forme.texte}</span>
              : <e.forme.Icone className="h-full w-full" />}
          </span>
        ))}
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgb(10_8_40/.55)_100%)]" />
    </div>
  );
}
