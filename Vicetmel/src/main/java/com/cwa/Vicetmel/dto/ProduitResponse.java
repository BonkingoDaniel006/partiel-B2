package com.cwa.Vicetmel.dto;

public record ProduitResponse(
    Long id, String nom, String type, Integer prix, String description, String image
) {
}