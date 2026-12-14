package quiz;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {
    private final JeuSocket jeu;

    public WebSocketConfig(JeuSocket jeu) { this.jeu = jeu; }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registre) {
        registre.addHandler(jeu, "/jeu");
    }
}
