package com.cwa.Vicetmel.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "commande")
public class Commande {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String numero;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    @Column(nullable = false, length = 40)
    private String statut;

    @Column(name = "mode_reception", nullable = false, length = 20)
    private String modeReception;

    @Column(name = "code_promo", length = 30)
    private String codePromo;

    @Column(name = "sous_total_centimes", nullable = false)
    private Integer sousTotalCentimes;

    @Column(name = "reduction_centimes", nullable = false)
    private Integer reductionCentimes;

    @Column(name = "frais_livraison_centimes", nullable = false)
    private Integer fraisLivraisonCentimes;

    @Column(name = "total_centimes", nullable = false)
    private Integer totalCentimes;

    @Column(name = "adresse_livraison_snapshot", length = 400)
    private String adresseLivraisonSnapshot;

    @Column(name = "stripe_payment_intent_id", unique = true, length = 120)
    private String stripePaymentIntentId;

    @Column(name = "payee_le")
    private Instant payeeLe;

    @Column(name = "cree_le", nullable = false)
    private Instant creeLe = Instant.now();

    @OneToMany(mappedBy = "commande", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<LigneCommande> lignes = new ArrayList<>();

    protected Commande() {
    }

    public Commande(
        String numero,
        Utilisateur utilisateur,
        String statut,
        String modeReception,
        String codePromo,
        Integer sousTotalCentimes,
        Integer reductionCentimes,
        Integer fraisLivraisonCentimes,
        Integer totalCentimes,
        String adresseLivraisonSnapshot
    ) {
        this.numero = numero;
        this.utilisateur = utilisateur;
        this.statut = statut;
        this.modeReception = modeReception;
        this.codePromo = codePromo;
        this.sousTotalCentimes = sousTotalCentimes;
        this.reductionCentimes = reductionCentimes;
        this.fraisLivraisonCentimes = fraisLivraisonCentimes;
        this.totalCentimes = totalCentimes;
        this.adresseLivraisonSnapshot = adresseLivraisonSnapshot;
        this.creeLe = Instant.now();
    }

    public void ajouterLigne(LigneCommande ligne) {
        ligne.setCommande(this);
        this.lignes.add(ligne);
    }

    public Long getId() { return id; }
    public String getNumero() { return numero; }
    public Utilisateur getUtilisateur() { return utilisateur; }
    public String getStatut() { return statut; }
    public void setStatut(String statut) { this.statut = statut; }
    public String getModeReception() { return modeReception; }
    public String getCodePromo() { return codePromo; }
    public Integer getSousTotalCentimes() { return sousTotalCentimes; }
    public Integer getReductionCentimes() { return reductionCentimes; }
    public Integer getFraisLivraisonCentimes() { return fraisLivraisonCentimes; }
    public Integer getTotalCentimes() { return totalCentimes; }
    public String getAdresseLivraisonSnapshot() { return adresseLivraisonSnapshot; }
    public String getStripePaymentIntentId() { return stripePaymentIntentId; }
    public void setStripePaymentIntentId(String stripePaymentIntentId) { this.stripePaymentIntentId = stripePaymentIntentId; }
    public Instant getPayeeLe() { return payeeLe; }
    public void setPayeeLe(Instant payeeLe) { this.payeeLe = payeeLe; }
    public Instant getCreeLe() { return creeLe; }
    public List<LigneCommande> getLignes() { return lignes; }
}

