package com.cwa.Vicetmel.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record OrderItemRequest(
    @NotNull(message = "L'identifiant du produit est obligatoire.")
    Long produitId,

    @NotNull(message = "La quantité est obligatoire.")
    @Min(value = 1, message = "La quantité minimale est 1.")
    @Max(value = 50, message = "La quantité maximale par article est 50.")
    Integer quantite
) {}

