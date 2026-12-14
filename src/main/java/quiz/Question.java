package quiz;

import java.util.List;

/**
 * Une question à 4 propositions.
 * {@code series} : étiquettes de séries (« can », « manga »…), facultatif.
 * {@code image} / {@code audio} : chemins relatifs au site (ex. « medias/cartes/cm.svg »), facultatifs.
 */
public record Question(String theme, String enonce, String reponse, List<String> faux,
                       List<String> series, String image, String audio) {
    public Question(String theme, String enonce, String reponse, List<String> faux) {
        this(theme, enonce, reponse, faux, null, null, null);
    }

    public boolean dansSerie(String id) {
        return series != null && series.contains(id);
    }
}
