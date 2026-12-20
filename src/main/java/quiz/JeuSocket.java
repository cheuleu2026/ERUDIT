package quiz;

import java.io.IOException;
import java.io.InputStream;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Le lien entre le réseau (WebSocket) et le Hub. Aucune règle de jeu ici. */
@Component
public class JeuSocket extends TextWebSocketHandler {

    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();
    private final ScheduledExecutorService horloge = Executors.newSingleThreadScheduledExecutor();
    private final JsonMapper json;
    private final Hub hub;

    public JeuSocket(JsonMapper json) throws IOException {
        this.json = json;
        List<Question> questions;
        List<Liste> listes;
        try (InputStream f = new ClassPathResource("questions.json").getInputStream()) {
            questions = json.readValue(f, new TypeReference<List<Question>>() {});
        }
        try (InputStream f = new ClassPathResource("intrus.json").getInputStream()) {
            listes = json.readValue(f, new TypeReference<List<Liste>>() {});
        }
        // QCM de révision (administration réseau) : s'ils manquent, le jeu fonctionne, sans la révision en groupe
        List<Revision.Expose> exposes = List.of();
        try (InputStream f = new ClassPathResource("static/revision/admin-reseau.json").getInputStream()) {
            exposes = json.readValue(f, Revision.Donnees.class).exposes();
        } catch (IOException | RuntimeException e) {
            System.err.println("Révision en groupe indisponible : " + e.getMessage());
        }
        this.hub = new Hub(questions, listes, exposes, this::envoyer);
        horloge.scheduleAtFixedRate(() -> {
            try {
                hub.tic(System.currentTimeMillis());
            } catch (RuntimeException e) {
                e.printStackTrace();     // sans ce catch, l'horloge s'arrêterait en silence
            }
        }, 250, 250, TimeUnit.MILLISECONDS);
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessions.put(session.getId(), session);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage texte) {
        try {
            Hub.Message m = json.readValue(texte.getPayload(), Hub.Message.class);
            hub.recevoir(session.getId(), m, System.currentTimeMillis());
        } catch (tools.jackson.core.JacksonException e) {
            envoyer(session.getId(), Map.of("erreur", "Message illisible"));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus statut) {
        sessions.remove(session.getId());
        hub.deconnecter(session.getId(), System.currentTimeMillis());
    }

    private void envoyer(String id, Object contenu) {
        WebSocketSession s = sessions.get(id);
        if (s == null || !s.isOpen()) return;
        try {
            synchronized (s) {
                s.sendMessage(new TextMessage(json.writeValueAsString(contenu)));
            }
        } catch (IOException e) {
            sessions.remove(id);
        }
    }
}
