package quiz;

import java.net.*;
import java.util.Collections;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class QuizApplication {
    public static void main(String[] args) throws SocketException {
        SpringApplication.run(QuizApplication.class, args);
        System.out.println("\n=== Adresses à ouvrir ===\nSur ce PC : http://localhost:8080");
        for (NetworkInterface carte : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            if (!carte.isUp() || carte.isLoopback()) continue;
            for (InetAddress a : Collections.list(carte.getInetAddresses())) {
                if (a instanceof Inet4Address && a.isSiteLocalAddress())
                    System.out.println("Téléphones : http://" + a.getHostAddress() + ":8080   (" + carte.getDisplayName() + ")");
            }
        }
    }
}
