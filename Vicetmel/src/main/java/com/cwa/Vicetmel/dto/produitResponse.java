package com.cwa.Vicetmel.dto;

public record produitResponse(
    Long id, String nom, String type, Integer prix, String description
) {
}