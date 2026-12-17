package com.cwa.Vicetmel.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
    @NotBlank(message = "Le prénom est obligatoire.")
    @Size(max = 80, message = "Le prénom ne doit pas dépasser 80 caractères.")
    String prenom,

    @NotBlank(message = "Le nom est obligatoire.")
    @Size(max = 80, message = "Le nom ne doit pas dépasser 80 caractères.")
    String nom,

    @NotBlank(message = "L'adresse e-mail est obligatoire.")
    @Email(message = "Adresse e-mail invalide.")
    @Size(max = 180, message = "L'adresse e-mail est trop longue.")
    String email,

    @NotBlank(message = "Le mot de passe est obligatoire.")
    @Size(min = 12, max = 72, message = "Le mot de passe doit contenir entre 12 et 72 caractères.")
    String motDePasse,

    @AssertTrue(message = "Vous devez accepter les CGV et la politique de confidentialité.")
    boolean conditionsAcceptees,

    boolean newsletter
) {}

