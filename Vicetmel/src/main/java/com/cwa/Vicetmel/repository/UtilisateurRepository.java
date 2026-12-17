package com.cwa.Vicetmel.repository;

import com.cwa.Vicetmel.entity.Utilisateur;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {
    Optional<Utilisateur> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<Utilisateur> findByResetTokenHash(String resetTokenHash);
}

