package quiz;

import java.util.*;
import java.util.function.BiConsumer;

/** Gère les salons et les connexions. Java pur : le réseau est fourni par l'appelant. */
public class Hub {
    public record Message(String type, String code, String pseudo, String jeton, List<String> themes,
                          Integer numero, Integer choix, String cible, String serie) {
        public Message(String type, String code, String pseudo, String jeton, List<String> themes,
                       Integer numero, Integer choix, String cible) {
            this(type, code, pseudo, jeton, themes, numero, choix, cible, null);
        }
    }
    private record Place(Salon salon, String pseudo) {}

    private final Map<String, Salon> salons = new HashMap<>();
    private final Map<String, Place> places = new HashMap<>();   // connexion -> place
    private final List<Question> questions;
    private final List<Liste> listes;
    private final BiConsumer<String, Object> envoi;
    private final Random hasard = new Random();
    /** Mémoire commune des dernières questions posées, tous salons confondus (taille bornée). */
    private final Collection<String> recentes = new LinkedHashSet<>();

    public Hub(List<Question> questions, List<Liste> listes, BiConsumer<String, Object> envoi) {
        this.questions = questions;
        this.listes = listes;
        this.envoi = envoi;
    }

    private long maintenantDefi;

    public synchronized void recevoir(String connexion, Message m, long maintenant) {
        maintenantDefi = maintenant;
        try {
            Place place = places.get(connexion);
            if (place != null && "quitter".equals(m.type())) {
                places.remove(connexion);
                place.salon().partir(place.pseudo(), maintenant);
                envoi.accept(connexion, Map.of("quitte", true));
                diffuser(place.salon(), maintenant);
                return;
            }
            if (place == null) {
                place = entrer(connexion, m);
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
            diffuser(place.salon(), maintenant);
        } catch (IllegalStateException e) {
            envoi.accept(connexion, Map.of("erreur", e.getMessage()));
        }
    }

    private static int entier(Integer valeur) {
        if (valeur == null) throw new IllegalStateException("Message incomplet");
        return valeur;
    }

    private Place entrer(String connexion, Message m) {
        Salon salon;
        String pseudo;
        if ("creer".equals(m.type())) {
            String code;
            do { code = String.valueOf(1000 + hasard.nextInt(9000)); } while (salons.containsKey(code));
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
            String code;
            do { code = String.valueOf(1000 + hasard.nextInt(9000)); } while (salons.containsKey(code));
            salon = Salon.defi(code, questions, listes, graineDuJour(jour), () -> tableau(jour));
            pseudo = salon.rejoindre(m.pseudo(), null);
            salons.put(code, salon);
            scores.put(pseudo, 0);                 // la tentative compte dès le départ : pas de seconde chance
            salon.lancerDefi(maintenantDefi);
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
        place.salon().deconnecter(place.pseudo(), maintenant);
        diffuser(place.salon(), maintenant);
    }

    private final Map<Salon, Long> desertsDepuis = new HashMap<>();

    public synchronized void tic(long maintenant) {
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

    private void diffuser(Salon salon, long maintenant) {
        places.forEach((connexion, place) -> {
            if (place.salon() == salon) envoi.accept(connexion, salon.vue(place.pseudo(), maintenant));
        });
    }
}
