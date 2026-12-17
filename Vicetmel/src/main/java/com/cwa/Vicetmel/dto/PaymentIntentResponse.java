package com.cwa.Vicetmel.dto;

public record PaymentIntentResponse(
    String clientSecret,
    String paymentIntentId,
    Long commandeId,
    String numero,
    Integer totalCentimes
) {}

