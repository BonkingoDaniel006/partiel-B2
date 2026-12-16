package com.cwa.Vicetmel.repository;

import com.cwa.Vicetmel.entity.Produit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface ProduitRepository extends JpaRepository<Produit, Long> {
    boolean existsByNomIgnoreCase(String nom);

    @Query(value = "SELECT * FROM produit ORDER BY RAND() LIMIT 4", nativeQuery = true)
    List<Produit> findQuatreAleatoires();
}