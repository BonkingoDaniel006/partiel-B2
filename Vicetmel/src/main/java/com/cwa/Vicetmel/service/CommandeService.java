package com.cwa.Vicetmel.service;

import com.cwa.Vicetmel.dto.CreateOrderRequest;
import com.cwa.Vicetmel.dto.OrderItemRequest;
import com.cwa.Vicetmel.dto.OrderLineResponse;
import com.cwa.Vicetmel.dto.OrderResponse;
import com.cwa.Vicetmel.entity.Commande;
import com.cwa.Vicetmel.entity.LigneCommande;
import com.cwa.Vicetmel.entity.Produit;
import com.cwa.Vicetmel.entity.Utilisateur;
import com.cwa.Vicetmel.repository.CommandeRepository;
import com.cwa.Vicetmel.repository.ProduitRepository;
import com.cwa.Vicetmel.repository.UtilisateurRepository;
import java.security.SecureRandom;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CommandeService {

    private static final int DELIVERY_FEE_CENTIMES = 490;
    private static final int MAX_QTY_PER_ITEM = 50;

    private final CommandeRepository commandeRepository;
    private final ProduitRepository produitRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final SecureRandom secureRandom = new SecureRandom();

    public CommandeService(
        CommandeRepository commandeRepository,
        ProduitRepository produitRepository,
        UtilisateurRepository utilisateurRepository
    ) {
        this.commandeRepository = commandeRepository;
        this.produitRepository = produitRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listForUser(String email) {
        Utilisateur utilisateur = findUser(email);
        return commandeRepository.findByUtilisateurIdOrderByCreeLeDesc(utilisateur.getId())
            .stream()
            .map(CommandeService::toOrderResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getForUser(String email, Long commandeId) {
        Utilisateur utilisateur = findUser(email);
        Commande commande = commandeRepository.findByIdAndUtilisateurId(commandeId, utilisateur.getId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Commande introuvable."));
        return toOrderResponse(commande);
    }

    @Transactional
    public OrderResponse createOrder(String email, CreateOrderRequest request) {
        return toOrderResponse(createPendingOrder(email, request));
    }

    @Transactional
    public Commande createPendingOrder(String email, CreateOrderRequest request) {
        Utilisateur utilisateur = findUser(email);

        Map<Long, Integer> aggregatedQuantities = new LinkedHashMap<>();
        for (OrderItemRequest item : request.items()) {
            int nextQty = aggregatedQuantities.getOrDefault(item.produitId(), 0) + item.quantite();
            if (nextQty > MAX_QTY_PER_ITEM) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La quantité maximale par article est de 50."
                );
            }
            aggregatedQuantities.put(item.produitId(), nextQty);
        }

        int sousTotalCentimes = 0;
        List<LigneCommande> lignes = new java.util.ArrayList<>();

        for (Map.Entry<Long, Integer> entry : aggregatedQuantities.entrySet()) {
            Produit produit = produitRepository.findById(entry.getKey())
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Un produit du panier n'existe plus."
                ));

            int unitPriceCentimes = Math.multiplyExact(produit.getPrix(), 100);
            sousTotalCentimes = Math.addExact(sousTotalCentimes, Math.multiplyExact(unitPriceCentimes, entry.getValue()));

            lignes.add(new LigneCommande(
                produit.getId(),
                produit.getNom(),
                produit.getDescription(),
                unitPriceCentimes,
                entry.getValue()
            ));
        }

        String promoCode = request.codePromo() == null ? "" : request.codePromo().trim().toUpperCase(Locale.ROOT);
        int reductionCentimes = 0;
        String appliedPromo = null;

        if (!promoCode.isEmpty()) {
            if ("VIC10".equals(promoCode)) {
                reductionCentimes = Math.round(sousTotalCentimes * 0.10f);
                appliedPromo = "VIC10";
            } else if ("ATELIER5".equals(promoCode)) {
                reductionCentimes = Math.min(sousTotalCentimes, 500);
                appliedPromo = "ATELIER5";
            } else {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Code promo invalide.");
            }
        }

        String modeReception = request.modeReception();
        int fraisLivraisonCentimes = "delivery".equals(modeReception) ? DELIVERY_FEE_CENTIMES : 0;
        String adresseSnapshot = buildAddressSnapshot(utilisateur, modeReception);

        int totalCentimes = Math.max(0, sousTotalCentimes - reductionCentimes + fraisLivraisonCentimes);
        String numero = generateOrderNumber();

        Commande commande = new Commande(
            numero,
            utilisateur,
            "EN_ATTENTE_PAIEMENT",
            modeReception,
            appliedPromo,
            sousTotalCentimes,
            reductionCentimes,
            fraisLivraisonCentimes,
            totalCentimes,
            adresseSnapshot
        );
        lignes.forEach(commande::ajouterLigne);

        return commandeRepository.save(commande);
    }

    private String buildAddressSnapshot(Utilisateur utilisateur, String modeReception) {
        if ("pickup".equals(modeReception)) {
            return "Retrait à l'atelier-boutique · Lambersart (59130)";
        }
        if (utilisateur.getAdresseRue() == null || utilisateur.getAdresseRue().isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Veuillez renseigner votre adresse de livraison dans Mon compte avant de choisir la livraison à domicile."
            );
        }
        return utilisateur.getPrenom() + " " + utilisateur.getNom()
            + ", " + utilisateur.getAdresseRue()
            + ", " + utilisateur.getAdresseCodePostal() + " " + utilisateur.getAdresseVille()
            + ", " + utilisateur.getAdressePays();
    }

    private String generateOrderNumber() {
        int randomSuffix = 100000 + secureRandom.nextInt(900000);
        return "VM-" + Year.now().getValue() + "-" + randomSuffix;
    }

    private Utilisateur findUser(String email) {
        return utilisateurRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentification requise."));
    }

    public static OrderResponse toOrderResponse(Commande commande) {
        List<OrderLineResponse> lignes = commande.getLignes().stream()
            .map(ligne -> new OrderLineResponse(
                ligne.getProduitId(),
                ligne.getProduitNom(),
                ligne.getProduitDescription(),
                ligne.getPrixUnitaireCentimes(),
                ligne.getQuantite(),
                ligne.getPrixUnitaireCentimes() * ligne.getQuantite()
            ))
            .toList();

        return new OrderResponse(
            commande.getId(),
            commande.getNumero(),
            commande.getStatut(),
            commande.getModeReception(),
            commande.getCodePromo(),
            commande.getSousTotalCentimes(),
            commande.getReductionCentimes(),
            commande.getFraisLivraisonCentimes(),
            commande.getTotalCentimes(),
            commande.getAdresseLivraisonSnapshot(),
            commande.getCreeLe(),
            lignes
        );
    }
}

