package com.cwa.Vicetmel.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ProduitRequest(
    @NotBlank @Size(max = 80) String nom,
    @NotBlank @Size(max = 80) String type,
    @NotNull @Min(1) @Max(10000) Integer prix,
    @NotBlank @Size(max = 250) String description,
    @NotBlank
    @Size(max = 255)
    @Pattern(regexp = "^/static/img/[A-Za-z0-9._-]+$", message = "Chemin d'image invalide")
    String image
) {}
