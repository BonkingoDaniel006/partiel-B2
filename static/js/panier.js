document.addEventListener("DOMContentLoaded", () => {
    const api = window.VicetmelApi;
    const SHIPPING_FEE = 4.90;
    const PROMO_CODES = {
        VIC10: 0.10,
        ATELIER5: 5.00,
    };

    let appliedDiscount = { code: null, type: null, value: 0 };

    const cartItemsContainer = document.getElementById("cart-items");
    const emptyCart = document.getElementById("empty-cart");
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
        }, 2800);
    }

    function getSelectedShipping() {
        const checked = document.querySelector('input[name="shipping"]:checked');
        return checked ? checked.value : "pickup";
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
        if (emptyCart) emptyCart.hidden = !isEmpty || orderConfirmed;
        if (checkoutBtn) checkoutBtn.disabled = isEmpty;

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
        checkoutBtn.disabled = true;

        try {
            const user = await api.getCurrentUser();
            if (!user) {
                if (checkoutAuthBox) checkoutAuthBox.hidden = false;
                showToast("Connectez-vous pour valider votre commande.");
                return;
            }

            const order = await api.apiFetch("/api/commandes", {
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

            api.clearCart();
            appliedDiscount = { code: null, type: null, value: 0 };
            if (promoInput) promoInput.value = "";
            if (promoMsg) promoMsg.hidden = true;

            if (orderConfirmation && orderConfirmTitle && orderConfirmDetails) {
                orderConfirmTitle.textContent = `Merci ! Commande ${order.numero} enregistrée`;
                orderConfirmDetails.textContent =
                    `Total réglé : ${api.formatEuroFromCents(order.totalCentimes)} · ${order.adresseLivraison}.`;
                orderConfirmation.hidden = false;
            }

            renderCart();
            showToast(`Commande ${order.numero} confirmée !`);
        } catch (error) {
            showToast(error.message || "Impossible de valider la commande.");
        } finally {
            checkoutBtn.disabled = api.getCart().length === 0;
        }
    });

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
});
