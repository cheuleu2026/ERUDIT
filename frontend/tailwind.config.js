/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        or: '#ffc233',       // doré : couleur de marque
        encre: '#101938',    // texte sur fond blanc
        doux: '#5b6488',     // texte secondaire
        vert: '#059669',
        rouge: '#e11d48',
        ambre: '#f59e0b',
      },
      keyframes: {
        entree: { from: { opacity: '0', transform: 'translateY(16px)' } },
        pop: { '50%': { transform: 'scale(1.07)' } },
        secousse: { '25%': { transform: 'translateX(-9px)' }, '75%': { transform: 'translateX(9px)' } },
        clignote: { to: { opacity: '.35' } },
        chute: { to: { transform: 'translateY(105vh) rotate(720deg)' } },
        annonce: {
          '0%': { opacity: '0', transform: 'scale(.6)' },
          '15%, 75%': { opacity: '1', transform: 'scale(1)' },
          '100%': { opacity: '0' },
        },
        // symboles du fond : ils montent lentement en tournant
        flotte: {
          '0%': { transform: 'translate3d(0, 0, 0) rotate(0deg)' },
          '100%': { transform: 'translate3d(var(--dx), -125vh, 0) rotate(var(--rot))' },
        },
        lueur: { '0%, 100%': { opacity: '.55' }, '50%': { opacity: '1' } },
        balaye: { from: { transform: 'rotate(-14deg)' }, to: { transform: 'rotate(14deg)' } },
      },
      animation: {
        entree: 'entree .3s ease-out backwards',
        pop: 'pop .5s',
        'pop-boucle': 'pop .5s infinite alternate',
        secousse: 'secousse .45s',
        clignote: 'clignote .6s infinite alternate',
        chute: 'chute 2.8s linear forwards',
        annonce: 'annonce 1.4s forwards',
        flotte: 'flotte var(--duree) linear var(--delai) infinite',
        lueur: 'lueur 2.4s ease-in-out infinite',
        balaye: 'balaye 9s ease-in-out infinite alternate',
      },
    },
  },
  plugins: [],
};
