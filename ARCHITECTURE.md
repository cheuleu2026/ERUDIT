# ERUDIT — architecture et rôle de chaque fichier

## 1. Vue d'ensemble

```
 Navigateur (React) ──WebSocket JSON /jeu──▶ JeuSocket ──▶ Hub ──▶ Salon (règles du jeu)
        ▲                                        (réseau)    (salons,      (Java pur, sans réseau)
        └──────────── Vue complète (état) ◀─────────────────  connexions)
```

Principes :
- **Le serveur est l'arbitre.** Le navigateur affiche et envoie des intentions (« je réponds 2 ») ; il ne décide de rien.
- **Chaque message de jeu porte un `numero`** (le « ticket » de la question en cours). Un message périmé reçoit « Trop tard » : on ne peut pas répondre deux fois ni à une ancienne question.
- **Le serveur renvoie toujours l'état complet** (`Vue`), personnalisé pour chaque joueur. Le client n'a aucune logique à recoller : il affiche la dernière vue reçue.
- **Les règles sont du Java pur** (`Salon`), le temps est passé en paramètre (`maintenant`) : on les teste sans réseau, en accéléré.
- **Aucune base de données** : parties en mémoire, questions dans deux fichiers JSON.

## 2. Déroulement d'une partie

| Candidats | Manches |
|---|---|
| 2 | Coup fatal |
| 3 | Coup d'envoi → duels → Coup fatal |
| 4 | Coup d'envoi → Coup par coup → Coup fatal |
| 5 à 8 | Sélection (5 questions pour tous, 500 à 1000 points selon la vitesse, 4 qualifiés) puis format à 4 |

Phases (`Salon.Phase`) : `ATTENTE, SELECTION, ENVOI, PAR_COUP, CHOIX, DUEL, FATAL, TERMINE`.
Jauge de vies : 0 erreur = vert, 1 = orange, 2 = rouge → le joueur rouge choisit un adversaire (`CHOIX`), puis `DUEL` : si l'adversaire répond juste, le challenger sort ; faux, c'est l'adversaire. Coup fatal : 60 s par joueur, le chrono ne tourne que pour celui qui réfléchit.
Constantes : question 20 s, sélection 15 s, coup fatal 60 s, révélation 2,5 s (1,2 s en coup fatal), robot 2 s (60 % de bonnes réponses), délai de reconnexion 30 s.

## 3. Rôle de chaque fichier

### Racine
- `pom.xml` — projet Maven : Spring Boot 4.2.0, Java 17, dépendances `webmvc` et `websocket`, produit `target/dernier-debout-1.0.jar`.
- `Dockerfile` — recette de l'image (compile avec Maven puis exécute avec un JRE léger, mémoire limitée à 300 Mo) ; utilisée par Render.
- `.dockerignore` / `.gitignore` — fichiers exclus de l'image / du dépôt (`node_modules`, `target`, `.idea`…).
- `HEBERGEMENT.md` — procédure d'hébergement gratuit.
- `ARCHITECTURE.md` — ce document.

### Serveur : `src/main/java/quiz/`
- `QuizApplication.java` — point d'entrée Spring Boot (`main`). Affiche au démarrage les adresses réseau locales pour que les téléphones sachent où se connecter.
- `WebSocketConfig.java` — déclare que l'adresse `/jeu` est gérée par `JeuSocket`.
- `JeuSocket.java` — **colle réseau**. Charge `questions.json` et `intrus.json` au démarrage, crée le `Hub`, reçoit les messages JSON (les convertit en `Hub.Message`), envoie les vues, retire les sessions fermées. Une horloge appelle `hub.tic()` toutes les 250 ms : c'est elle qui fait avancer les chronos, les robots et les forfaits. Aucune règle de jeu ici.
- `Hub.java` — **standard téléphonique**. Tient la table des salons (code à 4 chiffres) et celle « connexion → (salon, pseudo) ». Observe les messages : `creer`, `rejoindre` (avec jeton de reprise), puis `themes`, `robot`, `retirerRobot`, `lancer`, `repondre`, `choisir`, `rejouer`, `nouvelle`, `quitter`. Après chaque action il rediffuse la vue à tous les membres du salon. Supprime un salon sans humain depuis 2 minutes. Détient aussi la **mémoire commune des questions récentes** (la moitié de la banque) partagée par tous les salons.
- `Salon.java` — **tout le jeu**. Inscription (pseudos uniques sans tenir compte de la casse, jeton de reprise), robots, hôte (seul à pouvoir choisir les thèmes et lancer), machine à états des manches, tirage des questions, révélations, duels, forfaits, déconnexions (30 s pour revenir), classement. `vue(moi, heure)` fabrique l'état envoyé à un joueur (les bonnes réponses ne sont révélées qu'au bon moment). Les thèmes choisis (`choisis`) sont **tous cochés par défaut**, modifiables uniquement par l'hôte tant que la partie n'a pas commencé, et visibles par tous via `themesChoisis`.
- `Question.java` — enregistrement `(theme, enonce, reponse, faux[3], series, image, audio)` ; les trois derniers champs sont facultatifs.
- `Liste.java` — enregistrement `(theme, titre, valides[6], intrus)` pour le Coup par coup.

### Ressources : `src/main/resources/`
- `application.properties` — `server.address=0.0.0.0` (accessible depuis le réseau) et `server.port=${PORT:8080}` (port imposé par l'hébergeur, 8080 sinon).
- `questions.json`, `intrus.json` — la banque, **générée** par `outils/generer_questions.py` ; ne pas éditer à la main.
- `static/` — site React construit par `npm run build` (index.html, `assets/*.js`, `assets/*.css`, favicon). Spring le sert tel quel.

### Banque de questions : `outils/`
- `generer_questions.py` — lit tous les fichiers `banque/*.txt` (le nom du fichier = identifiant du thème), ajoute des séries calculées (monnaies, unités, ports réseau, dates, Coupes du monde, JO…), les 16 faits d'actualité vérifiés, les listes d'intrus, ignore les énoncés en double, vérifie 4 propositions distinctes, puis écrit les deux JSON. Commande : `python outils/generer_questions.py`.
- `banque/<theme>.txt` — **ton espace d'écriture** : une ligne = `Question|Bonne réponse|Faux 1|Faux 2|Faux 3`, `#` pour un commentaire. Thèmes : capitales, monuments, culture-camerounaise, culture-du-monde, presidents, politique, sciences, histoire, geographie, sport, informatique, actualite (dans le script), manga-anime, cinema-musique, economie, nature. Pour un nouveau thème, crée `banque/mon-theme.txt`, puis ajoute son nom et son icône dans `frontend/src/outils.js`.

### Interface : `frontend/`
- `package.json` / `package-lock.json` — dépendances (React 18, Heroicons ; Vite, Tailwind, PostCSS en développement) et scripts `npm run dev` / `npm run build`.
- `vite.config.js` — outil de build ; envoie le résultat dans `../src/main/resources/static` ; en développement, redirige `/jeu` vers le serveur Java.
- `tailwind.config.js` — palette (or, encre, doux, vert, rouge, ambre) et animations (entrée, pop, secousse, clignote, chute, annonce, flotte, lueur, balayage).
- `postcss.config.js` — branche Tailwind et l'autoprefixer.
- `index.html` — page unique, point d'ancrage `#root`.
- `public/favicon.svg` — l'ampoule dans l'onglet.
- `README.md`, `.gitignore` — notes de développement, exclusion de `node_modules`.
- `src/main.jsx` — démarre React.
- `src/App.jsx` — **aiguilleur** : selon la phase de la vue, affiche Accueil, Attente, Jeu ou Fin ; gère le bouton Quitter et la bannière de coupure.
- `src/styles.css` — directives Tailwind, jauge de vies, respect de `prefers-reduced-motion`.
- `src/ui.js` — chaînes de classes partagées (boutons principal, secondaire, cartes).
- `src/outils.js` — noms et icônes des thèmes, textes des manches et des formats, palette des tuiles, lettres A-G.
- `src/hooks/useJeu.js` — **cœur du client** : ouvre le WebSocket, stocke la dernière vue, reconnecte automatiquement (10 essais, 1,5 s), conserve le jeton dans `sessionStorage` pour reprendre sa place, `verrou` anti double-clic, et `useReste` (minuterie rafraîchie toutes les 100 ms depuis le temps restant fourni par le serveur).
- `src/composants/Accueil.jsx` — pseudo, création/rejoindre avec code, logo.
- `Attente.jsx` — salle d'attente : code, candidats, **thèmes (lecture seule pour les invités, modifiables par l'hôte, envoyés au serveur à chaque clic)**, robots, bouton Lancer.
- `Jeu.jsx` — écran de jeu : question, tuiles de réponse (les propositions déjà prises en Coup par coup sont **assombries et barrées**), révélation bonne/mauvaise, infos de manche.
- `Joueurs.jsx` — bandeau des candidats avec la jauge de vies et le chrono du coup fatal.
- `Minuteur.jsx` — barre de temps.
- `Annonce.jsx` — bandeau animé de début de manche.
- `Fin.jsx` — podium, confettis, boutons Rejouer / Nouvelle partie / Quitter.
- `Avatar.jsx` — pastille colorée avec l'initiale.
- `Ampoule.jsx` — logo SVG animé. `Fond.jsx` — fond animé de motifs de quiz (points d'interrogation flottants).

## 4. Protocole
Client → serveur : `{type, code?, pseudo?, jeton?, themes?, numero?, choix?, cible?}` avec `type` ∈ `creer, rejoindre, themes, robot, retirerRobot, lancer, repondre, choisir, rejouer, nouvelle, quitter`.
Serveur → client : une `Vue` (code, phase, joueurs, moi, hote, actif, theme, enonce, choix, pris, numero, message, reste, duree, revelation, monChoix, rang, vainqueur, classement, themes, themesChoisis), ou `{erreur}`, ou `{quitte:true}`.

## 5. Choix des questions (anti-répétition)
1. Un thème est tiré au hasard parmi les thèmes cochés (un gros thème n'écrase pas les petits).
2. Une question est tirée parmi celles qui n'ont pas déjà été posées dans ce salon **et** qui ne figurent pas dans la mémoire commune des dernières questions de tous les salons (la moitié de la banque), tant qu'il reste au moins 10 candidates.
3. Quand tout est posé, un nouveau cycle commence.
Conséquence : deux parties successives n'ont pas de question commune tant que la banque n'est pas à moitié épuisée.

## 6. Tests réalisés
Simulation de plus de 7 000 parties (formats 2 à 8, robots, coupures, retours, forfaits, messages absurdes) ; tests de règles (thèmes réservés à l'hôte, mémoire anti-répétition, pseudos) ; tests navigateur Playwright (parties de 2, 3, 4, 5, 6, 8 candidats, rejouer, nouvelle partie, rechargement, reconnexion, départ, thèmes en lecture seule chez l'invité) sans erreur JavaScript.
**Non compilés ici** : `JeuSocket`, `WebSocketConfig`, `QuizApplication` (dépendances Spring non téléchargeables dans l'environnement de test). Ils ne contiennent pas de règle de jeu, mais compile et teste-les chez toi.

## 7. Son, médias, séries et défi du jour

**Son et vibrations (100 % navigateur)**
- `frontend/src/son.js` : sons synthétisés avec l'API Web Audio (aucun fichier), musique d'ambiance générée en boucle, vibrations (`navigator.vibrate`). Trois interrupteurs (effets, musique, vibrations) mémorisés dans le navigateur ; la musique est coupée par défaut. Les navigateurs exigent un premier geste de l'utilisateur avant tout son.
- `hooks/useEffets.js` : compare la vue précédente et la nouvelle (révélation bonne/mauvaise, changement de manche, élimination, mon tour, fin) pour déclencher sons et vibrations ; `useTic` fait le tic-tac des 5 dernières secondes.
- `composants/Reglages.jsx` : les trois boutons flottants en bas à gauche.

**Questions avec médias**
- `Question` a trois champs facultatifs : `series`, `image`, `audio`. La vue envoie `image` et `audio` ; `composants/Media.jsx` les affiche.
- Cartes : `outils/generer_cartes.mjs` produit une carte SVG par continent (données Natural Earth) et 133 questions. Le pays est mis en surbrillance par le navigateur grâce à un identifiant opaque (`afrique.svg#k3d20bdb`), donc la réponse ne se lit pas dans le nom du fichier. Les trois faux choix sont des voisins géographiques.
- Audio : `outils/generer_audio.py` synthétise 82 extraits (intervalles, accords, gammes, formes d'onde, morse) en mp3 sans droit d'auteur. Le thème « oreille » est décoché par défaut car il demande du son.
- Tes propres médias : dépose-les dans `frontend/public/medias/`, puis ajoute une ligne `Question|Bonne|F1|F2|F3|image=medias/mon.png` (ou `audio=medias/audio/mon.mp3`) dans un fichier de `outils/banque/`.
- Le « Coup par coup visuel » (listes avec images) n'est pas encore fait : voir perspectives.

**Séries prêtes**
- Une série est une étiquette portée par les questions (`series`). Le générateur la pose automatiquement (thèmes entiers, mots-clés Cameroun/Afrique, énoncés « Que signifie » pour les sigles) ou depuis les directives `@series=can` dans un fichier de banque (voir `banque/can.txt`).
- Le serveur ne propose que les séries d'au moins 8 questions ; l'hôte choisit une série (message `serie`), ce qui remplace les thèmes. Les noms et icônes sont dans `SERIES` (`outils.js`).

**Défi du jour**
- Message `defi` : le `Hub` crée un salon spécial (`Salon.defi`) à un seul joueur, avec une graine calculée à partir de la date (fuseau Africa/Douala) : tout le monde reçoit les mêmes 10 questions, dans le même ordre et avec les mêmes propositions. Points de 500 à 1000 par bonne réponse selon la vitesse (maximum 10 000).
- Un essai par jour et par pseudo (refusé par le serveur) et par navigateur (`defi.js`). Le tableau du jour (10 meilleurs) est en mémoire et repart de zéro chaque jour ou au redémarrage. Les questions audio en sont exclues.
- `Fin.jsx` affiche score, tableau et bouton Partager.

## 8. Perspectives d'amélioration
**Jeu**
- Niveaux de difficulté par question (facile/moyen/expert) et choix du niveau à la création ; difficulté adaptative.
- Mode « équipes », mode spectateur, parties privées avec mot de passe.
- Coup par coup visuel (listes d'images ou de drapeaux), vrais extraits musicaux sous licence, mode « devine le pays à la capitale ».
- Défi quotidien, séries de questions thématiques (« spécial CAN », « spécial manga »).

**Données**
- Base de données (PostgreSQL) : comptes, pseudos réservés, historique, statistiques, classements, questions déjà vues par joueur.
- Interface d'administration/contribution de questions avec relecture ; signalement d'une question erronée depuis le jeu ; sourçage des questions.
- Mise à jour automatique de l'actualité (flux vérifié) plutôt que saisie manuelle.

**Technique**
- Tests automatisés dans Maven/CI (GitHub Actions) : règles du `Salon`, tests d'intégration WebSocket.
- Mise à l'échelle : état partagé (Redis) pour plusieurs instances ; sauvegarde des parties pour survivre à un redémarrage.
- Application installable (PWA), mode hors-ligne pour le solo, internationalisation (français, anglais).
- Sécurité : limitation de débit par connexion, taille maximale de message, nettoyage des pseudos, jetons signés.
- Accessibilité : contrastes vérifiés, navigation clavier complète, lecteur d'écran, option « réduire les animations » déjà respectée.
- Observabilité : journaux structurés, métriques (parties jouées, questions les plus ratées).
