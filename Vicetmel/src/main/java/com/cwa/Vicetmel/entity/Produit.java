package com.cwa.Vicetmel.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "produit")
public class Produit {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String nom;
    @Column(nullable = false, length = 80)
    private String type;
    @Column(nullable = false)
    private Integer prix;
    @Column(nullable = false, unique = true, length = 250)
    private String description;
    @Column(length = 255)
    private String image;

    protected Produit() {
    }

    public Produit(String nom, String type, Integer prix, String description, String image) {
        this.nom = nom;
        this.type = type;
        this.prix = prix;
        this.description = description;
        this.image = image;
    }

    public Long getId() { return id; }
    public String getNom() { return nom; }
    public String getType() { return type; }
    public Integer getPrix() { return prix; }
    public String getDescription() { return description; }
    public String getImage() { return image; }

}