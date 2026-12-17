package com.cwa.Vicetmel.service;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class StripeHttpGateway implements StripeGateway {

    private static final String STRIPE_API_BASE = "https://api.stripe.com/v1";
    private static final Pattern PAYMENT_INTENT_ID_PATTERN = Pattern.compile("^pi_[A-Za-z0-9_]{8,100}$");

    private final String secretKey;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public StripeHttpGateway(
        @Value("${stripe.secret-key:}") String secretKey,
        ObjectMapper objectMapper
    ) {
        this.secretKey = secretKey == null ? "" : secretKey.trim();
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    }

    @Override
    public PaymentIntentResult createPaymentIntent(
        long amountCentimes,
        String currency,
        String idempotencyKey,
        Map<String, String> metadata,
        String receiptEmail,
        String description
    ) {
        ensureConfigured();

        Map<String, String> form = new LinkedHashMap<>();
        form.put("amount", String.valueOf(amountCentimes));
        form.put("currency", currency);
        form.put("automatic_payment_methods[enabled]", "true");
        if (description != null && !description.isBlank()) {
            form.put("description", description);
        }
        if (receiptEmail != null && !receiptEmail.isBlank()) {
            form.put("receipt_email", receiptEmail);
        }
        if (metadata != null) {
            for (Map.Entry<String, String> entry : metadata.entrySet()) {
                form.put("metadata[" + entry.getKey() + "]", entry.getValue());
            }
        }

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(STRIPE_API_BASE + "/payment_intents"))
            .timeout(Duration.ofSeconds(15))
            .header("Authorization", "Bearer " + secretKey)
            .header("Content-Type", "application/x-www-form-urlencoded")
            .header("Idempotency-Key", idempotencyKey)
            .POST(HttpRequest.BodyPublishers.ofString(encodeForm(form)))
            .build();

        return executeAndParse(request);
    }

    @Override
    public PaymentIntentResult retrievePaymentIntent(String paymentIntentId) {
        ensureConfigured();
        if (paymentIntentId == null || !PAYMENT_INTENT_ID_PATTERN.matcher(paymentIntentId).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Identifiant de paiement invalide.");
        }

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(STRIPE_API_BASE + "/payment_intents/" + paymentIntentId))
            .timeout(Duration.ofSeconds(15))
            .header("Authorization", "Bearer " + secretKey)
            .GET()
            .build();

        return executeAndParse(request);
    }

    private PaymentIntentResult executeAndParse(HttpRequest request) {
        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            JsonNode root = objectMapper.readTree(response.body());

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                String stripeType = root.path("error").path("type").asString("");
                if ("card_error".equals(stripeType) || "invalid_request_error".equals(stripeType)) {
                    throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Le paiement n'a pas pu être initialisé auprès du prestataire."
                    );
                }
                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Service de paiement temporairement indisponible."
                );
            }

            Map<String, String> metadata = new LinkedHashMap<>();
            JsonNode metadataNode = root.path("metadata");
            if (metadataNode.isObject()) {
                for (var entry : metadataNode.properties()) {
                    metadata.put(entry.getKey(), entry.getValue().asString(""));
                }
            }

            return new PaymentIntentResult(
                root.path("id").asString(""),
                root.path("client_secret").asString(""),
                root.path("status").asString(""),
                root.path("amount").asLong(0L),
                root.path("amount_received").asLong(0L),
                root.path("currency").asString(""),
                metadata
            );
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Service de paiement temporairement indisponible."
            );
        } catch (IOException ex) {
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Impossible de joindre le service de paiement."
            );
        }
    }

    private void ensureConfigured() {
        if (secretKey.isBlank() || !secretKey.startsWith("sk_")) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Le paiement Stripe n'est pas configuré sur le serveur."
            );
        }
    }

    private static String encodeForm(Map<String, String> form) {
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, String> entry : form.entrySet()) {
            if (!sb.isEmpty()) {
                sb.append('&');
            }
            sb.append(URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8));
            sb.append('=');
            sb.append(URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8));
        }
        return sb.toString();
    }
}

