package com.cwa.Vicetmel.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
    @NotBlank(message = "Le prénom est obligatoire.")
    @Size(max = 80, message = "Le prénom ne doit pas dépasser 80 caractères.")
    String prenom,

    @NotBlank(message = "Le nom est obligatoire.")
    @Size(max = 80, message = "Le nom ne doit pas dépasser 80 caractères.")
    String nom,

    @NotBlank(message = "L'adresse e-mail est obligatoire.")
    @Email(message = "Adresse e-mail invalide.")
    @Size(max = 180)
    String email,

    @Size(max = 30, message = "Numéro de téléphone trop long.")
    @Pattern(regexp = "^$|^[0-9+().\\s-]{6,30}$", message = "Numéro de téléphone invalide.")
    String telephone
) {}

