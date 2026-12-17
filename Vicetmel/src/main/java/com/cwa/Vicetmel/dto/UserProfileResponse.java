package com.cwa.Vicetmel.dto;

import java.time.Instant;

public record UserProfileResponse(
    Long id,
    String prenom,
    String nom,
    String email,
    String telephone,
    boolean newsletter,
    AddressResponse adresse,
    Instant creeLe
) {}

