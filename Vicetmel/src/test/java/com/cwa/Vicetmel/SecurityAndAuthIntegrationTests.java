package com.cwa.Vicetmel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cwa.Vicetmel.entity.Produit;
import com.cwa.Vicetmel.entity.Utilisateur;
import com.cwa.Vicetmel.repository.CommandeRepository;
import com.cwa.Vicetmel.repository.ProduitRepository;
import com.cwa.Vicetmel.repository.UtilisateurRepository;
import com.cwa.Vicetmel.security.AuthRateLimiter;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
class SecurityAndAuthIntegrationTests {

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
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.headerName").value("X-XSRF-TOKEN"))
            .andReturn();

        String token = extractCookieValue(result, "XSRF-TOKEN");
        assertThat(token).isNotBlank();
        return token;
    }

    private static MockHttpServletRequestBuilder withRealCsrf(MockHttpServletRequestBuilder builder, String token) {
        return builder
            .cookie(new Cookie("XSRF-TOKEN", token))
            .header("X-XSRF-TOKEN", token);
    }

    private static String extractCookieValue(MvcResult result, String cookieName) {
        if (result.getResponse().getCookie(cookieName) != null) {
            return result.getResponse().getCookie(cookieName).getValue();
        }
        for (String header : result.getResponse().getHeaders("Set-Cookie")) {
            if (header.startsWith(cookieName + "=")) {
                String afterEq = header.substring(cookieName.length() + 1);
                int semi = afterEq.indexOf(';');
                return semi >= 0 ? afterEq.substring(0, semi) : afterEq;
            }
        }
        return null;
    }

    @Test
    void publicCatalogAndPagesAreAccessibleWithoutLoginAndEmitSecurityHeaders() throws Exception {
        mockMvc.perform(get("/api/produits"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].nom").value("Monoï de Tahiti"))
            .andExpect(header().exists("Content-Security-Policy"))
            .andExpect(header().string("X-Frame-Options", "DENY"))
            .andExpect(header().string("X-Content-Type-Options", "nosniff"));

        mockMvc.perform(get("/api/produits/" + bougieMonoi.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.prix").value(24));

        mockMvc.perform(get("/boutique"))
            .andExpect(status().isOk());

        mockMvc.perform(get("/panier"))
            .andExpect(status().isOk());
    }

    @Test
    void protectedEndpointsRejectUnauthenticatedRequests() throws Exception {
        String csrfToken = fetchCsrfToken();

        mockMvc.perform(get("/api/auth/me"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/compte"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/commandes"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(withRealCsrf(post("/api/commandes"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"produitId\":1,\"quantite\":1}],\"modeReception\":\"pickup\"}"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void mutatingEndpointsRequireCsrfToken() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "prenom":"Camille",
                      "nom":"Martin",
                      "email":"camille@exemple.fr",
                      "motDePasse":"BougieSantal2026",
                      "conditionsAcceptees":true,
                      "newsletter":false
                    }
                    """))
            .andExpect(status().isForbidden());
    }

    @Test
    void registerEnforcesPasswordPolicyAndHashesPassword() throws Exception {
        String csrfToken = fetchCsrfToken();

        mockMvc.perform(withRealCsrf(post("/api/auth/register"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "prenom":"Camille",
                      "nom":"Martin",
                      "email":"camille@exemple.fr",
                      "motDePasse":"password1234",
                      "conditionsAcceptees":true,
                      "newsletter":false
                    }
                    """))
            .andExpect(status().isBadRequest());

        mockMvc.perform(withRealCsrf(post("/api/auth/register"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "prenom":"Camille",
                      "nom":"Martin",
                      "email":"camille@exemple.fr",
                      "motDePasse":"MonoiDeTahiti99",
                      "conditionsAcceptees":true,
                      "newsletter":true
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.email").value("camille@exemple.fr"))
            .andExpect(jsonPath("$.motDePasseHash").doesNotExist());

        Utilisateur saved = utilisateurRepository.findByEmailIgnoreCase("camille@exemple.fr").orElseThrow();
        assertThat(saved.getMotDePasseHash()).startsWith("$2");
        assertThat(saved.getMotDePasseHash()).doesNotContain("MonoiDeTahiti99");
    }

    @Test
    void loginLocksAccountAfterFiveFailedAttempts() throws Exception {
        String csrfToken = fetchCsrfToken();

        mockMvc.perform(withRealCsrf(post("/api/auth/register"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "prenom":"Camille",
                      "nom":"Martin",
                      "email":"locktest@exemple.fr",
                      "motDePasse":"BougieCoton2026",
                      "conditionsAcceptees":true,
                      "newsletter":false
                    }
                    """))
            .andExpect(status().isCreated());

        for (int i = 0; i < 4; i++) {
            mockMvc.perform(withRealCsrf(post("/api/auth/login"), csrfToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {"email":"locktest@exemple.fr","motDePasse":"MauvaisPasse123"}
                        """))
                .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(withRealCsrf(post("/api/auth/login"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"locktest@exemple.fr","motDePasse":"MauvaisPasse123"}
                    """))
            .andExpect(status().isTooManyRequests());

        mockMvc.perform(withRealCsrf(post("/api/auth/login"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"locktest@exemple.fr","motDePasse":"BougieCoton2026"}
                    """))
            .andExpect(status().isTooManyRequests());
    }

    @Test
    void fullAuthenticatedFlowOrderCreationIdorAndAccountDeletion() throws Exception {
        String csrfToken = fetchCsrfToken();

        MvcResult regA = mockMvc.perform(withRealCsrf(post("/api/auth/register"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "prenom":"Alice",
                      "nom":"Durand",
                      "email":"alice@exemple.fr",
                      "motDePasse":"CireVegetale2026",
                      "conditionsAcceptees":true,
                      "newsletter":false
                    }
                    """))
            .andExpect(status().isCreated())
            .andReturn();

        MockHttpSession sessionA = (MockHttpSession) regA.getRequest().getSession(false);
        assertThat(sessionA).isNotNull();

        mockMvc.perform(withRealCsrf(put("/api/compte/adresse"), csrfToken)
                .session(sessionA)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"rue":"12 rue des Lilas","codePostal":"59130","ville":"Lambersart","pays":"France"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.ville").value("Lambersart"));

        mockMvc.perform(withRealCsrf(post("/api/commandes"), csrfToken)
                .session(sessionA)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"produitId\":" + bougieMonoi.getId()
                    + ",\"quantite\":2}],\"modeReception\":\"delivery\",\"codePromo\":\"VIC10\"}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.sousTotalCentimes").value(4800))
            .andExpect(jsonPath("$.reductionCentimes").value(480))
            .andExpect(jsonPath("$.fraisLivraisonCentimes").value(490))
            .andExpect(jsonPath("$.totalCentimes").value(4810));

        Long orderId = commandeRepository.findAll().get(0).getId();

        MvcResult regB = mockMvc.perform(withRealCsrf(post("/api/auth/register"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "prenom":"Bob",
                      "nom":"Leroy",
                      "email":"bob@exemple.fr",
                      "motDePasse":"ParfumGrasse2026",
                      "conditionsAcceptees":true,
                      "newsletter":false
                    }
                    """))
            .andExpect(status().isCreated())
            .andReturn();
        MockHttpSession sessionB = (MockHttpSession) regB.getRequest().getSession(false);

        mockMvc.perform(get("/api/commandes/" + orderId).session(sessionB))
            .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/compte/export").session(sessionA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.profil.email").value("alice@exemple.fr"))
            .andExpect(jsonPath("$.commandes[0].totalCentimes").value(4810));

        mockMvc.perform(withRealCsrf(delete("/api/compte"), csrfToken)
                .session(sessionA)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"motDePasse\":\"CireVegetale2026\"}"))
            .andExpect(status().isOk());

        assertThat(utilisateurRepository.findByEmailIgnoreCase("alice@exemple.fr")).isEmpty();
    }

    @Test
    void corsAllowsProductionFrontendAndRejectsUntrustedOrigin() throws Exception {
        mockMvc.perform(get("/api/produits")
                .header("Origin", "https://vicetmel.onrender.com"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "https://vicetmel.onrender.com"))
            .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

        mockMvc.perform(get("/api/produits")
                .header("Origin", "https://evil.example"))
            .andExpect(status().isForbidden());
    }

    @Test
    void realCsrfEndpointLoginSessionRotationChangePasswordAndForgotPassword() throws Exception {
        String csrfToken = fetchCsrfToken();

        MvcResult regRes = mockMvc.perform(withRealCsrf(post("/api/auth/register"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "prenom":"Lucie",
                      "nom":"Bernard",
                      "email":"lucie@exemple.fr",
                      "motDePasse":"FleurOranger2026",
                      "conditionsAcceptees":true,
                      "newsletter":false
                    }
                    """))
            .andExpect(status().isCreated())
            .andReturn();

        MockHttpSession session = (MockHttpSession) regRes.getRequest().getSession(false);
        assertThat(session).isNotNull();

        mockMvc.perform(withRealCsrf(post("/api/auth/logout"), csrfToken).session(session))
            .andExpect(status().isOk());

        MockHttpSession preLoginSession = new MockHttpSession();
        String preLoginId = preLoginSession.getId();

        MvcResult loginRes = mockMvc.perform(withRealCsrf(post("/api/auth/login"), csrfToken)
                .session(preLoginSession)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"lucie@exemple.fr","motDePasse":"FleurOranger2026"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.prenom").value("Lucie"))
            .andReturn();

        assertThat(loginRes.getRequest().getSession(false).getId()).isNotEqualTo(preLoginId);

        mockMvc.perform(withRealCsrf(post("/api/auth/change-password"), csrfToken)
                .session(preLoginSession)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"motDePasseActuel":"FleurOranger2026","nouveauMotDePasse":"SantalBoise2027"}
                    """))
            .andExpect(status().isOk());

        mockMvc.perform(withRealCsrf(post("/api/auth/forgot-password"), csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"inconnu@exemple.fr\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.message").value(
                "Si un compte correspond à cette adresse e-mail, un lien de réinitialisation a été envoyé."
            ));
    }
}
