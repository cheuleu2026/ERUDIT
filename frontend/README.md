# Frontend ERUDIT (React + Vite)

Le jeu fonctionne sans Node : la version compilée est déjà dans `../src/main/resources/static`.
Node.js 18 ou plus n'est nécessaire que pour modifier l'interface.

    npm install        (une seule fois)
    npm run build      compile vers ../src/main/resources/static, puis relance Spring Boot
    npm run dev        mode développement sur http://localhost:5173 (Spring Boot doit tourner sur 8080)

Organisation :
- `src/hooks/useJeu.js`   : toute la communication WebSocket et la reconnexion
- `src/composants/`       : un fichier par écran (Accueil, Attente, Jeu, Fin) et par élément
- `src/outils.js`         : noms des thèmes, textes des manches, couleurs
- `src/styles.css`        : tout le design
