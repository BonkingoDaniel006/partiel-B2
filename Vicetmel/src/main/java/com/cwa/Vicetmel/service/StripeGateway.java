package com.cwa.Vicetmel.service;

import java.util.Map;

public interface StripeGateway {

    PaymentIntentResult createPaymentIntent(
        long amountCentimes,
        String currency,
        String idempotencyKey,
        Map<String, String> metadata,
        String receiptEmail,
        String description
    );

    PaymentIntentResult retrievePaymentIntent(String paymentIntentId);

    record PaymentIntentResult(
        String id,
        String clientSecret,
        String status,
        long amount,
        long amountReceived,
        String currency,
        Map<String, String> metadata
    ) {}
}

