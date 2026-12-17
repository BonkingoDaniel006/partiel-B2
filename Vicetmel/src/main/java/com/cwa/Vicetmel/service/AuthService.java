package com.cwa.Vicetmel.service;

import com.cwa.Vicetmel.dto.AddressResponse;
import com.cwa.Vicetmel.dto.ApiMessageResponse;
import com.cwa.Vicetmel.dto.ChangePasswordRequest;
import com.cwa.Vicetmel.dto.ForgotPasswordRequest;
import com.cwa.Vicetmel.dto.LoginRequest;
import com.cwa.Vicetmel.dto.RegisterRequest;
import com.cwa.Vicetmel.dto.ResetPasswordRequest;
import com.cwa.Vicetmel.dto.UserProfileResponse;
import com.cwa.Vicetmel.entity.Utilisateur;
import com.cwa.Vicetmel.repository.UtilisateurRepository;
import com.cwa.Vicetmel.security.PasswordPolicyValidator;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration LOCKOUT_DURATION = Duration.ofMinutes(15);
    private static final Duration RESET_TOKEN_TTL = Duration.ofMinutes(15);
    private static final String DUMMY_BCRYPT_HASH =
        "$2a$12$7EqJtq98hPqEX7fNZaFWoOHiH8nV8rN6jF6v9u8lV1gH1nJ6S8x7u";

    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordPolicyValidator passwordPolicyValidator;
    private final SecurityContextRepository securityContextRepository;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
        UtilisateurRepository utilisateurRepository,
        PasswordEncoder passwordEncoder,
        PasswordPolicyValidator passwordPolicyValidator,
        SecurityContextRepository securityContextRepository
    ) {
        this.utilisateurRepository = utilisateurRepository;
        this.passwordEncoder = passwordEncoder;
        this.passwordPolicyValidator = passwordPolicyValidator;
        this.securityContextRepository = securityContextRepository;
    }

    @Transactional
    public UserProfileResponse register(
        RegisterRequest request,
        HttpServletRequest httpRequest,
        HttpServletResponse httpResponse
    ) {
        String email = normalizeEmail(request.email());
        passwordPolicyValidator.validate(request.motDePasse(), email);

        if (utilisateurRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Impossible de créer le compte avec cette adresse e-mail."
            );
        }

        Utilisateur utilisateur = new Utilisateur(
            request.prenom().trim(),
            request.nom().trim(),
            email,
            passwordEncoder.encode(request.motDePasse()),
            request.newsletter(),
            request.conditionsAcceptees()
        );
        utilisateur = utilisateurRepository.save(utilisateur);

        bindAuthenticatedSession(utilisateur, httpRequest, httpResponse);
        return toProfileResponse(utilisateur);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public UserProfileResponse login(
        LoginRequest request,
        HttpServletRequest httpRequest,
        HttpServletResponse httpResponse
    ) {
        String email = normalizeEmail(request.email());
        Utilisateur utilisateur = utilisateurRepository.findByEmailIgnoreCase(email).orElse(null);

        if (utilisateur == null) {
            passwordEncoder.matches(request.motDePasse(), DUMMY_BCRYPT_HASH);
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Adresse e-mail ou mot de passe incorrect."
            );
        }

        Instant now = Instant.now();
        if (utilisateur.getBloqueJusqua() != null) {
            if (now.isBefore(utilisateur.getBloqueJusqua())) {
                throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Connexion temporairement bloquée après 5 essais incorrects. Réessayez dans 15 minutes."
                );
            }
            utilisateur.setTentativesEchouees(0);
            utilisateur.setBloqueJusqua(null);
        }

        if (!passwordEncoder.matches(request.motDePasse(), utilisateur.getMotDePasseHash())) {
            int attempts = utilisateur.getTentativesEchouees() + 1;
            utilisateur.setTentativesEchouees(attempts);
            if (attempts >= MAX_FAILED_ATTEMPTS) {
                utilisateur.setBloqueJusqua(now.plus(LOCKOUT_DURATION));
                utilisateurRepository.save(utilisateur);
                throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Connexion temporairement bloquée après 5 essais incorrects. Réessayez dans 15 minutes."
                );
            }
            utilisateurRepository.save(utilisateur);
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Adresse e-mail ou mot de passe incorrect."
            );
        }

        if (utilisateur.getTentativesEchouees() > 0 || utilisateur.getBloqueJusqua() != null) {
            utilisateur.setTentativesEchouees(0);
            utilisateur.setBloqueJusqua(null);
            utilisateurRepository.save(utilisateur);
        }

        bindAuthenticatedSession(utilisateur, httpRequest, httpResponse);
        return toProfileResponse(utilisateur);
    }

    public void logout(HttpServletRequest request, HttpServletResponse response, Authentication authentication) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
    }

    @Transactional
    public ApiMessageResponse forgotPassword(ForgotPasswordRequest request) {
        String email = normalizeEmail(request.email());
        utilisateurRepository.findByEmailIgnoreCase(email).ifPresent(utilisateur -> {
            byte[] tokenBytes = new byte[32];
            secureRandom.nextBytes(tokenBytes);
            String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);
            utilisateur.setResetTokenHash(sha256Hex(rawToken));
            utilisateur.setResetTokenExpiration(Instant.now().plus(RESET_TOKEN_TTL));
            utilisateurRepository.save(utilisateur);
        });

        return new ApiMessageResponse(
            "Si un compte correspond à cette adresse e-mail, un lien de réinitialisation a été envoyé."
        );
    }

    @Transactional
    public ApiMessageResponse resetPassword(ResetPasswordRequest request) {
        String tokenHash = sha256Hex(request.token().trim());
        Utilisateur utilisateur = utilisateurRepository.findByResetTokenHash(tokenHash)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Jeton de réinitialisation invalide ou expiré."
            ));

        if (utilisateur.getResetTokenExpiration() == null
            || Instant.now().isAfter(utilisateur.getResetTokenExpiration())) {
            utilisateur.setResetTokenHash(null);
            utilisateur.setResetTokenExpiration(null);
            utilisateurRepository.save(utilisateur);
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Jeton de réinitialisation invalide ou expiré."
            );
        }

        passwordPolicyValidator.validate(request.nouveauMotDePasse(), utilisateur.getEmail());
        utilisateur.setMotDePasseHash(passwordEncoder.encode(request.nouveauMotDePasse()));
        utilisateur.setResetTokenHash(null);
        utilisateur.setResetTokenExpiration(null);
        utilisateur.setTentativesEchouees(0);
        utilisateur.setBloqueJusqua(null);
        utilisateurRepository.save(utilisateur);

        return new ApiMessageResponse("Votre mot de passe a bien été réinitialisé.");
    }

    @Transactional
    public ApiMessageResponse changePassword(String email, ChangePasswordRequest request) {
        Utilisateur utilisateur = utilisateurRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentification requise."));

        if (!passwordEncoder.matches(request.motDePasseActuel(), utilisateur.getMotDePasseHash())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Le mot de passe actuel est incorrect."
            );
        }

        if (request.motDePasseActuel().equals(request.nouveauMotDePasse())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Le nouveau mot de passe doit être différent de l'ancien."
            );
        }

        passwordPolicyValidator.validate(request.nouveauMotDePasse(), utilisateur.getEmail());
        utilisateur.setMotDePasseHash(passwordEncoder.encode(request.nouveauMotDePasse()));
        utilisateurRepository.save(utilisateur);

        return new ApiMessageResponse("Votre mot de passe a bien été modifié.");
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentProfile(String email) {
        Utilisateur utilisateur = utilisateurRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentification requise."));
        return toProfileResponse(utilisateur);
    }

    public static UserProfileResponse toProfileResponse(Utilisateur utilisateur) {
        AddressResponse address = null;
        if (utilisateur.getAdresseRue() != null && !utilisateur.getAdresseRue().isBlank()) {
            address = new AddressResponse(
                utilisateur.getAdresseRue(),
                utilisateur.getAdresseCodePostal(),
                utilisateur.getAdresseVille(),
                utilisateur.getAdressePays()
            );
        }
        return new UserProfileResponse(
            utilisateur.getId(),
            utilisateur.getPrenom(),
            utilisateur.getNom(),
            utilisateur.getEmail(),
            utilisateur.getTelephone(),
            utilisateur.isNewsletter(),
            address,
            utilisateur.getCreeLe()
        );
    }

    public void bindAuthenticatedSession(
        Utilisateur utilisateur,
        HttpServletRequest request,
        HttpServletResponse response
    ) {
        request.getSession(true);
        request.changeSessionId();

        Authentication auth = UsernamePasswordAuthenticationToken.authenticated(
            utilisateur.getEmail(),
            null,
            List.of(new SimpleGrantedAuthority(utilisateur.getRole()))
        );
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);
    }

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 indisponible", ex);
        }
    }
}

