package com.cwa.Vicetmel.dto;

public record OrderLineResponse(
    Long produitId,
    String nom,
    String description,
    Integer prixUnitaireCentimes,
    Integer quantite,
    Integer totalLigneCentimes
) {}

