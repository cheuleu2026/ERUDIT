import { useEffect, useRef, useState } from 'react';
import { PlayIcon, SpeakerWaveIcon } from '@heroicons/react/24/solid';
import { secondaire } from '../ui.js';

const cache = new Map();

/** Carte SVG d'un continent : le pays à trouver (#identifiant) est mis en surbrillance ici, dans le navigateur. */
function Carte({ src }) {
  const [chemin, id = ''] = src.split('#');
  const [svg, setSvg] = useState(cache.get(chemin) || null);
  useEffect(() => {
    if (cache.has(chemin)) { setSvg(cache.get(chemin)); return undefined; }
    let vivant = true;
    fetch('/' + chemin).then(r => r.text()).then(t => { cache.set(chemin, t); if (vivant) setSvg(t); }).catch(() => {});
    return () => { vivant = false; };
  }, [chemin]);
  if (!svg) return <div className="mx-auto h-48 w-full max-w-[560px] animate-pulse rounded-2xl bg-slate-200" />;
  const sur = /^[A-Za-z0-9]+$/.test(id) ? `<style>#${id}{fill:#ff9f1c !important;stroke:#7a3e00 !important;stroke-width:1.8 !important}</style>` : '';
  return (
    <div id="carte" role="img" aria-label="Carte avec un pays en surbrillance"
         className="mx-auto w-full max-w-[560px] overflow-hidden rounded-2xl border-2 border-slate-200 [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
         dangerouslySetInnerHTML={{ __html: svg.replace('</svg>', sur + '</svg>') }} />
  );
}

/** Extrait sonore : lecture automatique si le navigateur l'autorise, bouton pour réécouter. */
function Son({ src }) {
  const ref = useRef(null);
  const [bloque, setBloque] = useState(false);
  function lire() {
    const a = ref.current;
    if (!a) return;
    a.currentTime = 0;
    const p = a.play();
    if (p && p.then) p.then(() => setBloque(false)).catch(() => setBloque(true));
  }
  useEffect(() => { lire(); }, [src]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex flex-col items-center gap-1">
      <audio ref={ref} src={'/' + src} preload="auto" />
      <button id="ecouter" data-muet="1" type="button" className={secondaire} onClick={lire}>
        {bloque ? <PlayIcon className="h-5 w-5" aria-hidden="true" /> : <SpeakerWaveIcon className="h-5 w-5" aria-hidden="true" />}
        {bloque ? 'Touche pour écouter' : 'Réécouter'}
      </button>
    </div>
  );
}

export default function Media({ image, audio }) {
  return (
    <>
      {image && (image.includes('.svg#') ? <Carte src={image} key={image} /> :
        <img src={'/' + image} alt="" className="mx-auto max-h-64 rounded-2xl object-contain" />)}
      {audio && <Son src={audio} key={audio} />}
    </>
  );
}
