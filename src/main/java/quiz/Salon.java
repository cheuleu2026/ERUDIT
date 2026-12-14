package quiz;

import java.util.*;

/**
 * Une table de jeu : toutes les règles sont ici. Java pur, sans Spring.
 * L'heure est reçue en paramètre (millisecondes), ce qui rend la classe testable.
 *
 * Format selon le nombre de candidats :
 *   2      : Coup fatal
 *   3      : Coup d'envoi (sélection) puis Coup fatal
 *   4      : Coup d'envoi, Coup par coup, Coup fatal
 *   5 à 8  : Sélection (tous répondent), puis le déroulement à 4
 */
public class Salon {
    public enum Phase { ATTENTE, SELECTION, ENVOI, PAR_COUP, CHOIX, DUEL, FATAL, TERMINE }

    public static final long TEMPS_QUESTION = 20_000;
    public static final long TEMPS_SELECTION = 15_000;
    public static final long TEMPS_FATAL = 60_000;
    public static final long TEMPS_REVELATION = 2_500;
    public static final long TEMPS_REVELATION_FATAL = 1_200;
    public static final long TEMPS_ROBOT = 2_000;
    public static final long DELAI_FORFAIT = 30_000;
    public static final int QUESTIONS_SELECTION = 5;
    public static final int QUALIFIES = 4;
    public static final int QUESTIONS_DEFI = 10;
    /** Thèmes qui demandent du son : proposés, mais décochés par défaut. */
    public static final Set<String> OPTIONNELS = Set.of("oreille");
    public static final int MIN_SERIE = 8;     // une série n'est proposée qu'avec assez de questions

    private static final class Joueur {
        final String pseudo;
        final boolean robot;
        String jeton;                 // permet de reprendre sa place après une coupure
        boolean connecte = true;
        boolean elimine;
        int erreurs;                  // 0 = vert, 1 = orange, 2 = rouge
        int points;
        long chrono = TEMPS_FATAL;
        long absentDepuis;
        Integer reponse;              // réponse pendant la sélection
        long robotRepondA;

        Joueur(String pseudo, boolean robot, String jeton) {
            this.pseudo = pseudo;
            this.robot = robot;
            this.jeton = jeton;
        }
    }

    public record JoueurVue(String pseudo, int erreurs, boolean elimine, boolean robot,
                            boolean connecte, long chrono, int points, boolean aRepondu) {}
    public record Revelation(int choisi, int bonne, boolean juste) {}
    public record Vue(String code, String phase, List<JoueurVue> joueurs, String moi, String jeton,
                      boolean hote, String actif, String theme, String enonce, List<String> choix,
                      List<Integer> pris, int numero, String message, long reste, long duree,
                      Revelation revelation, Integer monChoix, int rang, String vainqueur,
                      List<String> classement, List<String> themes, List<String> themesChoisis,
                      String serie, List<String> series, String image, String audio,
                      boolean defi, int total, List<String> tableau) {}

    private final String code;
    private final List<Question> questions;
    private final List<Liste> listes;
    private final List<String> themes;
    private final Random hasard;

    private final List<Joueur> joueurs = new ArrayList<>();
    private final Set<String> dejaPosees = new HashSet<>();
    private final Set<String> listesJouees = new HashSet<>();
    private final Deque<String> sortis = new ArrayDeque<>();   // le dernier éliminé en tête
    private Set<String> choisis;          // thèmes retenus par l'hôte (tous au départ)
    private String serie;                 // série choisie par l'hôte (remplace les thèmes), ou null
    private final List<String> seriesDispo;
    private boolean defi;                 // défi du jour : un joueur, 10 questions, mêmes pour tous
    private boolean defiRapporte;
    private java.util.function.Supplier<List<String>> tableauDuJour = List::of;
    private String image, audio;
    private final Collection<String> recentes;   // mémoire partagée entre salons : questions vues récemment
    private final int capaciteRecentes;

    private Phase phase = Phase.ATTENTE;
    private Joueur actif, defieur, vainqueur;
    private int inscrits;                 // nombre de candidats au départ
    private int tourSelection;
    private String theme = "";
    private String enonce = "";
    private List<String> choix = new ArrayList<>();
    private final List<Integer> pris = new ArrayList<>();
    private int bonne;                    // index de la bonne réponse (ou de l'intrus)
    private int numero;
    private String message = "";
    private long maintenant;
    private long debut, echeance;
    private Revelation revelation;
    private Runnable suite;               // ce qu'on fera après la révélation

    public Salon(String code, List<Question> questions, List<Liste> listes, Random hasard) {
        this(code, questions, listes, hasard, new LinkedHashSet<>(), 0);
    }

    /** {@code recentes} est partagée par tous les salons (c'est le Hub qui la détient). */
    public Salon(String code, List<Question> questions, List<Liste> listes, Random hasard,
                 Collection<String> recentes, int capaciteRecentes) {
        this.recentes = recentes;
        this.capaciteRecentes = capaciteRecentes;
        this.code = code;
        this.questions = questions;
        this.listes = listes;
        this.themes = questions.stream().map(Question::theme).distinct().toList();
        this.hasard = hasard;
        this.choisis = new LinkedHashSet<>(this.themes);
        this.choisis.removeAll(OPTIONNELS);
        Map<String, Integer> compte = new TreeMap<>();
        for (Question q : questions)
            if (q.series() != null) for (String id : q.series()) compte.merge(id, 1, Integer::sum);
        this.seriesDispo = compte.entrySet().stream().filter(e -> e.getValue() >= MIN_SERIE).map(Map.Entry::getKey).toList();
    }

    /** Défi du jour : même graine = mêmes questions, dans le même ordre, pour tout le monde. */
    public static Salon defi(String code, List<Question> questions, List<Liste> listes, long graine,
                             java.util.function.Supplier<List<String>> tableau) {
        Salon s = new Salon(code, questions, listes, new Random(graine));
        s.defi = true;
        s.tableauDuJour = tableau;
        return s;
    }

    public boolean estDefi() { return defi; }

    /** Lance le défi pour son unique joueur. */
    public void lancerDefi(long heure) {
        if (!defi || phase != Phase.ATTENTE || joueurs.size() != 1) throw new IllegalStateException("Défi impossible");
        maintenant = heure;
        inscrits = 1;
        actif = joueurs.get(0);
        message = "Défi du jour : 10 questions, sois rapide !";
        phase = Phase.SELECTION;
        questionSelection();
    }

    /** Renvoie le score une seule fois, quand le défi est terminé (pour le tableau du jour). */
    public Integer scoreADeclarer() {
        if (!defi || phase != Phase.TERMINE || defiRapporte) return null;
        defiRapporte = true;
        return joueurs.get(0).points;
    }

    public String pseudoDefi() { return joueurs.isEmpty() ? "" : joueurs.get(0).pseudo; }

    private void terminerDefi() {
        vainqueur = joueurs.get(0);
        phase = Phase.TERMINE;
        message = "Défi terminé : " + vainqueur.points + " points";
        theme = enonce = "";
        image = audio = null;
        choix = new ArrayList<>();
        pris.clear();
        revelation = null;
        suite = null;
        numero++;
    }

    /** Identité d'une question : les cartes partagent le même énoncé, l'image les distingue. */
    private static String cle(Question q) {
        return q.image() == null && q.audio() == null ? q.enonce() : q.enonce() + "#" + q.image() + q.audio();
    }

    private boolean retenue(Question q) {
        return serie != null ? q.dansSerie(serie) : choisis.contains(q.theme());
    }

    /** L'hôte seul choisit une série prête (ou revient aux thèmes avec null/vide). */
    public void choisirSerie(String pseudo, String id) {
        exigerHote(pseudo);
        if (phase != Phase.ATTENTE) throw new IllegalStateException("La série est figée une fois la partie lancée");
        if (id == null || id.isBlank()) { serie = null; return; }
        if (!seriesDispo.contains(id)) throw new IllegalStateException("Série inconnue");
        serie = id;
    }

    // =============== Salle d'attente et présence ===============

    public static String nettoyer(String pseudo) {
        return pseudo == null ? "" : pseudo.trim().replaceAll("\\s+", " ");
    }

    private Joueur chercher(String pseudo) {
        return joueurs.stream().filter(j -> j.pseudo.equalsIgnoreCase(pseudo)).findFirst().orElse(null);
    }

    public boolean jetonValide(String pseudo, String jeton) {
        Joueur j = chercher(pseudo);
        return j != null && !j.robot && jeton != null && !jeton.isEmpty() && j.jeton.equals(jeton);
    }

    /** Ajoute un joueur, ou lui rend sa place s'il présente son jeton. Renvoie son pseudo. */
    public String rejoindre(String saisi, String jeton) {
        String pseudo = nettoyer(saisi);
        if (jetonValide(pseudo, jeton)) {
            Joueur j = chercher(pseudo);
            j.connecte = true;
            return j.pseudo;
        }
        if (chercher(pseudo) != null) throw new IllegalStateException("Pseudo déjà pris, choisis-en un autre");
        if (phase != Phase.ATTENTE) throw new IllegalStateException("Une partie est en cours, attends la suivante");
        if (pseudo.isEmpty() || pseudo.length() > 15) throw new IllegalStateException("Pseudo : 1 à 15 caractères");
        if (joueurs.size() >= 8) throw new IllegalStateException("Salon complet (8 joueurs)");
        joueurs.add(new Joueur(pseudo, false, UUID.randomUUID().toString()));
        return pseudo;
    }

    public void ajouterRobot(String pseudo) {
        exigerHote(pseudo);
        if (phase != Phase.ATTENTE) throw new IllegalStateException("Seulement avant la partie");
        if (joueurs.size() >= 8) throw new IllegalStateException("Salon complet (8 joueurs)");
        int n = 1;
        while (chercher("Robot " + n) != null) n++;
        joueurs.add(new Joueur("Robot " + n, true, ""));
    }

    public void retirerRobot(String pseudo) {
        exigerHote(pseudo);
        if (phase != Phase.ATTENTE) throw new IllegalStateException("Seulement avant la partie");
        for (int i = joueurs.size() - 1; i >= 0; i--) {
            if (joueurs.get(i).robot) { joueurs.remove(i); return; }
        }
    }

    /** Coupure réseau : le joueur a DELAI_FORFAIT pour revenir. */
    public void deconnecter(String pseudo, long heure) {
        Joueur j = chercher(pseudo);
        if (j == null) return;
        if (phase == Phase.ATTENTE) joueurs.remove(j);
        else {
            j.connecte = false;
            j.absentDepuis = heure;
        }
    }

    /** Départ volontaire : forfait immédiat. */
    public void partir(String pseudo, long heure) {
        Joueur j = chercher(pseudo);
        if (j == null) return;
        deconnecter(pseudo, heure - DELAI_FORFAIT);
        j.jeton = "";
    }

    public boolean abandonne() {
        return joueurs.stream().noneMatch(j -> !j.robot && j.connecte);
    }

    private Joueur hote() {
        return joueurs.stream().filter(j -> !j.robot && j.connecte).findFirst().orElse(null);
    }

    private void exigerHote(String pseudo) {
        Joueur h = hote();
        if (h == null || !h.pseudo.equals(pseudo)) throw new IllegalStateException("Réservé à l'hôte");
    }

    // =============== Début et fin de partie ===============

    /** L'hôte seul modifie les thèmes ; tout le monde les voit dans la vue. */
    public void choisirThemes(String pseudo, Collection<String> selection) {
        exigerHote(pseudo);
        if (phase != Phase.ATTENTE) throw new IllegalStateException("Les thèmes sont figés une fois la partie lancée");
        Set<String> valides = new LinkedHashSet<>(selection);
        valides.retainAll(themes);
        choisis = valides;   // peut être vide : le lancement le refusera
        serie = null;
    }

    public void lancer(String pseudo, Collection<String> selection, long heure) {
        exigerHote(pseudo);
        if (phase != Phase.ATTENTE) throw new IllegalStateException("Partie déjà lancée");
        if (serie == null && !selection.isEmpty()) choisirThemes(pseudo, selection);
        if (serie == null && choisis.isEmpty()) throw new IllegalStateException("Choisis au moins un thème");
        demarrer(heure);
    }

    /** Mêmes joueurs, mêmes thèmes. */
    public void rejouer(String pseudo, long heure) {
        exigerHote(pseudo);
        if (phase != Phase.TERMINE) throw new IllegalStateException("La partie n'est pas finie");
        demarrer(heure);
    }

    /** Retour à la salle d'attente : nouveaux thèmes, nouveaux joueurs. */
    public void nouvelle(String pseudo) {
        exigerHote(pseudo);
        if (phase != Phase.TERMINE) throw new IllegalStateException("La partie n'est pas finie");
        joueurs.removeIf(j -> !j.robot && !j.connecte);
        reinitialiser();
        phase = Phase.ATTENTE;
        message = "";
        numero++;
    }

    private void reinitialiser() {
        for (Joueur j : joueurs) {
            j.elimine = false;
            j.erreurs = 0;
            j.points = 0;
            j.chrono = TEMPS_FATAL;
            j.reponse = null;
        }
        sortis.clear();
        actif = defieur = vainqueur = null;
        revelation = null;
        suite = null;
        theme = enonce = "";
        image = audio = null;
        choix = new ArrayList<>();
        pris.clear();
        tourSelection = 0;
    }

    private void demarrer(long heure) {
        long presents = joueurs.stream().filter(j -> j.robot || j.connecte).count();
        if (presents < 2) throw new IllegalStateException("Il faut au moins 2 candidats (ajoute un robot)");
        joueurs.removeIf(j -> !j.robot && !j.connecte);
        reinitialiser();
        maintenant = heure;
        inscrits = joueurs.size();
        actif = joueurs.get(0);
        message = "C'est parti !";
        if (inscrits == 2) commencer(Phase.FATAL);
        else if (inscrits <= QUALIFIES) commencer(Phase.ENVOI);
        else {
            phase = Phase.SELECTION;
            questionSelection();
        }
    }

    private void terminer(Joueur gagnant) {
        vainqueur = gagnant;
        phase = Phase.TERMINE;
        message = gagnant.pseudo + " remporte la partie !";
        theme = enonce = "";
        image = audio = null;
        choix = new ArrayList<>();
        pris.clear();
        revelation = null;
        suite = null;
        numero++;
    }

    // =============== Actions des joueurs ===============

    public void repondre(String pseudo, int numeroVu, int indice, long heure) {
        if (phase == Phase.ATTENTE || phase == Phase.TERMINE) throw new IllegalStateException("Aucune partie en cours");
        if (numeroVu != numero || suite != null || heure > echeance) throw new IllegalStateException("Trop tard");
        maintenant = heure;
        if (indice < 0 || indice >= choix.size() || pris.contains(indice))
            throw new IllegalStateException("Choix invalide");
        Joueur j = chercher(pseudo);
        if (phase == Phase.SELECTION) {
            if (j == null || j.elimine) throw new IllegalStateException("Tu ne participes plus");
            if (j.reponse != null) throw new IllegalStateException("Réponse déjà donnée");
            noter(j, indice);
            if (tousOntRepondu()) revelerSelection();
            return;
        }
        if (phase == Phase.CHOIX) throw new IllegalStateException("Choisis un adversaire");
        if (j != actif) throw new IllegalStateException("Ce n'est pas ton tour");
        appliquer(indice);
    }

    public void choisir(String pseudo, int numeroVu, String cible, long heure) {
        if (phase != Phase.CHOIX || suite != null) throw new IllegalStateException("Pas de duel à lancer");
        if (numeroVu != numero || heure > echeance) throw new IllegalStateException("Trop tard");
        if (!actif.pseudo.equals(pseudo)) throw new IllegalStateException("Ce n'est pas ton tour");
        Joueur j = chercher(cible);
        if (j == null || j.elimine || j == defieur) throw new IllegalStateException("Adversaire invalide");
        maintenant = heure;
        lancerDuel(j);
    }

    // =============== Horloge ===============

    /** Appelée régulièrement. Renvoie true si la situation a changé. */
    public boolean tic(long heure) {
        if (phase == Phase.ATTENTE || phase == Phase.TERMINE) return false;
        maintenant = heure;
        if (suite != null) {
            if (heure < echeance) return false;
            Runnable s = suite;
            suite = null;
            revelation = null;
            s.run();
            return true;
        }
        for (Joueur j : joueurs) {
            if (!j.elimine && !j.robot && !j.connecte && heure - j.absentDepuis >= DELAI_FORFAIT) {
                if (defi) terminerDefi(); else forfait(j);
                return true;
            }
        }
        if (phase == Phase.SELECTION) return ticSelection();
        if (actif.robot && heure - debut >= TEMPS_ROBOT && heure < echeance) {
            jouerRobot();
            return true;
        }
        if (heure < echeance) return false;
        if (phase == Phase.FATAL) {
            actif.chrono = 0;
            Joueur perdant = actif;
            Joueur gagnant = autreFinaliste();
            perdant.elimine = true;
            sortis.push(perdant.pseudo);
            terminer(gagnant);
        } else if (phase == Phase.CHOIX) {
            lancerDuel(auHasard(adversaires()));
        } else {
            appliquer(-1);
        }
        return true;
    }

    private boolean ticSelection() {
        boolean change = false;
        for (Joueur j : vivants()) {
            if (j.robot && j.reponse == null && maintenant >= j.robotRepondA && maintenant < echeance) {
                noter(j, hasard.nextInt(100) < 60 ? bonne : mauvaise());
                change = true;
            }
        }
        if (maintenant >= echeance || tousOntRepondu()) {
            revelerSelection();
            return true;
        }
        return change;
    }

    private void jouerRobot() {
        if (phase == Phase.CHOIX) {
            lancerDuel(auHasard(adversaires()));
            return;
        }
        boolean reussit = hasard.nextInt(100) < 60;
        if (phase == Phase.PAR_COUP) {
            List<Integer> valides = new ArrayList<>();
            for (int i = 0; i < choix.size(); i++) if (i != bonne && !pris.contains(i)) valides.add(i);
            appliquer(reussit && !valides.isEmpty() ? auHasard(valides) : bonne);
        } else {
            appliquer(reussit ? bonne : mauvaise());
        }
    }

    private int mauvaise() {
        int i = hasard.nextInt(choix.size() - 1);
        return i >= bonne ? i + 1 : i;
    }

    // =============== Sélection (5 à 8 candidats) ===============

    private void questionSelection() {
        tourSelection++;
        nouvelleQuestion();
        for (Joueur j : joueurs) {
            j.reponse = null;
            j.robotRepondA = maintenant + 2_000 + hasard.nextInt(6_000);
        }
        chrono(TEMPS_SELECTION);
        numero++;
    }

    /** Une bonne réponse vaut de 500 à 1000 points selon la rapidité. */
    private void noter(Joueur j, int indice) {
        j.reponse = indice;
        if (indice == bonne) j.points += 500 + (int) (500 * Math.max(0, echeance - maintenant) / TEMPS_SELECTION);
    }

    private boolean tousOntRepondu() {
        return vivants().stream().allMatch(j -> j.reponse != null || (!j.robot && !j.connecte));
    }

    private void revelerSelection() {
        message = "Question " + tourSelection + " / " + totalSelection();
        reveler(new Revelation(-1, bonne, false), TEMPS_REVELATION, () -> {
            if (tourSelection < totalSelection()) questionSelection();
            else if (defi) terminerDefi();
            else finSelection();
        });
    }

    private int totalSelection() { return defi ? QUESTIONS_DEFI : QUESTIONS_SELECTION; }

    private void finSelection() {
        List<Joueur> ordre = new ArrayList<>(vivants());
        Collections.shuffle(ordre, hasard);                         // départage les ex æquo
        ordre.sort(Comparator.comparingInt((Joueur j) -> j.points).reversed());
        for (int i = ordre.size() - 1; i >= QUALIFIES; i--) {
            ordre.get(i).elimine = true;
            sortis.push(ordre.get(i).pseudo);
        }
        message = "Les " + Math.min(QUALIFIES, ordre.size()) + " meilleurs sont qualifiés !";
        apresElimination(joueurs.get(joueurs.size() - 1));
    }

    // =============== Manches à élimination ===============

    private void commencer(Phase manche) {
        phase = manche;
        pris.clear();
        if (manche == Phase.PAR_COUP) nouvelleListe();
        else nouvelleQuestion();
        chrono(manche == Phase.FATAL ? actif.chrono : TEMPS_QUESTION);
        numero++;
    }

    /** indice = -1 signifie que le temps est écoulé. */
    private void appliquer(int indice) {
        String raison = indice < 0 ? " a dépassé le temps !" : " s'est trompé !";
        if (phase == Phase.PAR_COUP) {
            if (indice >= 0 && indice != bonne) {
                message = "Bien vu, " + actif.pseudo + " !";
                reveler(new Revelation(indice, -1, true), TEMPS_REVELATION_FATAL, () -> {
                    pris.add(indice);
                    actif = suivant(actif);
                    if (pris.size() >= choix.size() - 1) commencer(Phase.PAR_COUP);
                    else {
                        chrono(TEMPS_QUESTION);
                        numero++;
                    }
                });
            } else {
                actif.erreurs++;
                message = actif.pseudo + (indice < 0 ? raison : " a pris l'intrus !");
                reveler(new Revelation(indice, bonne, false), TEMPS_REVELATION, () -> apresErreur(Phase.PAR_COUP));
            }
            return;
        }
        boolean juste = indice == bonne;
        message = actif.pseudo + (juste ? " a trouvé !" : raison);
        Revelation r = new Revelation(indice, bonne, juste);
        if (phase == Phase.ENVOI) {
            if (!juste) actif.erreurs++;
            reveler(r, TEMPS_REVELATION, () -> apresErreur(Phase.ENVOI));
        } else if (phase == Phase.DUEL) {
            Joueur sortant = juste ? defieur : actif;
            message += " " + sortant.pseudo + " est éliminé.";
            reveler(r, TEMPS_REVELATION, () -> {
                sortant.elimine = true;
                sortis.push(sortant.pseudo);
                apresElimination(sortant);
            });
        } else {   // FATAL : le chrono ne tourne que pour celui qui réfléchit
            actif.chrono = Math.max(0, echeance - maintenant);
            reveler(r, TEMPS_REVELATION_FATAL, () -> {
                if (actif.chrono <= 0) {
                    Joueur gagnant = autreFinaliste();
                    actif.elimine = true;
                    sortis.push(actif.pseudo);
                    terminer(gagnant);
                    return;
                }
                if (juste) actif = autreFinaliste();
                commencer(Phase.FATAL);
            });
        }
    }

    private void reveler(Revelation r, long pause, Runnable apres) {
        revelation = r;
        suite = apres;
        echeance = maintenant + pause;
        numero++;
    }

    private void apresErreur(Phase manche) {
        if (actif.erreurs >= 2) {
            defieur = actif;
            phase = Phase.CHOIX;
            theme = "";
            enonce = defieur.pseudo + " est au rouge : choix de l'adversaire";
            choix = new ArrayList<>();
            pris.clear();
            chrono(TEMPS_QUESTION);
            numero++;
        } else {
            actif = suivant(actif);
            commencer(manche);
        }
    }

    private void lancerDuel(Joueur adversaire) {
        message = defieur.pseudo + " défie " + adversaire.pseudo;
        actif = adversaire;
        commencer(Phase.DUEL);
    }

    /** Choisit la manche suivante selon le nombre de survivants. */
    private void apresElimination(Joueur sortant) {
        List<Joueur> restants = vivants();
        if (restants.size() == 1) {
            terminer(restants.get(0));
            return;
        }
        if (restants.stream().allMatch(j -> j.robot)) {   // plus aucun humain : on s'arrête
            Joueur gagnant = auHasard(restants);
            restants.stream().filter(j -> j != gagnant).forEach(j -> sortis.push(j.pseudo));
            terminer(gagnant);
            return;
        }
        restants.forEach(j -> j.erreurs = 0);
        defieur = null;
        actif = suivant(sortant);
        if (restants.size() == 2) commencer(Phase.FATAL);
        else if (restants.size() == 3 && inscrits >= QUALIFIES) commencer(Phase.PAR_COUP);
        else commencer(Phase.ENVOI);
    }

    private void forfait(Joueur j) {
        j.elimine = true;
        sortis.push(j.pseudo);
        message = j.pseudo + " a quitté la partie.";
        List<Joueur> restants = vivants();
        boolean plusDHumain = restants.stream().allMatch(x -> x.robot);
        if (phase == Phase.SELECTION) {
            if (restants.size() <= QUALIFIES || plusDHumain) apresElimination(j);
            else numero++;
            return;
        }
        boolean concerne = j == actif || j == defieur;
        boolean mancheChange = restants.size() <= 2 || (restants.size() == 3 && inscrits >= QUALIFIES);
        if (concerne || mancheChange || plusDHumain) apresElimination(j);
        else numero++;
    }

    private void chrono(long duree) {
        debut = maintenant;
        echeance = maintenant + duree;
    }

    // =============== Tirages ===============

    private void nouvelleQuestion() {
        List<Question> possibles = questions.stream()
                .filter(q -> retenue(q) && !dejaPosees.contains(cle(q))).toList();
        if (possibles.isEmpty()) {           // tout a été posé : nouveau cycle
            dejaPosees.clear();
            possibles = questions.stream().filter(this::retenue).toList();
        }
        // on évite aussi ce que les autres parties viennent de poser, tant qu'il reste du choix
        List<Question> neuves = possibles.stream().filter(q -> !recentes.contains(cle(q))).toList();
        if (neuves.size() >= 10) possibles = neuves;
        // on tire d'abord un thème, pour qu'un gros thème n'écrase pas les autres
        String t = auHasard(possibles.stream().map(Question::theme).distinct().toList());
        Question q = auHasard(possibles.stream().filter(x -> x.theme().equals(t)).toList());
        dejaPosees.add(cle(q));
        if (capaciteRecentes > 0) {
            recentes.remove(cle(q));
            recentes.add(cle(q));
            Iterator<String> it = recentes.iterator();
            while (recentes.size() > capaciteRecentes && it.hasNext()) { it.next(); it.remove(); }
        }
        List<String> propositions = new ArrayList<>(q.faux());
        propositions.add(q.reponse());
        Collections.shuffle(propositions, hasard);
        theme = q.theme();
        enonce = q.enonce();
        image = q.image();
        audio = q.audio();
        choix = propositions;
        bonne = propositions.indexOf(q.reponse());
        pris.clear();
    }

    private void nouvelleListe() {
        // listes des thèmes choisis ; à défaut, toutes les listes
        Set<String> themesEnJeu = serie == null ? choisis
                : questions.stream().filter(this::retenue).map(Question::theme).collect(java.util.stream.Collectors.toSet());
        List<Liste> base = listes.stream().filter(l -> themesEnJeu.contains(l.theme())).toList();
        if (base.isEmpty()) base = listes;
        List<Liste> possibles = base.stream().filter(l -> !listesJouees.contains(l.titre())).toList();
        if (possibles.isEmpty()) {
            listesJouees.clear();
            possibles = base;
        }
        Liste l = auHasard(possibles);
        listesJouees.add(l.titre());
        List<String> propositions = new ArrayList<>(l.valides());
        propositions.add(l.intrus());
        Collections.shuffle(propositions, hasard);
        theme = l.theme();
        image = audio = null;
        enonce = l.titre() + " : évitez l'intrus !";
        choix = propositions;
        bonne = propositions.indexOf(l.intrus());
        pris.clear();
    }

    // =============== Utilitaires ===============

    private <T> T auHasard(List<T> liste) {
        return liste.get(hasard.nextInt(liste.size()));
    }

    private List<Joueur> vivants() {
        return joueurs.stream().filter(j -> !j.elimine).toList();
    }

    private List<Joueur> adversaires() {
        return vivants().stream().filter(j -> j != defieur).toList();
    }

    private Joueur suivant(Joueur depuis) {
        int i = joueurs.indexOf(depuis);
        for (int k = 1; k <= joueurs.size(); k++) {
            Joueur j = joueurs.get((i + k) % joueurs.size());
            if (!j.elimine) return j;
        }
        throw new IllegalStateException("Aucun joueur");
    }

    private Joueur autreFinaliste() {
        return vivants().stream().filter(j -> j != actif).findFirst().orElseThrow();
    }

    // =============== Vue envoyée aux écrans ===============

    public Vue vue(String moi, long heure) {
        boolean enJeu = phase != Phase.ATTENTE && phase != Phase.TERMINE;
        long reste = enJeu && suite == null ? Math.max(0, echeance - heure) : 0;
        long duree = phase == Phase.SELECTION ? TEMPS_SELECTION
                : phase == Phase.FATAL ? TEMPS_FATAL : TEMPS_QUESTION;
        List<JoueurVue> liste = joueurs.stream().map(j -> {
            long c = (phase == Phase.FATAL && suite == null && j == actif) ? reste : j.chrono;
            return new JoueurVue(j.pseudo, j.erreurs, j.elimine, j.robot, j.connecte, c, j.points,
                    phase == Phase.SELECTION && j.reponse != null);
        }).toList();
        List<String> classement = new ArrayList<>();
        if (phase == Phase.TERMINE) {
            classement.add(vainqueur.pseudo);
            classement.addAll(sortis);
        }
        Joueur h = hote();
        Joueur m = chercher(moi);
        return new Vue(code, phase.name(), liste, moi, m == null ? "" : m.jeton,
                h != null && h.pseudo.equals(moi),
                enJeu && phase != Phase.SELECTION ? actif.pseudo : null,
                theme, enonce, List.copyOf(choix), List.copyOf(pris), numero, message, reste, duree,
                revelation, phase == Phase.SELECTION && m != null ? m.reponse : null, tourSelection,
                vainqueur == null ? null : vainqueur.pseudo, classement, themes, List.copyOf(choisis),
                serie, seriesDispo, image, audio, defi, totalSelection(),
                defi && phase == Phase.TERMINE ? tableauDuJour.get() : List.of());
    }
}
