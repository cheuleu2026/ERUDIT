package quiz;

import java.util.*;
import java.util.function.BiConsumer;

/** Gère les salons et les connexions. Java pur : le réseau est fourni par l'appelant. */
public class Hub {
    public record Message(String type, String code, String pseudo, String jeton, List<String> themes,
                          Integer numero, Integer choix, String cible, String serie,
                          Integer expose, Boolean enchainer, Boolean strict, List<Integer> reponses) {
        public Message(String type, String code, String pseudo, String jeton, List<String> themes,
                       Integer numero, Integer choix, String cible, String serie) {
            this(type, code, pseudo, jeton, themes, numero, choix, cible, serie, null, null, null, null);
        }
        public Message(String type, String code, String pseudo, String jeton, List<String> themes,
                       Integer numero, Integer choix, String cible) {
            this(type, code, pseudo, jeton, themes, numero, choix, cible, null);
        }
    }
    /** Une place est soit dans un salon de jeu, soit dans une salle de révision (jamais les deux). */
    private record Place(Salon salon, Revision revision, String pseudo) {
        Place(Salon salon, String pseudo) { this(salon, null, pseudo); }
    }

    private final Map<String, Salon> salons = new HashMap<>();
    private final Map<String, Revision> revisions = new HashMap<>();
    private final List<Revision.Expose> exposes;
    private final Map<String, Place> places = new HashMap<>();   // connexion -> place
    private final List<Question> questions;
    private final List<Liste> listes;
    private final BiConsumer<String, Object> envoi;
    private final Random hasard = new Random();
    /** Mémoire commune des dernières questions posées, tous salons confondus (taille bornée). */
    private final Collection<String> recentes = new LinkedHashSet<>();

    public Hub(List<Question> questions, List<Liste> listes, BiConsumer<String, Object> envoi) {
        this(questions, listes, List.of(), envoi);
    }

    /** exposes : les QCM de révision (vide = la révision en groupe n'est pas proposée). */
    public Hub(List<Question> questions, List<Liste> listes, List<Revision.Expose> exposes, BiConsumer<String, Object> envoi) {
        this.questions = questions;
        this.listes = listes;
        this.exposes = exposes;
        this.envoi = envoi;
    }

    private long maintenantDefi;

    public synchronized void recevoir(String connexion, Message m, long maintenant) {
        maintenantDefi = maintenant;
        try {
            Place place = places.get(connexion);
            if (place != null && "quitter".equals(m.type())) {
                places.remove(connexion);
                if (place.revision() != null) place.revision().partir(place.pseudo());
                else place.salon().partir(place.pseudo(), maintenant);
                envoi.accept(connexion, Map.of("quitte", true));
                diffuser(place, maintenant);
                return;
            }
            if (place == null) {
                place = entrer(connexion, m);
            } else if (place.revision() != null) {
                traiterRevision(place.revision(), place.pseudo(), m);
            } else {
                Salon s = place.salon();
                String moi = place.pseudo();
                switch (String.valueOf(m.type())) {
                    case "robot" -> s.ajouterRobot(moi);
                    case "retirerRobot" -> s.retirerRobot(moi);
                    case "rejouer" -> s.rejouer(moi, maintenant);
                    case "nouvelle" -> s.nouvelle(moi);
                    case "serie" -> s.choisirSerie(moi, m.serie());
                    case "themes" -> s.choisirThemes(moi, m.themes() == null ? List.of() : m.themes());
                    case "lancer" -> s.lancer(moi, m.themes() == null ? List.of() : m.themes(), maintenant);
                    case "repondre" -> s.repondre(moi, entier(m.numero()), entier(m.choix()), maintenant);
                    case "choisir" -> s.choisir(moi, entier(m.numero()), m.cible(), maintenant);
                    default -> throw new IllegalStateException("Action inconnue");
                }
            }
            diffuser(place, maintenant);
        } catch (IllegalStateException e) {
            envoi.accept(connexion, Map.of("erreur", e.getMessage()));
        }
    }

    private void traiterRevision(Revision r, String moi, Message m) {
        switch (String.valueOf(m.type())) {
            case "rv-regler" -> r.regler(moi, m.expose(), m.enchainer(), m.strict());
            case "rv-lancer" -> r.lancer(moi);
            case "rv-repondre" -> r.repondre(moi, entier(m.numero()), m.reponses());
            case "rv-reveler" -> r.reveler(moi, entier(m.numero()));
            case "rv-suivant" -> r.suivant(moi, entier(m.numero()));
            case "rv-retour" -> r.retour(moi);
            default -> throw new IllegalStateException("Action inconnue");
        }
    }

    /** Code à 4 chiffres libre, commun aux salons de jeu et aux salles de révision. */
    private String nouveauCode() {
        String code;
        do { code = String.valueOf(1000 + hasard.nextInt(9000)); } while (salons.containsKey(code) || revisions.containsKey(code));
        return code;
    }

    private static int entier(Integer valeur) {
        if (valeur == null) throw new IllegalStateException("Message incomplet");
        return valeur;
    }

    private Place entrer(String connexion, Message m) {
        Salon salon;
        String pseudo;
        if ("creer".equals(m.type())) {
            String code = nouveauCode();
            salon = new Salon(code, questions, listes, new Random(), recentes, questions.size() / 2);
            pseudo = salon.rejoindre(m.pseudo(), null);
            salons.put(code, salon);
        } else if ("defi".equals(m.type())) {
            String jour = jourDe(maintenantDefi);
            String pseudoPropre = Salon.nettoyer(m.pseudo());
            Map<String, Integer> scores = scoresDuJour(jour);
            if (scores.keySet().stream().anyMatch(p -> p.equalsIgnoreCase(pseudoPropre)))
                throw new IllegalStateException("Tu as déjà joué le défi du jour (" + scores.entrySet().stream()
                        .filter(e -> e.getKey().equalsIgnoreCase(pseudoPropre)).findFirst().get().getValue() + " points). Reviens demain !");
            String code = nouveauCode();
            salon = Salon.defi(code, questions, listes, graineDuJour(jour), () -> tableau(jour));
            pseudo = salon.rejoindre(m.pseudo(), null);
            salons.put(code, salon);
            scores.put(pseudo, 0);                 // la tentative compte dès le départ : pas de seconde chance
            salon.lancerDefi(maintenantDefi);
        } else if ("creerRevision".equals(m.type())) {
            if (exposes.isEmpty()) throw new IllegalStateException("La révision en groupe n'est pas disponible");
            Revision r = new Revision(nouveauCode(), exposes);
            String moi = r.rejoindre(m.pseudo(), null);
            revisions.put(r.code(), r);
            Place place = new Place(null, r, moi);
            places.put(connexion, place);
            return place;
        } else if ("rejoindre".equals(m.type()) && !salons.containsKey(m.code()) && revisions.containsKey(m.code())) {
            Revision r = revisions.get(m.code());
            String voulu = Salon.nettoyer(m.pseudo());
            if (r.jetonValide(voulu, m.jeton()))
                places.values().removeIf(p -> p.revision() == r && p.pseudo().equalsIgnoreCase(voulu));
            Place place = new Place(null, r, r.rejoindre(voulu, m.jeton()));
            places.put(connexion, place);
            return place;
        } else if ("rejoindre".equals(m.type())) {
            salon = salons.get(m.code());
            if (salon == null) throw new IllegalStateException("Salon introuvable");
            String voulu = Salon.nettoyer(m.pseudo());
            Salon cible = salon;
            // le bon jeton reprend la place, même si l'ancienne connexion n'est pas encore fermée
            if (salon.jetonValide(voulu, m.jeton()))
                places.values().removeIf(p -> p.salon() == cible && p.pseudo().equalsIgnoreCase(voulu));
            pseudo = salon.rejoindre(voulu, m.jeton());
        } else {
            throw new IllegalStateException("Rejoins d'abord un salon");
        }
        Place place = new Place(salon, pseudo);
        places.put(connexion, place);
        return place;
    }

    public synchronized void deconnecter(String connexion, long maintenant) {
        Place place = places.remove(connexion);
        if (place == null) return;
        if (place.revision() != null) place.revision().deconnecter(place.pseudo());
        else place.salon().deconnecter(place.pseudo(), maintenant);
        diffuser(place, maintenant);
    }

    private final Map<Object, Long> desertsDepuis = new HashMap<>();

    public synchronized void tic(long maintenant) {
        for (Iterator<Revision> it = revisions.values().iterator(); it.hasNext(); ) {
            Revision r = it.next();      // une salle de révision n'a pas d'horloge : on la supprime seulement quand elle est abandonnée
            if (!r.abandonne()) { desertsDepuis.remove(r); continue; }
            if (maintenant - desertsDepuis.computeIfAbsent(r, x -> maintenant) > 120_000) {
                desertsDepuis.remove(r);
                it.remove();
            }
        }
        for (Iterator<Salon> it = salons.values().iterator(); it.hasNext(); ) {
            Salon s = it.next();
            if (s.abandonne()) {   // supprimé après 2 minutes sans aucun humain
                if (maintenant - desertsDepuis.computeIfAbsent(s, x -> maintenant) > 120_000) {
                    desertsDepuis.remove(s);
                    it.remove();
                }
                continue;
            }
            desertsDepuis.remove(s);
            boolean change = s.tic(maintenant);
            Integer score = s.scoreADeclarer();
            if (score != null) { scoresDuJour(jourDe(maintenant)).put(s.pseudoDefi(), score); change = true; }
            if (change) diffuser(s, maintenant);
        }
    }

    // ---------- défi du jour ----------
    private static final java.time.ZoneId FUSEAU = java.time.ZoneId.of("Africa/Douala");
    private final Map<String, Map<String, Integer>> scoresParJour = new HashMap<>();

    static String jourDe(long maintenant) {
        return java.time.Instant.ofEpochMilli(maintenant).atZone(FUSEAU).toLocalDate().toString();
    }

    static long graineDuJour(String jour) {
        long g = 1125899906842597L;
        for (char c : jour.toCharArray()) g = 31 * g + c;
        return g;
    }

    private Map<String, Integer> scoresDuJour(String jour) {
        scoresParJour.keySet().removeIf(j -> !j.equals(jour));     // on ne garde que le jour courant
        return scoresParJour.computeIfAbsent(jour, j -> new LinkedHashMap<>());
    }

    private List<String> tableau(String jour) {
        return scoresDuJour(jour).entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(10).map(e -> e.getKey() + " — " + e.getValue() + " pts").toList();
    }

    private void diffuser(Place place, long maintenant) {
        if (place.revision() == null) { diffuser(place.salon(), maintenant); return; }
        Revision r = place.revision();
        places.forEach((connexion, p) -> {
            if (p.revision() == r) envoi.accept(connexion, r.vue(p.pseudo()));
        });
    }

    private void diffuser(Salon salon, long maintenant) {
        places.forEach((connexion, place) -> {
            if (place.salon() == salon) envoi.accept(connexion, salon.vue(place.pseudo(), maintenant));
        });
    }
}
