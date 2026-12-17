package com.cwa.Vicetmel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateAddressRequest(
    @NotBlank(message = "La rue est obligatoire.")
    @Size(max = 160)
    String rue,

    @NotBlank(message = "Le code postal est obligatoire.")
    @Size(max = 20)
    @Pattern(regexp = "^[A-Za-z0-9\\s-]{3,20}$", message = "Code postal invalide.")
    String codePostal,

    @NotBlank(message = "La ville est obligatoire.")
    @Size(max = 100)
    String ville,

    @NotBlank(message = "Le pays est obligatoire.")
    @Size(max = 80)
    String pays
) {}

