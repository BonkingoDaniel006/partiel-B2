package com.cwa.Vicetmel.repository;

import com.cwa.Vicetmel.entity.Commande;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommandeRepository extends JpaRepository<Commande, Long> {

    @EntityGraph(attributePaths = "lignes")
    List<Commande> findByUtilisateurIdOrderByCreeLeDesc(Long utilisateurId);

    @EntityGraph(attributePaths = "lignes")
    Optional<Commande> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    @EntityGraph(attributePaths = "lignes")
    Optional<Commande> findByStripePaymentIntentId(String stripePaymentIntentId);

    @EntityGraph(attributePaths = "lignes")
    Optional<Commande> findByStripePaymentIntentIdAndUtilisateurId(String stripePaymentIntentId, Long utilisateurId);

    void deleteByUtilisateurId(Long utilisateurId);
}

