import { useId } from 'react';

/**
 * Le logo d'ERUDIT : une ampoule (l'idée qui s'allume) avec un point d'interrogation.
 * `rayons` ajoute les rayons de lumière autour (accueil), sans eux le logo tient dans l'en-tête.
 */
export default function Ampoule({ rayons = false, className = '' }) {
  const id = useId();
  const angles = [-180, -150, -120, -90, -60, -30, 0];
  return (
    <svg viewBox={rayons ? '60 -14 220 186' : '104 8 132 156'} className={className} role="img" aria-label="Logo ERUDIT : une ampoule">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#ffb020" />
        </linearGradient>
      </defs>
      {rayons && (
        <g className="animate-lueur" stroke="#ffd966" strokeWidth="6" strokeLinecap="round">
          {angles.map(a => {
            const r = (a * Math.PI) / 180;
            return <line key={a} x1={170 + 70 * Math.cos(r)} y1={72 + 70 * Math.sin(r)}
                         x2={170 + 90 * Math.cos(r)} y2={72 + 90 * Math.sin(r)} />;
          })}
        </g>
      )}
      <path d="M170 20c-32 0-54 23-54 52 0 21 12 32 21 44 4 6 6 11 6 17h54c0-6 2-11 6-17 9-12 21-23 21-44 0-29-22-52-54-52z" fill={`url(#${id})`} />
      <path d="M142 54c4-14 16-22 30-22" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="6" strokeLinecap="round" />
      <rect x="144" y="136" width="52" height="10" rx="5" fill="#8b93b8" />
      <rect x="150" y="149" width="40" height="10" rx="5" fill="#8b93b8" />
      <text x="170" y="104" fontSize="78" fontWeight="900" textAnchor="middle" fill="#2e1f7a" fontFamily="system-ui, Arial, sans-serif">?</text>
    </svg>
  );
}
