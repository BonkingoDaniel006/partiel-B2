package com.cwa.Vicetmel.dto;

import java.time.Instant;
import java.util.List;

public record OrderResponse(
    Long id,
    String numero,
    String statut,
    String modeReception,
    String codePromo,
    Integer sousTotalCentimes,
    Integer reductionCentimes,
    Integer fraisLivraisonCentimes,
    Integer totalCentimes,
    String adresseLivraison,
    Instant creeLe,
    List<OrderLineResponse> lignes
) {}

