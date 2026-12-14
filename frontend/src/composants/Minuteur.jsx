const R = 26;
const C = 2 * Math.PI * R;

export default function Minuteur({ reste, duree, visible }) {
  const part = Math.min(1, reste / duree);
  const urgent = reste <= 5000;
  return (
    <div id="minuteur" className={'relative h-16 w-16 flex-none ' + (visible ? '' : 'invisible')} role="timer" aria-label="Temps restant">
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={R} strokeWidth="6" className="fill-indigo-950/80 stroke-white/20" />
        <circle cx="32" cy="32" r={R} strokeWidth="6" strokeLinecap="round" fill="none"
                className={'transition-[stroke-dashoffset,stroke] duration-100 ease-linear ' + (urgent ? 'stroke-rouge' : 'stroke-or')}
                strokeDasharray={C} strokeDashoffset={C * (1 - part)} />
      </svg>
      <b className={'absolute inset-0 grid place-items-center text-xl tabular-nums ' + (urgent ? 'animate-pop-boucle text-rose-200' : '')}>
        {Math.ceil(reste / 1000)}
      </b>
    </div>
  );
}
