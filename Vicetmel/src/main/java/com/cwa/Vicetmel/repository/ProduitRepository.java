package com.cwa.Vicetmel.repository;

import com.cwa.Vicetmel.entity.Produit;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProduitRepository extends JpaRepository<Produit, Long> {
    boolean existsByNomIgnoreCase(Long id);
}