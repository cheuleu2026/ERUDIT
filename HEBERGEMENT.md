# Héberger ERUDIT gratuitement

ERUDIT est **un seul programme** (le JAR Spring Boot sert aussi le site React) et garde les parties **en mémoire** :
il faut donc **une seule instance** qui reste allumée pendant qu'on joue.

## Option A (recommandée) : Render, offre gratuite
Sans carte bancaire, 512 Mo de RAM, WebSocket supportés. Limite : le service **s'endort après ~15 min sans visiteur**
et met environ 1 minute à se réveiller ; les parties en cours sont perdues s'il redémarre.

1. Mets le dossier du projet sur GitHub (dépôt public ou privé) :
   `git init && git add . && git commit -m "ERUDIT" && git branch -M main`
   puis crée un dépôt vide sur github.com et `git remote add origin <url> && git push -u origin main`.
   (le dossier `src/main/resources/static` doit être poussé : c'est le site déjà construit.)
2. Crée un compte sur render.com (connexion avec GitHub).
3. **New +** → **Web Service** → choisis ton dépôt.
4. Réglages : *Language* = **Docker** (Render détecte le `Dockerfile`), *Instance type* = **Free**.
5. **Create Web Service**. Premier déploiement : 5 à 10 minutes.
6. Render te donne une adresse `https://erudit-xxxx.onrender.com` : envoie-la à tes amis.
   Le port est fourni automatiquement (`PORT`), l'application le lit déjà (`server.port=${PORT:8080}`).
7. **Avant de jouer** : ouvre l'adresse 1 à 2 minutes plus tôt pour réveiller le service.
   Tant que quelqu'un joue (WebSocket actif), il ne s'endort pas.

Mise à jour : `git push` redéploie automatiquement.

## Option B : depuis ton PC, sans compte (tunnel Cloudflare)
Idéal pour une soirée : ton PC reste le serveur, Internet y accède via une adresse temporaire.
1. Lance l'application (`mvn spring-boot:run` ou IntelliJ).
2. Installe `cloudflared` (developers.cloudflare.com, rubrique Cloudflare Tunnel, téléchargements).
3. `cloudflared tunnel --url http://localhost:8080` affiche une adresse `https://….trycloudflare.com`.
4. Partage cette adresse (elle change à chaque lancement). Le PC doit rester allumé.
Résout aussi le problème des téléphones qui n'atteignent pas l'IP locale (pare-feu, isolation du Wi-Fi).
Les WebSocket devraient passer, mais ce n'est pas garanti sur cette offre : teste avant la soirée.

## Option C : serveur privé gratuit (Oracle Cloud « Always Free »)
Machine toujours allumée, sans endormissement, mais inscription longue (carte demandée pour vérification, disponibilité variable).
1. Crée une instance Ubuntu, ouvre le port 8080 (règle de sécurité + `sudo ufw allow 8080`).
2. `sudo apt install openjdk-17-jre-headless`, copie `target/dernier-debout-1.0.jar`.
3. `nohup java -Xmx300m -jar dernier-debout-1.0.jar &` (ou un service systemd).

## À éviter
Les plateformes qui coupent l'instance quand personne ne charge de page HTTP (ex. Cloud Run, fonctions serverless) :
elles effacent les parties en mémoire et gèrent mal les WebSocket longues.

## Vérifier avant de partager
- Ouvre l'adresse, crée une partie, rejoins-la depuis un téléphone en 4G.
- Si la page s'ouvre mais ne joue pas : WebSocket bloqué par l'hébergeur.

Les conditions des offres gratuites changent souvent : vérifie la page de tarifs de l'hébergeur avant de t'engager.
