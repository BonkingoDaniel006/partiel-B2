package com.cwa.Vicetmel.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
    @NotBlank(message = "L'adresse e-mail est obligatoire.")
    @Email(message = "Adresse e-mail invalide.")
    @Size(max = 180)
    String email,

    @NotBlank(message = "Le mot de passe est obligatoire.")
    @Size(max = 72)
    String motDePasse
) {}

