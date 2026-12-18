# Vic & Mel — Boutique & Ateliers de bougies artisanales

Application web full-stack réalisée dans le cadre du **partiel B2**. Elle permet de présenter et vendre les créations artisanales **Vic & Mel** (bougies, fondants, diffuseurs, accessoires) ainsi que de gérer les demandes d'ateliers et de devis pour particuliers et entreprises.

---

## 1. Stack technique

| Couche | Technologies |
| :--- | :--- |
| **Back-end** | Java 17, Spring Boot 4.2.0, Spring Data JPA / Hibernate 7.4, Spring Security, Maven |
| **Front-end** | HTML5, CSS3, JavaScript (Vanilla), Google Fonts (`Cormorant Garamond`, `Plus Jakarta Sans`) |
| **Base de données** | MySQL (hébergée sur Alwaysdata en production) |
| **Déploiement** | Docker (build multi-stage), Render (API Web Service + Static Site pour le front) |
| **Versioning** | Git & GitHub (`main` pour la production, `dev` pour le développement) |

---

## 2. Décisions d'architecture

### Choix de Java / Spring Boot
Le back-end a été développé en **Java avec Spring Boot**, une stack très largement adoptée en entreprise en France pour la conception d'API REST robustes, maintenables et typées. Elle offre une séparation claire des responsabilités (`controller`, `service`, `repository`, `entity`, `dto`, `config`, `security`, `exception`) et une intégration native avec JPA/Hibernate.

### Architecture découplée (Front / Back)
Le projet sépare nettement :
- Le **front-end statique** (`templates/` et `static/`), déployé indépendamment sur Render en tant que *Static Site* pour un chargement rapide.
- Le **back-end API** (`Vicetmel/`), exposé via Spring Boot et connecté à la base de données MySQL distante (`mysql-bokingo-06.alwaysdata.net`).

Cette séparation facilite la **scalabilité** : le front-end et l'API peuvent évoluer, être mis à jour ou dimensionnés indépendamment (ex. ajout futur d'une application mobile consommant la même API).

### Conteneurisation Docker (Multi-stage)
Le back-end utilise un `Dockerfile` multi-stage :
1. **Étape `build`** (`maven:3.9-eclipse-temurin-17`) : mise en cache des dépendances Maven (`dependency:go-offline`) puis compilation du `.jar`.
2. **Étape d'exécution** (`eclipse-temurin:17-jre`) : image légère ne contenant que le JRE et l'exécutable `app.jar`, avec injection dynamique du port via la variable d'environnement `PORT`.

Cela garantit un environnement reproductible entre le développement local et la production.

### Modèle de données & intégrité
- Les entités principales (`Utilisateur`, `Produit`, `Commande`, `LigneCommande`) sont modélisées avec JPA/Hibernate et des clés étrangères relationnelles.
- Les prix des lignes de commande sont stockés en **centimes (`Integer`)** afin d'éviter les erreurs d'arrondi liées aux nombres à virgule flottante.
- Les informations produit et l'adresse de livraison sont figées dans des champs *snapshot* sur la commande/ligne de commande afin de préserver l'historique des achats même si le catalogue évolue.

---

## 3. Sécurité

- **Gestion des secrets par variables d'environnement** : les identifiants de base de données (`URL`, `username`, `password`) et le port d'écoute sont injectés à l'exécution (via `.env` en local et l'onglet *Environment* sur Render) et ne sont jamais exposés dans le code source versionné.
- **Authentification & contrôle d'accès** : intégration de **Spring Security** avec un `UserDetailsService` dédié (`Utilisateur`).
- **Validation & intégrité relationnelle** : contraintes d'unicité (`numero` de commande, `stripe_payment_intent_id`), colonnes `nullable = false` et clés étrangères SQL (`InnoDB`).
- **Protection contre les erreurs de déploiement / fuite de configuration** : `.gitignore` configuré pour exclure les fichiers sensibles (`.env`) et les artefacts de build (`target/`).

---

## 4. Structure du projet

```text
partiel-B2/
├── templates/                 # Pages HTML (accueil, boutique, ateliers, fiche produit, compte, panier, contact)
├── static/
│   ├── css/                   # Feuilles de style par page
│   ├── js/                    # Scripts front-end (interactions, icônes dynamiques, appels API)
│   └── img/                   # Ressources visuelles
└── Vicetmel/                  # Back-end Java / Spring Boot
    ├── Dockerfile             # Build multi-stage Docker
    ├── pom.xml                # Dépendances Maven
    └── src/main/
        ├── java/com/cwa/Vicetmel/
        │   ├── config/
        │   ├── controller/
        │   ├── dto/
        │   ├── entity/
        │   ├── exception/
        │   ├── repository/
        │   ├── security/
        │   └── service/
        └── resources/
            └── application.properties
5. Lancer le projet en local
Back-end (avec Docker)
cd Vicetmel
docker build -t vicetmel-api .
docker run -p 8080:8080 \
  -e SPRING_DATASOURCE_URL="jdbc:mysql://localhost:3306/vicetmel" \
  -e SPRING_DATASOURCE_USERNAME="votre_user" \
  -e SPRING_DATASOURCE_PASSWORD="votre_password" \
  vicetmel-api
Back-end (avec Maven)
cd Vicetmel
./mvnw spring-boot:run
Front-end

Ouvrir les pages HTML depuis templates/ via un serveur local (ex. extension Live Server dans VS Code).

6. Workflow Git
main : branche de production (déployée automatiquement sur Render).
dev : branche de développement et d'intégration avant fusion (Pull Request) vers main.
Auteur

Daniel Bokingo Botay — Partiel B2