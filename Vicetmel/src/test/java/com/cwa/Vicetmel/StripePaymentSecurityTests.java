package com.cwa.Vicetmel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cwa.Vicetmel.entity.Commande;
import com.cwa.Vicetmel.entity.Produit;
import com.cwa.Vicetmel.repository.CommandeRepository;
import com.cwa.Vicetmel.repository.ProduitRepository;
import com.cwa.Vicetmel.repository.UtilisateurRepository;
import com.cwa.Vicetmel.security.AuthRateLimiter;
import com.cwa.Vicetmel.service.PaiementService;
import com.cwa.Vicetmel.service.StripeGateway;
import com.cwa.Vicetmel.service.StripeGateway.PaymentIntentResult;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class StripePaymentSecurityTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProduitRepository produitRepository;

    @Autowired
    private UtilisateurRepository utilisateurRepository;

    @Autowired
    private CommandeRepository commandeRepository;

    @Autowired
    private AuthRateLimiter rateLimiter;

    @MockitoBean
    private StripeGateway stripeGateway;

    private Produit bougieMonoi;

    @BeforeEach
    void setUp() {
        rateLimiter.clearAll();
        commandeRepository.deleteAll();
        utilisateurRepository.deleteAll();
        produitRepository.deleteAll();

        bougieMonoi = produitRepository.save(new Produit(
            "Monoï de Tahiti",
            "Bougie",
            24,
            "140 g · 40 h",
            "/static/img/bougie1.jpg"
        ));
    }

    private String fetchCsrfToken() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
            .andExpect(status().isOk())
            .andReturn();
        return result.getResponse().getCookie("XSRF-TOKEN") != null
            ? result.getResponse().getCookie("XSRF-TOKEN").getValue()
            : extractSetCookie(result, "XSRF-TOKEN");
    }

    private static String extractSetCookie(MvcResult result, String name) {
        for (String header : result.getResponse().getHeaders("Set-Cookie")) {
            if (header.startsWith(name + "=")) {
                String val = header.substring(name.length() + 1);
                int idx = val.indexOf(';');
                return idx >= 0 ? val.substring(0, idx) : val;
            }
        }
        return null;
    }

    private MockHttpSession registerAndGetSession(String email, String csrf) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                .cookie(new Cookie("XSRF-TOKEN", csrf))
                .header("X-XSRF-TOKEN", csrf)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "prenom":"Camille",
                      "nom":"Martin",
                      "email":"%s",
                      "motDePasse":"BougieSantal2026",
                      "conditionsAcceptees":true,
                      "newsletter":false
                    }
                    """.formatted(email)))
            .andExpect(status().isCreated())
            .andReturn();
        return (MockHttpSession) res.getRequest().getSession(false);
    }

    @Test
    void publishableConfigIsExposedWithoutSecretKey() throws Exception {
        mockMvc.perform(get("/api/paiement/config"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.publishableKey").value("pk_test_mock_vicetmel_123456"))
            .andExpect(jsonPath("$.secretKey").doesNotExist());
    }

    @Test
    void paymentEndpointsRequireAuthenticationAndCsrf() throws Exception {
        String csrf = fetchCsrfToken();

        mockMvc.perform(post("/api/paiement/intent")
                .cookie(new Cookie("XSRF-TOKEN", csrf))
                .header("X-XSRF-TOKEN", csrf)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"produitId\":1,\"quantite\":1}],\"modeReception\":\"pickup\"}"))
            .andExpect(status().isUnauthorized());

        MockHttpSession session = registerAndGetSession("nocsrf@exemple.fr", csrf);
        mockMvc.perform(post("/api/paiement/intent")
                .session(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"produitId\":1,\"quantite\":1}],\"modeReception\":\"pickup\"}"))
            .andExpect(status().isForbidden());
    }

    @Test
    void createIntentCalculatesTotalServerSideAndConfirmsPaidOrderSecurely() throws Exception {
        String csrf = fetchCsrfToken();
        MockHttpSession aliceSession = registerAndGetSession("alice.stripe@exemple.fr", csrf);

        when(stripeGateway.createPaymentIntent(anyLong(), anyString(), anyString(), any(), anyString(), anyString()))
            .thenAnswer(invocation -> {
                long amount = invocation.getArgument(0);
                @SuppressWarnings("unchecked")
                Map<String, String> meta = invocation.getArgument(3);
                assertThat(amount).isEqualTo(4320L); // 2 * 2400 = 4800 - 10% (VIC10) = 4320
                return new PaymentIntentResult(
                    "pi_test_alice_001",
                    "pi_test_alice_001_secret_xyz",
                    "requires_payment_method",
                    amount,
                    0L,
                    "eur",
                    meta
                );
            });

        mockMvc.perform(post("/api/paiement/intent")
                .session(aliceSession)
                .cookie(new Cookie("XSRF-TOKEN", csrf))
                .header("X-XSRF-TOKEN", csrf)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"produitId\":" + bougieMonoi.getId()
                    + ",\"quantite\":2}],\"modeReception\":\"pickup\",\"codePromo\":\"VIC10\"}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.clientSecret").value("pi_test_alice_001_secret_xyz"))
            .andExpect(jsonPath("$.paymentIntentId").value("pi_test_alice_001"))
            .andExpect(jsonPath("$.totalCentimes").value(4320));

        Commande savedOrder = commandeRepository.findByStripePaymentIntentId("pi_test_alice_001").orElseThrow();
        assertThat(savedOrder.getStatut()).isEqualTo("EN_ATTENTE_PAIEMENT");

        // Bob cannot confirm Alice's PaymentIntent (IDOR protection)
        MockHttpSession bobSession = registerAndGetSession("bob.stripe@exemple.fr", csrf);
        mockMvc.perform(post("/api/paiement/confirmer")
                .session(bobSession)
                .cookie(new Cookie("XSRF-TOKEN", csrf))
                .header("X-XSRF-TOKEN", csrf)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"paymentIntentId\":\"pi_test_alice_001\"}"))
            .andExpect(status().isNotFound());

        // Underpaid or unpaid intent is rejected
        when(stripeGateway.retrievePaymentIntent("pi_test_alice_001")).thenReturn(
            new PaymentIntentResult(
                "pi_test_alice_001",
                "pi_test_alice_001_secret_xyz",
                "requires_action",
                4320L,
                0L,
                "eur",
                Map.of(
                    "commande_id", String.valueOf(savedOrder.getId()),
                    "utilisateur_id", String.valueOf(savedOrder.getUtilisateur().getId())
                )
            )
        );
        mockMvc.perform(post("/api/paiement/confirmer")
                .session(aliceSession)
                .cookie(new Cookie("XSRF-TOKEN", csrf))
                .header("X-XSRF-TOKEN", csrf)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"paymentIntentId\":\"pi_test_alice_001\"}"))
            .andExpect(status().isPaymentRequired());

        // Valid succeeded intent marks order PAYEE
        when(stripeGateway.retrievePaymentIntent("pi_test_alice_001")).thenReturn(
            new PaymentIntentResult(
                "pi_test_alice_001",
                "pi_test_alice_001_secret_xyz",
                "succeeded",
                4320L,
                4320L,
                "eur",
                Map.of(
                    "commande_id", String.valueOf(savedOrder.getId()),
                    "utilisateur_id", String.valueOf(savedOrder.getUtilisateur().getId())
                )
            )
        );
        mockMvc.perform(post("/api/paiement/confirmer")
                .session(aliceSession)
                .cookie(new Cookie("XSRF-TOKEN", csrf))
                .header("X-XSRF-TOKEN", csrf)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"paymentIntentId\":\"pi_test_alice_001\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.statut").value("PAYEE"));

        assertThat(commandeRepository.findByStripePaymentIntentId("pi_test_alice_001").orElseThrow().getPayeeLe())
            .isNotNull();
    }

    @Test
    void webhookVerifiesHmacSignatureAndRejectsForgedPayloads() throws Exception {
        String csrf = fetchCsrfToken();
        MockHttpSession session = registerAndGetSession("webhook@exemple.fr", csrf);

        when(stripeGateway.createPaymentIntent(anyLong(), anyString(), anyString(), any(), anyString(), anyString()))
            .thenReturn(new PaymentIntentResult(
                "pi_test_webhook_002",
                "pi_test_webhook_002_secret",
                "requires_payment_method",
                2400L,
                0L,
                "eur",
                Map.of()
            ));

        mockMvc.perform(post("/api/paiement/intent")
                .session(session)
                .cookie(new Cookie("XSRF-TOKEN", csrf))
                .header("X-XSRF-TOKEN", csrf)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"produitId\":" + bougieMonoi.getId()
                    + ",\"quantite\":1}],\"modeReception\":\"pickup\"}"))
            .andExpect(status().isCreated());

        String payload = """
            {"type":"payment_intent.succeeded","data":{"object":{"id":"pi_test_webhook_002","amount_received":2400,"currency":"eur"}}}
            """;

        // Forged signature rejected
        mockMvc.perform(post("/api/paiement/webhook")
                .header("Stripe-Signature", "t=" + Instant.now().getEpochSecond() + ",v1=deadbeef")
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload))
            .andExpect(status().isBadRequest());

        assertThat(commandeRepository.findByStripePaymentIntentId("pi_test_webhook_002").orElseThrow().getStatut())
            .isEqualTo("EN_ATTENTE_PAIEMENT");

        // Valid HMAC-SHA256 signature accepted without CSRF cookie
        long ts = Instant.now().getEpochSecond();
        String sig = PaiementService.hmacSha256Hex("whsec_test_mock_vicetmel_123456", ts + "." + payload);
        mockMvc.perform(post("/api/paiement/webhook")
                .header("Stripe-Signature", "t=" + ts + ",v1=" + sig)
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload))
            .andExpect(status().isOk());

        assertThat(commandeRepository.findByStripePaymentIntentId("pi_test_webhook_002").orElseThrow().getStatut())
            .isEqualTo("PAYEE");
    }
}

