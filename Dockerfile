# Étape 1 : compilation avec Maven (le front React est déjà construit dans src/main/resources/static)
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package

# Étape 2 : image d'exécution légère
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/dernier-debout-1.0.jar app.jar
EXPOSE 8080
# mémoire bornée pour tenir dans les 512 Mo de l'offre gratuite
ENTRYPOINT ["java", "-Xmx300m", "-XX:+UseSerialGC", "-jar", "app.jar"]
