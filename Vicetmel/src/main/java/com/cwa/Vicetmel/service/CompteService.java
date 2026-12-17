package com.cwa.Vicetmel.service;

import com.cwa.Vicetmel.dto.AddressResponse;
import com.cwa.Vicetmel.dto.DeleteAccountRequest;
import com.cwa.Vicetmel.dto.OrderResponse;
import com.cwa.Vicetmel.dto.UpdateAddressRequest;
import com.cwa.Vicetmel.dto.UpdateProfileRequest;
import com.cwa.Vicetmel.dto.UserProfileResponse;
import com.cwa.Vicetmel.entity.Utilisateur;
import com.cwa.Vicetmel.repository.CommandeRepository;
import com.cwa.Vicetmel.repository.UtilisateurRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CompteService {

    private final UtilisateurRepository utilisateurRepository;
    private final CommandeRepository commandeRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;

    public CompteService(
        UtilisateurRepository utilisateurRepository,
        CommandeRepository commandeRepository,
        PasswordEncoder passwordEncoder,
        AuthService authService
    ) {
        this.utilisateurRepository = utilisateurRepository;
        this.commandeRepository = commandeRepository;
        this.passwordEncoder = passwordEncoder;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String email) {
        return AuthService.toProfileResponse(findUser(email));
    }

    @Transactional
    public UserProfileResponse updateProfile(
        String currentEmail,
        UpdateProfileRequest request,
        HttpServletRequest httpRequest,
        HttpServletResponse httpResponse
    ) {
        Utilisateur utilisateur = findUser(currentEmail);
        String nextEmail = AuthService.normalizeEmail(request.email());

        if (!nextEmail.equalsIgnoreCase(utilisateur.getEmail())
            && utilisateurRepository.existsByEmailIgnoreCase(nextEmail)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Cette adresse e-mail ne peut pas être utilisée."
            );
        }

        utilisateur.setPrenom(request.prenom().trim());
        utilisateur.setNom(request.nom().trim());
        utilisateur.setEmail(nextEmail);
        utilisateur.setTelephone(request.telephone() == null ? null : request.telephone().trim());
        utilisateur = utilisateurRepository.save(utilisateur);

        if (!nextEmail.equalsIgnoreCase(currentEmail)) {
            authService.bindAuthenticatedSession(utilisateur, httpRequest, httpResponse);
        }

        return AuthService.toProfileResponse(utilisateur);
    }

    @Transactional
    public AddressResponse updateAddress(String email, UpdateAddressRequest request) {
        Utilisateur utilisateur = findUser(email);
        utilisateur.setAdresseRue(request.rue().trim());
        utilisateur.setAdresseCodePostal(request.codePostal().trim());
        utilisateur.setAdresseVille(request.ville().trim());
        utilisateur.setAdressePays(request.pays().trim());
        utilisateurRepository.save(utilisateur);

        return new AddressResponse(
            utilisateur.getAdresseRue(),
            utilisateur.getAdresseCodePostal(),
            utilisateur.getAdresseVille(),
            utilisateur.getAdressePays()
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportPersonalData(String email) {
        Utilisateur utilisateur = findUser(email);
        List<OrderResponse> commandes = commandeRepository.findByUtilisateurIdOrderByCreeLeDesc(utilisateur.getId())
            .stream()
            .map(CommandeService::toOrderResponse)
            .toList();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("profil", AuthService.toProfileResponse(utilisateur));
        payload.put("commandes", commandes);
        return payload;
    }

    @Transactional
    public void deleteAccount(
        String email,
        DeleteAccountRequest request,
        HttpServletRequest httpRequest,
        HttpServletResponse httpResponse,
        Authentication authentication
    ) {
        Utilisateur utilisateur = findUser(email);
        if (!passwordEncoder.matches(request.motDePasse(), utilisateur.getMotDePasseHash())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Mot de passe incorrect."
            );
        }

        commandeRepository.deleteByUtilisateurId(utilisateur.getId());
        utilisateurRepository.delete(utilisateur);
        new SecurityContextLogoutHandler().logout(httpRequest, httpResponse, authentication);
    }

    private Utilisateur findUser(String email) {
        return utilisateurRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentification requise."));
    }
}

