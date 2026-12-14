package quiz;

import java.util.List;

/** Une liste pour la manche « Chassez l'intrus ». */
public record Liste(String theme, String titre, List<String> valides, String intrus) {}
