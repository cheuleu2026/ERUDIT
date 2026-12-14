// Classes Tailwind partagées par plusieurs écrans.
const base =
  'inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl px-5 py-3 font-extrabold ' +
  'shadow-[0_4px_0_rgb(0_0_0/.28)] transition hover:brightness-105 ' +
  'active:translate-y-[3px] active:shadow-[0_1px_0_rgb(0_0_0/.28)] ' +
  'disabled:cursor-default disabled:opacity-55 disabled:hover:brightness-100 disabled:active:translate-y-0';

export const principal = `${base} bg-or text-encre`;
export const secondaire = `${base} bg-indigo-100 text-encre`;
export const discret = `${base} !min-h-[40px] !px-4 !py-2 bg-white/15 text-white !shadow-none backdrop-blur`;
export const carte = 'rounded-3xl bg-white p-5 text-encre shadow-2xl shadow-black/30';
