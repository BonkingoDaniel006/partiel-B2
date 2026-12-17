package com.cwa.Vicetmel.dto;

public record AddressResponse(
    String rue,
    String codePostal,
    String ville,
    String pays
) {}

