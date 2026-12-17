package com.cwa.Vicetmel.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreatePaymentIntentRequest(
    @NotEmpty(message = "Le panier ne peut pas être vide.")
    @Size(max = 30, message = "Trop d'articles distincts dans la commande.")
    List<@Valid OrderItemRequest> items,

    @NotBlank(message = "Le mode de réception est obligatoire.")
    @Pattern(regexp = "^(pickup|delivery)$", message = "Mode de réception invalide.")
    String modeReception,

    @Size(max = 30)
    String codePromo
) {}

