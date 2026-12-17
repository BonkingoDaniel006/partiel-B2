package com.cwa.Vicetmel.service;

import com.cwa.Vicetmel.dto.CreateOrderRequest;
import com.cwa.Vicetmel.dto.CreatePaymentIntentRequest;
import com.cwa.Vicetmel.dto.OrderResponse;
import com.cwa.Vicetmel.dto.PaymentIntentResponse;
import com.cwa.Vicetmel.dto.StripeConfigResponse;
import com.cwa.Vicetmel.entity.Commande;
import com.cwa.Vicetmel.entity.Utilisateur;
import com.cwa.Vicetmel.repository.CommandeRepository;
import com.cwa.Vicetmel.repository.UtilisateurRepository;
import com.cwa.Vicetmel.service.StripeGateway.PaymentIntentResult;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class PaiementService {

    private static final int MIN_STRIPE_EUR_CENTIMES = 50;
    private static final long WEBHOOK_TOLERANCE_SECONDS = 300L;

    private final CommandeService commandeService;
    private final CommandeRepository commandeRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final StripeGateway stripeGateway;
    private final ObjectMapper objectMapper;
    private final String publishableKey;
    private final String webhookSecret;

    public PaiementService(
        CommandeService commandeService,
        CommandeRepository commandeRepository,
        UtilisateurRepository utilisateurRepository,
        StripeGateway stripeGateway,
        ObjectMapper objectMapper,
        @Value("${stripe.publishable-key:}") String publishableKey,
        @Value("${stripe.webhook-secret:}") String webhookSecret
    ) {
        this.commandeService = commandeService;
        this.commandeRepository = commandeRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.stripeGateway = stripeGateway;
        this.objectMapper = objectMapper;
        this.publishableKey = publishableKey == null ? "" : publishableKey.trim();
        this.webhookSecret = webhookSecret == null ? "" : webhookSecret.trim();
    }

    public StripeConfigResponse getPublicConfig() {
        if (publishableKey.isBlank() || !publishableKey.startsWith("pk_")) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "La clé publique Stripe n'est pas configurée."
            );
        }
        return new StripeConfigResponse(publishableKey);
    }

    @Transactional
    public PaymentIntentResponse createPaymentIntent(String email, CreatePaymentIntentRequest request) {
        Commande commande = commandeService.createPendingOrder(
            email,
            new CreateOrderRequest(request.items(), request.modeReception(), request.codePromo())
        );

        if (commande.getTotalCentimes() < MIN_STRIPE_EUR_CENTIMES) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Le montant minimum pour un paiement par carte est de 0,50 €."
            );
        }

        Utilisateur utilisateur = commande.getUtilisateur();
        Map<String, String> metadata = new LinkedHashMap<>();
        metadata.put("commande_id", String.valueOf(commande.getId()));
        metadata.put("commande_numero", commande.getNumero());
        metadata.put("utilisateur_id", String.valueOf(utilisateur.getId()));

        PaymentIntentResult intent = stripeGateway.createPaymentIntent(
            commande.getTotalCentimes(),
            "eur",
            "order-" + commande.getNumero(),
            metadata,
            utilisateur.getEmail(),
            "Commande Vic & Mel " + commande.getNumero()
        );

        if (intent.id().isBlank() || intent.clientSecret().isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Réponse invalide du service de paiement."
            );
        }

        commande.setStripePaymentIntentId(intent.id());
        commandeRepository.save(commande);

        return new PaymentIntentResponse(
            intent.clientSecret(),
            intent.id(),
            commande.getId(),
            commande.getNumero(),
            commande.getTotalCentimes()
        );
    }

    @Transactional
    public OrderResponse confirmPayment(String email, String paymentIntentId) {
        Utilisateur utilisateur = utilisateurRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentification requise."));

        Commande commande = commandeRepository
            .findByStripePaymentIntentIdAndUtilisateurId(paymentIntentId, utilisateur.getId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paiement introuvable."));

        if ("PAYEE".equals(commande.getStatut())) {
            return CommandeService.toOrderResponse(commande);
        }

        PaymentIntentResult intent = stripeGateway.retrievePaymentIntent(paymentIntentId);
        verifyPaymentIntentMatchesOrder(intent, commande, utilisateur);

        commande.setStatut("PAYEE");
        commande.setPayeeLe(Instant.now());
        commandeRepository.save(commande);

        return CommandeService.toOrderResponse(commande);
    }

    @Transactional
    public void handleWebhook(String payload, String signatureHeader) {
        if (webhookSecret.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Webhook Stripe non configuré."
            );
        }
        verifyWebhookSignature(payload, signatureHeader, webhookSecret, Instant.now());

        JsonNode event;
        try {
            event = objectMapper.readTree(payload);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payload webhook invalide.");
        }

        String eventType = event.path("type").asString("");
        JsonNode dataObject = event.path("data").path("object");
        String paymentIntentId = dataObject.path("id").asString("");
        if (paymentIntentId.isBlank()) {
            return;
        }

        if ("payment_intent.succeeded".equals(eventType)) {
            commandeRepository.findByStripePaymentIntentId(paymentIntentId).ifPresent(commande -> {
                if ("PAYEE".equals(commande.getStatut())) {
                    return;
                }
                long amountReceived = dataObject.path("amount_received").asLong(0L);
                String currency = dataObject.path("currency").asString("");
                if ("eur".equalsIgnoreCase(currency) && amountReceived >= commande.getTotalCentimes()) {
                    commande.setStatut("PAYEE");
                    commande.setPayeeLe(Instant.now());
                    commandeRepository.save(commande);
                }
            });
        } else if ("payment_intent.payment_failed".equals(eventType)) {
            commandeRepository.findByStripePaymentIntentId(paymentIntentId).ifPresent(commande -> {
                if (!"PAYEE".equals(commande.getStatut())) {
                    commande.setStatut("PAIEMENT_ECHOUE");
                    commandeRepository.save(commande);
                }
            });
        }
    }

    public static void verifyWebhookSignature(
        String payload,
        String signatureHeader,
        String secret,
        Instant now
    ) {
        if (payload == null || signatureHeader == null || signatureHeader.isBlank() || secret == null || secret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Signature webhook manquante.");
        }

        long timestamp = -1L;
        List<String> signatures = new ArrayList<>();
        for (String part : signatureHeader.split(",")) {
            String[] kv = part.trim().split("=", 2);
            if (kv.length != 2) {
                continue;
            }
            if ("t".equals(kv[0])) {
                try {
                    timestamp = Long.parseLong(kv[1]);
                } catch (NumberFormatException ex) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Horodatage webhook invalide.");
                }
            } else if ("v1".equals(kv[0])) {
                signatures.add(kv[1]);
            }
        }

        if (timestamp <= 0 || signatures.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "En-tête Stripe-Signature invalide.");
        }

        long ageSeconds = Math.abs(now.getEpochSecond() - timestamp);
        if (ageSeconds > WEBHOOK_TOLERANCE_SECONDS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Signature webhook expirée.");
        }

        String signedPayload = timestamp + "." + payload;
        byte[] expectedBytes = hmacSha256Hex(secret, signedPayload).getBytes(StandardCharsets.UTF_8);

        boolean matched = false;
        for (String candidate : signatures) {
            byte[] candidateBytes = candidate.getBytes(StandardCharsets.UTF_8);
            if (MessageDigest.isEqual(expectedBytes, candidateBytes)) {
                matched = true;
                break;
            }
        }

        if (!matched) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Signature webhook invalide.");
        }
    }

    public static String hmacSha256Hex(String secret, String message) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(message.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException("Erreur HMAC-SHA256", ex);
        }
    }

    private static void verifyPaymentIntentMatchesOrder(
        PaymentIntentResult intent,
        Commande commande,
        Utilisateur utilisateur
    ) {
        if (!"succeeded".equals(intent.status())) {
            throw new ResponseStatusException(
                HttpStatus.PAYMENT_REQUIRED,
                "Le paiement n'a pas encore été validé par Stripe."
            );
        }
        if (!"eur".equalsIgnoreCase(intent.currency())
            || intent.amountReceived() < commande.getTotalCentimes()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Le montant payé ne correspond pas au total de la commande."
            );
        }
        String metaUserId = intent.metadata() != null ? intent.metadata().get("utilisateur_id") : null;
        if (metaUserId != null && !metaUserId.equals(String.valueOf(utilisateur.getId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Paiement non autorisé pour ce compte.");
        }
        String metaOrderId = intent.metadata() != null ? intent.metadata().get("commande_id") : null;
        if (metaOrderId != null && !metaOrderId.equals(String.valueOf(commande.getId()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le paiement ne correspond pas à cette commande.");
        }
    }
}

