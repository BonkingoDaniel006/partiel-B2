package com.cwa.Vicetmel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ConfirmPaymentRequest(
    @NotBlank(message = "L'identifiant de paiement est requis.")
    @Pattern(regexp = "^pi_[A-Za-z0-9_]{8,100}$", message = "Identifiant de paiement invalide.")
    String paymentIntentId
) {}

