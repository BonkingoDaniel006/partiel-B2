package com.cwa.Vicetmel.controller;

import com.cwa.Vicetmel.dto.ApiMessageResponse;
import com.cwa.Vicetmel.dto.ConfirmPaymentRequest;
import com.cwa.Vicetmel.dto.CreatePaymentIntentRequest;
import com.cwa.Vicetmel.dto.OrderResponse;
import com.cwa.Vicetmel.dto.PaymentIntentResponse;
import com.cwa.Vicetmel.dto.StripeConfigResponse;
import com.cwa.Vicetmel.security.AuthRateLimiter;
import com.cwa.Vicetmel.service.PaiementService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/paiement")
public class PaiementController {

    private final PaiementService paiementService;
    private final AuthRateLimiter rateLimiter;

    public PaiementController(PaiementService paiementService, AuthRateLimiter rateLimiter) {
        this.paiementService = paiementService;
        this.rateLimiter = rateLimiter;
    }

    @GetMapping("/config")
    public StripeConfigResponse getConfig() {
        return paiementService.getPublicConfig();
    }

    @PostMapping("/intent")
    public ResponseEntity<PaymentIntentResponse> createIntent(
        @Valid @RequestBody CreatePaymentIntentRequest request,
        Authentication authentication,
        HttpServletRequest httpRequest
    ) {
        rateLimiter.checkLimit("payment-intent", authentication.getName() + ":" + httpRequest.getRemoteAddr(), 10);
        PaymentIntentResponse response = paiementService.createPaymentIntent(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/confirmer")
    public OrderResponse confirmPayment(
        @Valid @RequestBody ConfirmPaymentRequest request,
        Authentication authentication,
        HttpServletRequest httpRequest
    ) {
        rateLimiter.checkLimit("payment-confirm", authentication.getName() + ":" + httpRequest.getRemoteAddr(), 15);
        return paiementService.confirmPayment(authentication.getName(), request.paymentIntentId());
    }

    @PostMapping("/webhook")
    public ApiMessageResponse webhook(
        @RequestBody String payload,
        @RequestHeader(value = "Stripe-Signature", required = false) String signatureHeader
    ) {
        paiementService.handleWebhook(payload, signatureHeader);
        return new ApiMessageResponse("ok");
    }
}

