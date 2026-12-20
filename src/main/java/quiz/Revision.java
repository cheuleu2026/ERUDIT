package quiz;

import java.util.*;

/**
 * Salle de révision en groupe (QCM d'administration réseau). Java pur, sans Spring, sans horloge.
 *
 * Tout le monde voit la même question en même temps, dans l'ordre des documents. Chacun répond une fois ;
 * quand tous les présents ont répondu (ou quand l'hôte le décide), les bonnes réponses, l'explication et
 * les réponses de chacun sont révélées. L'hôte fait avancer. Il n'y a ni élimination ni chronomètre.
 *
 * Le serveur est l'arbitre : les bonnes réponses ne sont jamais envoyées avant la révélation.
 *
 *   ATTENTE -> (TRANSITION) -> QUESTION -> REVELATION -> QUESTION ... -> TRANSITION (changement d'exposé) ... -> FIN
 */
public class Revision {
    public enum Phase { ATTENTE, QUESTION, REVELATION, TRANSITION, FIN }

    public static final int MAX = 30;

    // ---------- données (fichier admin-reseau.json produit par outils/importer_admin_reseau.py) ----------
    public record Qr(String id, int numero, String enonce, List<String> options, List<Integer> bonnes, String explication) {}
    public record Expose(int numero, String titre, String titre_court, boolean multiple, List<Qr> questions) {}
    public record Donnees(List<Expose> exposes) {}

    // ---------- ce que le client reçoit ----------
    public record Personne(String pseudo, boolean hote, boolean connecte, boolean aRepondu, Boolean ok, int reussies, int repondues) {}
    public record Reglages(int expose, boolean enchainer, boolean strict) {}
    public record ExposeVue(int numero, String titre, int nb, boolean multiple) {}
    public record QuestionVue(String id, String enonce, List<String> options, boolean strict, List<Integer> maReponse) {}
    public record Revelation(List<Integer> bonnes, String explication, List<Integer> comptes,
                             List<String> justes, List<String> rates, Boolean monOk) {}
    public record Bilan(int reussies, int repondues) {}
    public record TransitionVue(ExposeVue fini, Bilan groupe, Bilan moi, ExposeVue suivant) {}
    public record Ligne(String pseudo, int reussies, int repondues) {}
    public record Rate(String id, String enonce, int expose, int pourcent, int repondues) {}
    public record ParExpose(int numero, String titre, int reussies, int repondues) {}
    public record FinVue(List<Ligne> classement, List<Rate> plusRatees, List<ParExpose> parExpose) {}
    public record Vue(boolean revision, String code, String moi, String jeton, boolean hote, String phase, int numero,
                      String message, List<Personne> participants, Reglages reglages, List<ExposeVue> exposes,
                      QuestionVue question, ExposeVue expose, int rang, int total, int rangExpose, int totalExpose,
                      Revelation revelation, TransitionVue transition, FinVue fin) {}

    // ---------- état ----------
    private record Item(Expose expose, Qr q, int rang) {}
    private record Resultat(boolean ok, List<Integer> choix) {}

    private static final class Participant {
        final String pseudo;
        final String jeton = UUID.randomUUID().toString();
        boolean connecte = true;
        List<Integer> reponse;                                    // réponse à la question en cours, tant qu'elle n'est pas révélée
        final Map<String, Resultat> resultats = new HashMap<>();  // id de question -> résultat

        Participant(String pseudo) { this.pseudo = pseudo; }
    }

    private final String code;
    private final List<Expose> exposes;
    private final List<Item> toutes = new ArrayList<>();
    private final List<Participant> gens = new ArrayList<>();
    private Phase phase = Phase.ATTENTE;
    private int numero = 1;                  // change à chaque nouvelle situation : sert à ignorer les actions périmées
    private String message = "";
    private int exposeDepart = 1;
    private boolean enchainer = true;
    private boolean strict = false;
    private List<Item> file = List.of();
    private int pos;
    private Expose fini, suivant;            // phase TRANSITION : exposé qu'on quitte (null au départ) et exposé annoncé

    public Revision(String code, List<Expose> exposes) {
        this.code = code;
        this.exposes = exposes;
        for (Expose e : exposes) {
            int k = 1;
            for (Qr q : e.questions()) toutes.add(new Item(e, q, k++));
        }
    }

    public String code() { return code; }

    // ================= participants =================
    private Participant chercher(String pseudo) {
        return gens.stream().filter(p -> p.pseudo.equalsIgnoreCase(pseudo)).findFirst().orElse(null);
    }

    public boolean jetonValide(String pseudo, String jeton) {
        Participant p = chercher(pseudo);
        return p != null && jeton != null && !jeton.isEmpty() && p.jeton.equals(jeton);
    }

    /** Ajoute un participant, ou lui rend sa place s'il présente son jeton. On peut arriver en cours de route. */
    public String rejoindre(String saisi, String jeton) {
        String pseudo = Salon.nettoyer(saisi);
        if (jetonValide(pseudo, jeton)) {
            Participant p = chercher(pseudo);
            p.connecte = true;
            return p.pseudo;
        }
        if (chercher(pseudo) != null) throw new IllegalStateException("Pseudo déjà pris, choisis-en un autre");
        if (pseudo.isEmpty() || pseudo.length() > 15) throw new IllegalStateException("Pseudo : 1 à 15 caractères");
        if (gens.size() >= MAX) throw new IllegalStateException("Salle complète (" + MAX + " participants)");
        gens.add(new Participant(pseudo));
        return pseudo;
    }

    /** Coupure réseau : on garde la place (jeton) sauf dans la salle d'attente. */
    public void deconnecter(String pseudo) {
        Participant p = chercher(pseudo);
        if (p == null) return;
        if (phase == Phase.ATTENTE) gens.remove(p);
        else p.connecte = false;
        verifierRevelation();
    }

    /** Départ volontaire : la place est libérée. */
    public void partir(String pseudo) {
        Participant p = chercher(pseudo);
        if (p == null) return;
        gens.remove(p);
        verifierRevelation();
    }

    public boolean abandonne() { return gens.stream().noneMatch(p -> p.connecte); }

    private Participant hote() { return gens.stream().filter(p -> p.connecte).findFirst().orElse(null); }

    private void exigerHote(String pseudo) {
        Participant h = hote();
        if (h == null || !h.pseudo.equals(pseudo)) throw new IllegalStateException("Réservé à l'hôte");
    }

    // ================= actions =================
    public void regler(String pseudo, Integer expose, Boolean enchainer, Boolean strict) {
        exigerHote(pseudo);
        if (phase != Phase.ATTENTE) throw new IllegalStateException("Réglages seulement avant le départ");
        if (expose != null) {
            if (expose < 1 || expose > exposes.size()) throw new IllegalStateException("Exposé inconnu");
            exposeDepart = expose;
        }
        if (enchainer != null) this.enchainer = enchainer;
        if (strict != null) this.strict = strict;
        numero++;
    }

    public void lancer(String pseudo) {
        exigerHote(pseudo);
        if (phase != Phase.ATTENTE) throw new IllegalStateException("La révision a déjà commencé");
        int depart = exposeDepart;
        boolean suite = enchainer;
        file = toutes.stream().filter(i -> suite ? i.expose().numero() >= depart : i.expose().numero() == depart).toList();
        if (file.isEmpty()) throw new IllegalStateException("Aucune question pour ce choix");
        for (Participant p : gens) { p.resultats.clear(); p.reponse = null; }
        pos = 0;
        annoncer(null, file.get(0).expose());
    }

    /** Réponse d'un participant : une liste d'indices (un seul sauf en mode examen). */
    public void repondre(String pseudo, int numeroVu, List<Integer> choix) {
        Participant p = chercher(pseudo);
        if (p == null) throw new IllegalStateException("Participant inconnu");
        if (phase != Phase.QUESTION || numeroVu != numero || p.reponse != null) return;   // action périmée ou déjà répondu
        Item it = file.get(pos);
        boolean exigeTout = exigeTout(it);
        if (choix == null || choix.isEmpty()) throw new IllegalStateException("Choisis une réponse");
        if (!exigeTout && choix.size() != 1) throw new IllegalStateException("Une seule réponse possible");
        Set<Integer> uniques = new HashSet<>(choix);
        if (uniques.size() != choix.size()) throw new IllegalStateException("Réponse invalide");
        for (int i : choix) if (i < 0 || i >= it.q().options().size()) throw new IllegalStateException("Réponse invalide");
        p.reponse = List.copyOf(choix);              // pas de numero++ : une réponse ne doit pas rendre périmées celles des autres
        verifierRevelation();
    }

    /** L'hôte révèle sans attendre les retardataires. */
    public void reveler(String pseudo, int numeroVu) {
        exigerHote(pseudo);
        if (phase != Phase.QUESTION || numeroVu != numero) return;
        reveler();
    }

    public void suivant(String pseudo, int numeroVu) {
        exigerHote(pseudo);
        if (numeroVu != numero) return;
        if (phase == Phase.TRANSITION) {
            phase = Phase.QUESTION;
            for (Participant p : gens) p.reponse = null;
            numero++;
        } else if (phase == Phase.REVELATION) {
            Item avant = file.get(pos);
            pos++;
            if (pos >= file.size()) { phase = Phase.FIN; message = "Révision terminée !"; numero++; return; }
            Item apres = file.get(pos);
            if (apres.expose() != avant.expose()) annoncer(avant.expose(), apres.expose());
            else {
                phase = Phase.QUESTION;
                for (Participant p : gens) p.reponse = null;
                numero++;
            }
        } else {
            throw new IllegalStateException("Rien à passer pour l'instant");
        }
    }

    /** Après le bilan : retour à la salle d'attente (même groupe, nouveaux réglages possibles). */
    public void retour(String pseudo) {
        exigerHote(pseudo);
        if (phase != Phase.FIN) throw new IllegalStateException("La révision n'est pas terminée");
        gens.removeIf(p -> !p.connecte);
        for (Participant p : gens) { p.resultats.clear(); p.reponse = null; }
        phase = Phase.ATTENTE;
        message = "";
        numero++;
    }

    // ================= règles internes =================
    private boolean exigeTout(Item it) { return strict && it.expose().multiple(); }

    private void annoncer(Expose quitte, Expose entre) {
        fini = quitte;
        suivant = entre;
        phase = Phase.TRANSITION;
        for (Participant p : gens) p.reponse = null;
        numero++;
    }

    /** Révèle dès que tous les participants connectés ont répondu. */
    private void verifierRevelation() {
        if (phase != Phase.QUESTION) return;
        List<Participant> presents = gens.stream().filter(p -> p.connecte).toList();
        if (!presents.isEmpty() && presents.stream().allMatch(p -> p.reponse != null)) reveler();
    }

    private void reveler() {
        Item it = file.get(pos);
        boolean exigeTout = exigeTout(it);
        for (Participant p : gens) {
            if (p.reponse == null) continue;                         // n'a pas répondu : ni juste ni faux
            boolean ok = exigeTout
                    ? new HashSet<>(p.reponse).equals(new HashSet<>(it.q().bonnes()))
                    : it.q().bonnes().contains(p.reponse.get(0));
            p.resultats.put(it.q().id(), new Resultat(ok, p.reponse));
            p.reponse = null;
        }
        phase = Phase.REVELATION;
        numero++;
    }

    private static int pourcent(int a, int b) { return b == 0 ? 0 : (int) Math.round(100.0 * a / b); }

    private Bilan bilanExpose(Participant p, Expose e) {
        int ok = 0, n = 0;
        for (Qr q : e.questions()) {
            Resultat r = p.resultats.get(q.id());
            if (r != null) { n++; if (r.ok()) ok++; }
        }
        return new Bilan(ok, n);
    }

    private Bilan bilanGroupe(Expose e) {
        int ok = 0, n = 0;
        for (Participant p : gens) { Bilan b = bilanExpose(p, e); ok += b.reussies(); n += b.repondues(); }
        return new Bilan(ok, n);
    }

    private static ExposeVue vue(Expose e) { return new ExposeVue(e.numero(), e.titre(), e.questions().size(), e.multiple()); }

    // ================= vue =================
    public Vue vue(String pseudo) {
        Participant moi = chercher(pseudo);
        if (moi == null) throw new IllegalStateException("Participant inconnu");
        Participant h = hote();
        boolean enJeu = phase == Phase.QUESTION || phase == Phase.REVELATION;
        Item it = enJeu ? file.get(pos) : null;
        String idQ = it == null ? null : it.q().id();

        List<Personne> liste = new ArrayList<>();
        for (Participant p : gens) {
            int ok = 0;
            for (Resultat r : p.resultats.values()) if (r.ok()) ok++;
            boolean aRepondu = phase == Phase.QUESTION ? p.reponse != null : phase == Phase.REVELATION && p.resultats.containsKey(idQ);
            Boolean juste = phase == Phase.REVELATION && p.resultats.containsKey(idQ) ? p.resultats.get(idQ).ok() : null;
            liste.add(new Personne(p.pseudo, p == h, p.connecte, aRepondu, juste, ok, p.resultats.size()));
        }

        List<ExposeVue> choix = phase == Phase.ATTENTE ? exposes.stream().map(Revision::vue).toList() : null;
        QuestionVue question = null;
        Revelation revelation = null;
        if (enJeu) {
            List<Integer> maReponse = phase == Phase.QUESTION ? moi.reponse
                    : moi.resultats.containsKey(idQ) ? moi.resultats.get(idQ).choix() : null;
            question = new QuestionVue(idQ, it.q().enonce(), it.q().options(), exigeTout(it), maReponse);
        }
        if (phase == Phase.REVELATION) {
            Qr q = it.q();
            int[] comptes = new int[q.options().size()];
            List<String> justes = new ArrayList<>(), rates = new ArrayList<>();
            for (Participant p : gens) {
                Resultat r = p.resultats.get(idQ);
                if (r == null) continue;
                for (int i : r.choix()) comptes[i]++;
                (r.ok() ? justes : rates).add(p.pseudo);
            }
            Resultat mien = moi.resultats.get(idQ);
            revelation = new Revelation(q.bonnes(), q.explication(), Arrays.stream(comptes).boxed().toList(),
                    justes, rates, mien == null ? null : mien.ok());
        }
        TransitionVue transition = null;
        if (phase == Phase.TRANSITION) {
            transition = new TransitionVue(fini == null ? null : vue(fini), fini == null ? null : bilanGroupe(fini),
                    fini == null ? null : bilanExpose(moi, fini), vue(suivant));
        }
        FinVue fin = phase == Phase.FIN ? fin() : null;
        return new Vue(true, code, moi.pseudo, moi.jeton, moi == h, phase.name(), numero, message, liste,
                new Reglages(exposeDepart, enchainer, strict), choix, question,
                it == null ? null : vue(it.expose()), enJeu ? pos + 1 : 0, file.size(),
                it == null ? 0 : it.rang(), it == null ? 0 : it.expose().questions().size(),
                revelation, transition, fin);
    }

    private FinVue fin() {
        List<Ligne> classement = new ArrayList<>();
        for (Participant p : gens) {
            int ok = 0;
            for (Resultat r : p.resultats.values()) if (r.ok()) ok++;
            classement.add(new Ligne(p.pseudo, ok, p.resultats.size()));
        }
        classement.sort(Comparator.comparingInt((Ligne l) -> pourcent(l.reussies(), l.repondues())).reversed()
                .thenComparing(Comparator.comparingInt(Ligne::repondues).reversed()));

        List<Rate> rates = new ArrayList<>();
        for (Item it : file) {
            int ok = 0, n = 0;
            for (Participant p : gens) {
                Resultat r = p.resultats.get(it.q().id());
                if (r != null) { n++; if (r.ok()) ok++; }
            }
            if (n > 0 && ok < n) rates.add(new Rate(it.q().id(), it.q().enonce(), it.expose().numero(), pourcent(ok, n), n));
        }
        rates.sort(Comparator.comparingInt(Rate::pourcent).thenComparing(Comparator.comparingInt(Rate::repondues).reversed()));

        List<ParExpose> parExpose = new ArrayList<>();
        Set<Integer> vus = new LinkedHashSet<>();
        for (Item it : file) vus.add(it.expose().numero());
        for (int n : vus) {
            Expose e = exposes.get(n - 1);
            Bilan b = bilanGroupe(e);
            parExpose.add(new ParExpose(e.numero(), e.titre(), b.reussies(), b.repondues()));
        }
        return new FinVue(classement, rates.stream().limit(5).toList(), parExpose);
    }
}
