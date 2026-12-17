document.addEventListener("DOMContentLoaded", () => {
    const api = window.VicetmelApi;
    const SHIPPING_FEE = 4.90;
    const PROMO_CODES = {
        VIC10: 0.10,
        ATELIER5: 5.00,
    };
    const PAYMENT_INTENT_PATTERN = /^pi_[A-Za-z0-9_]{8,100}$/;

    let appliedDiscount = { code: null, type: null, value: 0 };
    let stripeInstance = null;
    let stripeElements = null;
    let activePaymentIntent = null;

    const cartItemsContainer = document.getElementById("cart-items");
    const emptyCart = document.getElementById("empty-cart");
    const stripePanel = document.getElementById("stripe-payment-panel");
    const stripeOrderMeta = document.getElementById("stripe-order-meta");
    const stripeForm = document.getElementById("stripe-payment-form");
    const stripePaymentElementContainer = document.getElementById("stripe-payment-element");
    const stripePaymentError = document.getElementById("stripe-payment-error");
    const stripeSubmitBtn = document.getElementById("stripe-submit-btn");
    const stripeCancelBtn = document.getElementById("stripe-cancel-btn");
    const orderConfirmation = document.getElementById("order-confirmation");
    const orderConfirmTitle = document.getElementById("order-confirm-title");
    const orderConfirmDetails = document.getElementById("order-confirm-details");
    const cartHeading = document.getElementById("cart-heading");
    const headerCartBadge = document.getElementById("header-cart-badge");
    const subtotalEl = document.getElementById("subtotal-value");
    const shippingEl = document.getElementById("shipping-value");
    const discountRow = document.getElementById("discount-row");
    const discountValueEl = document.getElementById("discount-value");
    const totalEl = document.getElementById("total-value");
    const promoInput = document.getElementById("promo-input");
    const promoMsg = document.getElementById("promo-msg");
    const checkoutBtn = document.getElementById("checkout-btn");
    const checkoutAuthBox = document.getElementById("checkout-auth-box");
    const stepperMobileLabel = document.getElementById("stepper-mobile-label");
    const stepElements = document.querySelectorAll("#checkout-stepper .step");
    const toast = document.getElementById("toast");
    let toastTimer;

    function formatEuro(amount) {
        return amount.toFixed(2).replace(".", ",") + " €";
    }

    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.hidden = true;
        }, 3200);
    }

    function setActiveStep(stepNumber) {
        const labels = {
            1: "ÉTAPE 1 SUR 4 · PANIER",
            2: "ÉTAPE 2 SUR 4 · LIVRAISON",
            3: "ÉTAPE 3 SUR 4 · PAIEMENT",
            4: "ÉTAPE 4 SUR 4 · CONFIRMATION",
        };
        stepElements.forEach((stepEl) => {
            const num = Number(stepEl.dataset.step);
            stepEl.classList.toggle("is-active", num === stepNumber);
            stepEl.classList.toggle("is-done", num < stepNumber);
            if (num === stepNumber) {
                stepEl.setAttribute("aria-current", "step");
            } else {
                stepEl.removeAttribute("aria-current");
            }
        });
        if (stepperMobileLabel && labels[stepNumber]) {
            stepperMobileLabel.textContent = labels[stepNumber];
        }
    }

    function getSelectedShipping() {
        const checked = document.querySelector('input[name="shipping"]:checked');
        return checked ? checked.value : "pickup";
    }

    function setSummaryLocked(locked) {
        document.querySelectorAll('input[name="shipping"]').forEach((radio) => {
            radio.disabled = locked;
        });
        if (promoInput) promoInput.disabled = locked;
    }

    function showStripeError(message) {
        if (!stripePaymentError) return;
        stripePaymentError.textContent = message;
        stripePaymentError.hidden = false;
    }

    function hideStripeError() {
        if (!stripePaymentError) return;
        stripePaymentError.textContent = "";
        stripePaymentError.hidden = true;
    }

    function resetStripePanel() {
        activePaymentIntent = null;
        stripeElements = null;
        if (stripePaymentElementContainer) {
            stripePaymentElementContainer.replaceChildren();
        }
        if (stripePanel) stripePanel.hidden = true;
        if (cartItemsContainer) cartItemsContainer.hidden = false;
        hideStripeError();
        setSummaryLocked(false);
        setActiveStep(1);
        updateTotals();
    }

    function buildCartItemElement(item) {
        const article = document.createElement("article");
        article.className = "cart-item";
        article.dataset.id = String(item.id);
        article.dataset.unitPrice = String(item.prix);

        const imgWrap = document.createElement("div");
        imgWrap.className = "cart-item-img";
        const img = document.createElement("img");
        img.src = api.resolveSafeImage(item.image);
        img.alt = item.nom;
        imgWrap.append(img);

        const info = document.createElement("div");
        info.className = "cart-item-info";
        const meta = document.createElement("div");
        meta.className = "cart-item-meta";
        const nameEl = document.createElement("h2");
        nameEl.className = "cart-item-name";
        nameEl.textContent = item.nom;
        const descEl = document.createElement("p");
        descEl.className = "cart-item-desc";
        descEl.textContent = item.description || "Création artisanale Vic & Mel";
        meta.append(nameEl, descEl);

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "remove-btn";
        removeBtn.setAttribute("aria-label", `Retirer ${item.nom}`);
        removeBtn.textContent = "Retirer";
        info.append(meta, removeBtn);

        const qtyControl = document.createElement("div");
        qtyControl.className = "qty-control";
        qtyControl.setAttribute("aria-label", `Quantité pour ${item.nom}`);

        const minusBtn = document.createElement("button");
        minusBtn.type = "button";
        minusBtn.className = "qty-btn qty-minus";
        minusBtn.setAttribute("aria-label", "Diminuer la quantité");
        minusBtn.textContent = "−";

        const qtyValue = document.createElement("span");
        qtyValue.className = "qty-value";
        qtyValue.textContent = String(item.quantite);

        const plusBtn = document.createElement("button");
        plusBtn.type = "button";
        plusBtn.className = "qty-btn qty-plus";
        plusBtn.setAttribute("aria-label", "Augmenter la quantité");
        plusBtn.textContent = "+";

        qtyControl.append(minusBtn, qtyValue, plusBtn);

        const priceEl = document.createElement("div");
        priceEl.className = "cart-item-price";
        priceEl.textContent = formatEuro(item.prix * item.quantite);

        article.append(imgWrap, info, qtyControl, priceEl);
        return article;
    }

    function renderCart() {
        const items = api.getCart();
        if (cartItemsContainer) {
            cartItemsContainer.replaceChildren(...items.map(buildCartItemElement));
        }
        updateTotals();
    }

    function updateTotals() {
        const items = Array.from(document.querySelectorAll(".cart-item"));
        let totalQty = 0;
        let subtotal = 0;

        items.forEach((item) => {
            const unitPrice = parseFloat(item.dataset.unitPrice) || 0;
            const qty = parseInt(item.querySelector(".qty-value").textContent, 10) || 1;
            const lineTotal = unitPrice * qty;

            item.querySelector(".cart-item-price").textContent = formatEuro(lineTotal);
            totalQty += qty;
            subtotal += lineTotal;
        });

        if (cartHeading) {
            cartHeading.textContent = `Votre panier (${totalQty} article${totalQty > 1 ? "s" : ""})`;
        }
        if (headerCartBadge) {
            headerCartBadge.textContent = String(totalQty);
            headerCartBadge.hidden = totalQty === 0;
        }

        const isEmpty = items.length === 0;
        const orderConfirmed = orderConfirmation && !orderConfirmation.hidden;
        const isPaying = stripePanel && !stripePanel.hidden;
        if (emptyCart) emptyCart.hidden = !isEmpty || orderConfirmed || isPaying;
        if (checkoutBtn) checkoutBtn.disabled = isEmpty || isPaying;

        let discountAmount = 0;
        if (appliedDiscount.code && subtotal > 0) {
            if (appliedDiscount.type === "percent") {
                discountAmount = subtotal * appliedDiscount.value;
            } else {
                discountAmount = Math.min(subtotal, appliedDiscount.value);
            }
            discountRow.hidden = false;
            discountValueEl.textContent = `− ${formatEuro(discountAmount)}`;
        } else {
            discountRow.hidden = true;
        }

        const shippingMode = getSelectedShipping();
        const shippingCost = !isEmpty && shippingMode === "delivery" ? SHIPPING_FEE : 0;

        if (shippingEl) {
            if (shippingMode === "pickup") {
                shippingEl.textContent = "Gratuit (atelier Lambersart)";
            } else {
                shippingEl.textContent = isEmpty ? "0,00 €" : formatEuro(shippingCost);
            }
        }

        const finalTotal = Math.max(0, subtotal - discountAmount + shippingCost);
        if (subtotalEl) subtotalEl.textContent = formatEuro(subtotal);
        if (totalEl) totalEl.textContent = formatEuro(finalTotal);
    }

    function displayOrderConfirmation(order) {
        api.clearCart();
        appliedDiscount = { code: null, type: null, value: 0 };
        if (promoInput) promoInput.value = "";
        if (promoMsg) promoMsg.hidden = true;

        if (stripePanel) stripePanel.hidden = true;
        if (cartItemsContainer) cartItemsContainer.hidden = false;
        if (stripePaymentElementContainer) stripePaymentElementContainer.replaceChildren();
        setSummaryLocked(false);

        if (orderConfirmation && orderConfirmTitle && orderConfirmDetails) {
            orderConfirmTitle.textContent = `Merci ! Commande ${order.numero} payée`;
            orderConfirmDetails.textContent =
                `Total réglé : ${api.formatEuroFromCents(order.totalCentimes)} · ${order.adresseLivraison}.`;
            orderConfirmation.hidden = false;
        }

        setActiveStep(4);
        renderCart();
        showToast(`Paiement validé ! Commande ${order.numero} confirmée.`);
    }

    async function confirmPaymentWithBackend(paymentIntentId) {
        const order = await api.apiFetch("/api/paiement/confirmer", {
            method: "POST",
            body: JSON.stringify({ paymentIntentId }),
        });
        displayOrderConfirmation(order);
        return order;
    }

    cartItemsContainer?.addEventListener("click", (e) => {
        if (!(e.target instanceof Element)) return;
        const item = e.target.closest(".cart-item");
        if (!item) return;

        const id = Number(item.dataset.id);
        const qtyEl = item.querySelector(".qty-value");
        let qty = parseInt(qtyEl.textContent, 10) || 1;

        if (e.target.closest(".qty-plus")) {
            qty = Math.min(50, qty + 1);
            qtyEl.textContent = String(qty);
            api.updateCartItem(id, qty);
            updateTotals();
        } else if (e.target.closest(".qty-minus")) {
            if (qty > 1) {
                qty -= 1;
                qtyEl.textContent = String(qty);
                api.updateCartItem(id, qty);
                updateTotals();
            }
        } else if (e.target.closest(".remove-btn")) {
            const name = item.querySelector(".cart-item-name")?.textContent || "Article";
            api.removeCartItem(id);
            item.remove();
            updateTotals();
            showToast(`« ${name} » a été retiré du panier.`);
        }
    });

    document.querySelectorAll('input[name="shipping"]').forEach((radio) => {
        radio.addEventListener("change", updateTotals);
    });

    promoInput?.addEventListener("change", () => {
        const code = promoInput.value.trim().toUpperCase();
        if (!code) {
            appliedDiscount = { code: null, type: null, value: 0 };
            if (promoMsg) {
                promoMsg.hidden = true;
                promoMsg.classList.remove("is-valid", "is-error");
            }
            updateTotals();
            return;
        }

        if (Object.prototype.hasOwnProperty.call(PROMO_CODES, code)) {
            const val = PROMO_CODES[code];
            appliedDiscount = {
                code,
                type: val < 1 ? "percent" : "fixed",
                value: val,
            };
            if (promoMsg) {
                promoMsg.textContent = `Code ${code} appliqué.`;
                promoMsg.classList.remove("is-error");
                promoMsg.classList.add("is-valid");
                promoMsg.hidden = false;
            }
        } else {
            appliedDiscount = { code: null, type: null, value: 0 };
            if (promoMsg) {
                promoMsg.textContent = "Code promo invalide.";
                promoMsg.classList.remove("is-valid");
                promoMsg.classList.add("is-error");
                promoMsg.hidden = false;
            }
        }
        updateTotals();
    });

    checkoutBtn?.addEventListener("click", async () => {
        const cartItems = api.getCart();
        if (cartItems.length === 0) return;

        if (checkoutAuthBox) checkoutAuthBox.hidden = true;
        if (orderConfirmation) orderConfirmation.hidden = true;
        checkoutBtn.disabled = true;

        try {
            const user = await api.getCurrentUser();
            if (!user) {
                if (checkoutAuthBox) checkoutAuthBox.hidden = false;
                showToast("Connectez-vous pour valider votre commande.");
                return;
            }

            if (typeof window.Stripe !== "function") {
                throw new Error("Le module de paiement Stripe n'est pas disponible.");
            }

            const config = await api.apiFetch("/api/paiement/config", { method: "GET" });
            if (!config?.publishableKey) {
                throw new Error("Clé publique Stripe manquante.");
            }

            const intent = await api.apiFetch("/api/paiement/intent", {
                method: "POST",
                body: JSON.stringify({
                    items: cartItems.map((item) => ({
                        produitId: item.id,
                        quantite: item.quantite,
                    })),
                    modeReception: getSelectedShipping(),
                    codePromo: appliedDiscount.code || "",
                }),
            });

            activePaymentIntent = intent;
            stripeInstance = window.Stripe(config.publishableKey);
            stripeElements = stripeInstance.elements({
                clientSecret: intent.clientSecret,
                locale: "fr",
                appearance: {
                    theme: "stripe",
                    variables: {
                        colorPrimary: "#543D28",
                        colorText: "#2E261E",
                        fontFamily: "Plus Jakarta Sans, sans-serif",
                        borderRadius: "4px",
                    },
                },
            });

            if (stripePaymentElementContainer) {
                stripePaymentElementContainer.replaceChildren();
                const paymentElement = stripeElements.create("payment");
                paymentElement.mount(stripePaymentElementContainer);
            }

            const formattedTotal = api.formatEuroFromCents(intent.totalCentimes);
            if (stripeOrderMeta) {
                stripeOrderMeta.textContent = `Commande ${intent.numero} · ${formattedTotal}`;
            }
            if (stripeSubmitBtn) {
                stripeSubmitBtn.textContent = `Payer ${formattedTotal}`;
                stripeSubmitBtn.disabled = false;
            }

            hideStripeError();
            if (cartItemsContainer) cartItemsContainer.hidden = true;
            if (stripePanel) stripePanel.hidden = false;
            setSummaryLocked(true);
            setActiveStep(3);
            updateTotals();
            stripePanel?.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (error) {
            showToast(error.message || "Impossible d'initialiser le paiement.");
        } finally {
            updateTotals();
        }
    });

    stripeForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!stripeInstance || !stripeElements || !activePaymentIntent) return;

        hideStripeError();
        if (stripeSubmitBtn) {
            stripeSubmitBtn.disabled = true;
            stripeSubmitBtn.textContent = "Traitement en cours…";
        }

        try {
            const returnUrl = `${window.location.origin}${window.location.pathname}`;
            const { error, paymentIntent } = await stripeInstance.confirmPayment({
                elements: stripeElements,
                confirmParams: { return_url: returnUrl },
                redirect: "if_required",
            });

            if (error) {
                showStripeError(error.message || "Le paiement a été refusé.");
                return;
            }

            const intentId = paymentIntent?.id || activePaymentIntent.paymentIntentId;
            await confirmPaymentWithBackend(intentId);
        } catch (error) {
            showStripeError(error.message || "Erreur lors de la confirmation du paiement.");
        } finally {
            if (stripeSubmitBtn && activePaymentIntent) {
                stripeSubmitBtn.disabled = false;
                stripeSubmitBtn.textContent =
                    `Payer ${api.formatEuroFromCents(activePaymentIntent.totalCentimes)}`;
            }
        }
    });

    stripeCancelBtn?.addEventListener("click", () => {
        resetStripePanel();
    });

    async function handleReturnFromRedirect() {
        const params = new URLSearchParams(window.location.search);
        const paymentIntentId = params.get("payment_intent");
        if (!paymentIntentId) return;

        window.history.replaceState({}, "", window.location.pathname);

        if (!PAYMENT_INTENT_PATTERN.test(paymentIntentId)) {
            showToast("Référence de paiement invalide.");
            return;
        }

        const redirectStatus = params.get("redirect_status");
        if (redirectStatus === "failed") {
            showToast("Le paiement n'a pas abouti. Vous pouvez réessayer.");
            return;
        }

        try {
            await confirmPaymentWithBackend(paymentIntentId);
        } catch (error) {
            showToast(error.message || "Impossible de vérifier le paiement auprès de Stripe.");
        }
    }

    const menuToggle = document.getElementById("menu-toggle");
    const mobileDrawer = document.getElementById("mobile-drawer");
    const iconBurger = menuToggle?.querySelector(".icon-burger");
    const iconClose = menuToggle?.querySelector(".icon-close");

    function setDrawerState(open) {
        if (!menuToggle || !mobileDrawer) return;
        menuToggle.setAttribute("aria-expanded", String(open));
        menuToggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
        mobileDrawer.hidden = !open;
        if (iconBurger && iconClose) {
            iconBurger.hidden = open;
            iconClose.hidden = !open;
        }
        document.body.style.overflow = open ? "hidden" : "";
    }

    menuToggle?.addEventListener("click", () => {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
        setDrawerState(!isOpen);
    });

    const searchToggle = document.getElementById("search-toggle");
    const mobileSearchTrigger = document.getElementById("mobile-search-trigger");
    const searchBar = document.getElementById("search-bar");
    const searchInput = document.getElementById("search-input");

    searchToggle?.addEventListener("click", () => {
        if (!searchBar) return;
        searchBar.hidden = !searchBar.hidden;
        if (!searchBar.hidden) searchInput?.focus();
    });

    mobileSearchTrigger?.addEventListener("click", () => {
        setDrawerState(false);
        if (!searchBar) return;
        searchBar.hidden = false;
        searchInput?.focus();
    });

    document.querySelectorAll(".footer-heading").forEach((heading) => {
        heading.addEventListener("click", () => {
            if (window.innerWidth > 860) return;
            const col = heading.closest(".footer-col");
            const isOpen = col.classList.toggle("is-open");
            heading.setAttribute("aria-expanded", String(isOpen));
        });
    });

    renderCart();
    handleReturnFromRedirect();
});
