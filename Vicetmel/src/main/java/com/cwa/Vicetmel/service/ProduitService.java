package com.cwa.Vicetmel.service;

import com.cwa.Vicetmel.dto.ProduitResponse;
import com.cwa.Vicetmel.entity.Produit;
import com.cwa.Vicetmel.repository.ProduitRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProduitService {
    private final ProduitRepository repository;

    public ProduitService(ProduitRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ProduitResponse> lister() {
        return repository.findAll().stream()
            .map(this::versResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ProduitResponse> listerAleatoires() {
        return repository.findQuatreAleatoires().stream()
            .map(this::versResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public ProduitResponse trouver(Long id) {
        return versResponse(trouverEntite(id));
    }

    private Produit trouverEntite(Long id) {
        return repository.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Produit introuvable")
        );
    }

    private void verifierNomDisponible(String nom, Long idIgnore) {
        boolean dejaUtilisee = repository.existsByNomIgnoreCase(nom);
        boolean memeProduit = idIgnore != null
            && repository.findById(idIgnore)
                .map(produit -> produit.getNom().equalsIgnoreCase(nom))
                .orElse(false);
        if (dejaUtilisee && !memeProduit) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Ce nom est déjà utilisé"
            );
        }
    }

    private ProduitResponse versResponse(Produit produit) {
        return new ProduitResponse(
            produit.getId(), produit.getNom(), produit.getType(),
            produit.getPrix(), produit.getDescription(), produit.getImage()
        );
    }
}