import {
  BeakerIcon, BookOpenIcon, BuildingLibraryIcon, BuildingOffice2Icon, ComputerDesktopIcon, FlagIcon,
  BanknotesIcon, BugAntIcon, FilmIcon, LanguageIcon, MusicalNoteIcon, GlobeAltIcon, MapIcon, SparklesIcon, NewspaperIcon, QuestionMarkCircleIcon, ScaleIcon, StarIcon, TrophyIcon,
} from '@heroicons/react/24/outline';

// thème -> [nom affiché, icône Heroicons]
export const THEMES = {
  capitales: ['Capitales', BuildingLibraryIcon],
  monuments: ['Monuments', BuildingOffice2Icon],
  'culture-camerounaise': ['Culture camerounaise', FlagIcon],
  'culture-du-monde': ['Culture du monde', GlobeAltIcon],
  presidents: ['Présidents', StarIcon],
  politique: ['Politique', ScaleIcon],
  sciences: ['Sciences', BeakerIcon],
  histoire: ['Histoire', BookOpenIcon],
  geographie: ['Géographie', MapIcon],
  sport: ['Sport', TrophyIcon],
  informatique: ['Informatique', ComputerDesktopIcon],
  actualite: ['Actualité', NewspaperIcon],
  'manga-anime': ['Manga & anime', SparklesIcon],
  'cinema-musique': ['Cinéma & musique', FilmIcon],
  economie: ['Économie', BanknotesIcon],
  nature: ['Nature', BugAntIcon],
  cartes: ['Cartes', MapIcon],
  oreille: ['Oreille musicale (son requis)', MusicalNoteIcon],
};

// série prête -> [nom, icône, description]
export const SERIES = {
  can: ['Spécial CAN', TrophyIcon, 'Histoire de la Coupe d\'Afrique des nations'],
  manga: ['Spécial manga & anime', SparklesIcon, 'Mangaka, studios, œuvres cultes'],
  cameroun: ['Spécial Cameroun', FlagIcon, 'Tout ce qui touche au Cameroun'],
  afrique: ['Spécial Afrique', GlobeAltIcon, 'Histoire, géographie, politique, culture'],
  informatique: ['Spécial informatique', ComputerDesktopIcon, 'Java, réseau, bases de données…'],
  sigles: ['Spécial sigles', LanguageIcon, 'Retrouve la bonne définition'],
  cartes: ['Spécial cartes', MapIcon, 'Quel pays est en surbrillance ?'],
  oreille: ['Spécial oreille (son requis)', MusicalNoteIcon, 'Intervalles, accords, morse'],
  'cinema-musique': ['Spécial cinéma & musique', FilmIcon, 'Réalisateurs, albums, compositeurs'],
  economie: ['Spécial économie', BanknotesIcon, 'Monnaies, institutions, économistes'],
};
export const nomSerie = id => (SERIES[id] ? SERIES[id][0] : nomTheme(id));


export function nomTheme(t) {
  if (!t) return '';
  if (THEMES[t]) return THEMES[t][0];
  const n = t.replaceAll('-', ' ');
  return n.charAt(0).toUpperCase() + n.slice(1);
}

export const iconeTheme = t => (THEMES[t] ? THEMES[t][1] : QuestionMarkCircleIcon);

export const MANCHES = {
  DEFI: ['Défi du jour', '10 questions, les mêmes pour tout le monde. Plus vite = plus de points.'],
  SELECTION: ['Sélection', 'Tout le monde répond. Plus vite = plus de points. Les 4 meilleurs continuent.'],
  ENVOI: ['Coup d\'envoi', 'Chacun son tour. Deux erreurs et tu passes au rouge.'],
  PAR_COUP: ['Coup par coup', 'Choisis une proposition valide et évite l\'intrus.'],
  CHOIX: ['Duel', 'Le joueur au rouge désigne son adversaire.'],
  DUEL: ['Duel', 'Bonne réponse : le challenger sort. Erreur : c\'est l\'adversaire.'],
  FATAL: ['Coup fatal', '60 secondes chacun. Une bonne réponse passe la main.'],
};

export const FORMATS = {
  1: 'Invite un ami ou ajoute un robot',
  2: 'Coup fatal direct',
  3: 'Coup d\'envoi puis Coup fatal',
  4: 'Coup d\'envoi, Coup par coup, Coup fatal',
};

export const PALETTE = ['#e11d48', '#2563eb', '#d97706', '#059669', '#7c3aed', '#0891b2', '#db2777'];
export const LETTRES = 'ABCDEFG';
