import { CpuChipIcon } from '@heroicons/react/24/solid';
import { PALETTE } from '../outils.js';

export default function Avatar({ pseudo, rang, robot, className = 'h-8 w-8 text-base' }) {
  return (
    <span className={`inline-grid flex-none place-items-center rounded-full font-black text-white ${className}`}
          style={{ background: PALETTE[rang % PALETTE.length] }} aria-hidden="true">
      {robot ? <CpuChipIcon className="h-[60%] w-[60%]" /> : pseudo.charAt(0).toUpperCase()}
    </span>
  );
}
