package com.cwa.Vicetmel.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "ligne_commande")
public class LigneCommande {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "commande_id", nullable = false)
    private Commande commande;

    @Column(name = "produit_id", nullable = false)
    private Long produitId;

    @Column(name = "produit_nom", nullable = false, length = 80)
    private String produitNom;

    @Column(name = "produit_description", length = 250)
    private String produitDescription;

    @Column(name = "prix_unitaire_centimes", nullable = false)
    private Integer prixUnitaireCentimes;

    @Column(nullable = false)
    private Integer quantite;

    protected LigneCommande() {
    }

    public LigneCommande(
        Long produitId,
        String produitNom,
        String produitDescription,
        Integer prixUnitaireCentimes,
        Integer quantite
    ) {
        this.produitId = produitId;
        this.produitNom = produitNom;
        this.produitDescription = produitDescription;
        this.prixUnitaireCentimes = prixUnitaireCentimes;
        this.quantite = quantite;
    }

    public Long getId() { return id; }
    public Commande getCommande() { return commande; }
    public void setCommande(Commande commande) { this.commande = commande; }
    public Long getProduitId() { return produitId; }
    public String getProduitNom() { return produitNom; }
    public String getProduitDescription() { return produitDescription; }
    public Integer getPrixUnitaireCentimes() { return prixUnitaireCentimes; }
    public Integer getQuantite() { return quantite; }
}

