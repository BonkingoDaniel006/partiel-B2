#1. on compile le jar

FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app

# copier le pom.xml
COPY pom.xml .
# mettre en cache les dependances
RUN mvn dependency:go-offline -B

# copier le rest des sources et lancer le test automatisé
COPY src ./src
RUN mvn clean package -DskipTests -B

#2. une image légère pour l'execution

FROM eclipse-temurin:17-jre
WORKDIR /app

#Récuperer le JAR généré dans /app/target

COPY --from=build /app/target/*.jar app.jar

# injecter dynamiquement la variable d'environnement du port 8080 du serveur

ENV PORT=8080
EXPOSE 8080

# Démarrer Spring Boot en écoutant le port de Render
ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-8080} -jar /app/app.jar"]
