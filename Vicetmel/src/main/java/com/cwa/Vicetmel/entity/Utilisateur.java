package com.cwa.Vicetmel.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "utilisateur")
public class Utilisateur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String prenom;

    @Column(nullable = false, length = 80)
    private String nom;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @Column(name = "mot_de_passe_hash", nullable = false, length = 100)
    private String motDePasseHash;

    @Column(length = 30)
    private String telephone;

    @Column(nullable = false)
    private boolean newsletter;

    @Column(name = "conditions_acceptees", nullable = false)
    private boolean conditionsAcceptees;

    @Column(nullable = false, length = 30)
    private String role = "ROLE_USER";

    @Column(name = "adresse_rue", length = 160)
    private String adresseRue;

    @Column(name = "adresse_code_postal", length = 20)
    private String adresseCodePostal;

    @Column(name = "adresse_ville", length = 100)
    private String adresseVille;

    @Column(name = "adresse_pays", length = 80)
    private String adressePays;

    @Column(name = "tentatives_echouees", nullable = false)
    private int tentativesEchouees = 0;

    @Column(name = "bloque_jusqua")
    private Instant bloqueJusqua;

    @Column(name = "reset_token_hash", length = 64)
    private String resetTokenHash;

    @Column(name = "reset_token_expiration")
    private Instant resetTokenExpiration;

    @Column(name = "cree_le", nullable = false)
    private Instant creeLe = Instant.now();

    protected Utilisateur() {
    }

    public Utilisateur(
        String prenom,
        String nom,
        String email,
        String motDePasseHash,
        boolean newsletter,
        boolean conditionsAcceptees
    ) {
        this.prenom = prenom;
        this.nom = nom;
        this.email = email;
        this.motDePasseHash = motDePasseHash;
        this.newsletter = newsletter;
        this.conditionsAcceptees = conditionsAcceptees;
        this.role = "ROLE_USER";
        this.creeLe = Instant.now();
    }

    public Long getId() { return id; }
    public String getPrenom() { return prenom; }
    public void setPrenom(String prenom) { this.prenom = prenom; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMotDePasseHash() { return motDePasseHash; }
    public void setMotDePasseHash(String motDePasseHash) { this.motDePasseHash = motDePasseHash; }
    public String getTelephone() { return telephone; }
    public void setTelephone(String telephone) { this.telephone = telephone; }
    public boolean isNewsletter() { return newsletter; }
    public void setNewsletter(boolean newsletter) { this.newsletter = newsletter; }
    public boolean isConditionsAcceptees() { return conditionsAcceptees; }
    public String getRole() { return role; }
    public String getAdresseRue() { return adresseRue; }
    public void setAdresseRue(String adresseRue) { this.adresseRue = adresseRue; }
    public String getAdresseCodePostal() { return adresseCodePostal; }
    public void setAdresseCodePostal(String adresseCodePostal) { this.adresseCodePostal = adresseCodePostal; }
    public String getAdresseVille() { return adresseVille; }
    public void setAdresseVille(String adresseVille) { this.adresseVille = adresseVille; }
    public String getAdressePays() { return adressePays; }
    public void setAdressePays(String adressePays) { this.adressePays = adressePays; }
    public int getTentativesEchouees() { return tentativesEchouees; }
    public void setTentativesEchouees(int tentativesEchouees) { this.tentativesEchouees = tentativesEchouees; }
    public Instant getBloqueJusqua() { return bloqueJusqua; }
    public void setBloqueJusqua(Instant bloqueJusqua) { this.bloqueJusqua = bloqueJusqua; }
    public String getResetTokenHash() { return resetTokenHash; }
    public void setResetTokenHash(String resetTokenHash) { this.resetTokenHash = resetTokenHash; }
    public Instant getResetTokenExpiration() { return resetTokenExpiration; }
    public void setResetTokenExpiration(Instant resetTokenExpiration) { this.resetTokenExpiration = resetTokenExpiration; }
    public Instant getCreeLe() { return creeLe; }
}

