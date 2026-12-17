package com.cwa.Vicetmel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DeleteAccountRequest(
    @NotBlank(message = "Veuillez confirmer votre mot de passe pour supprimer votre compte.")
    @Size(max = 72)
    String motDePasse
) {}

