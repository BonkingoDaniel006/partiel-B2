document.addEventListener("DOMContentLoaded", () => {
    const api = window.VicetmelApi;
    api?.syncCartBadge();

    const toast = document.getElementById("toast");
    let toastTimer;

    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.hidden = true;
        }, 2800);
    }

    const greetingTitle = document.getElementById("greeting-title");
    const firstNameInput = document.getElementById("first-name");
    const lastNameInput = document.getElementById("last-name");
    const emailInput = document.getElementById("email");
    const phoneInput = document.getElementById("phone");
    const addressDisplay = document.getElementById("address-display");

    const addrStreetInput = document.getElementById("addr-street");
    const addrPostalInput = document.getElementById("addr-postal");
    const addrCityInput = document.getElementById("addr-city");
    const addrCountryInput = document.getElementById("addr-country");

    const latestOrderTitle = document.getElementById("latest-order-title");
    const latestOrderStatus = document.getElementById("latest-order-status");
    const latestOrderLines = document.getElementById("latest-order-lines");
    const ordersEmpty = document.getElementById("orders-empty");
    const latestOrderTotalRow = document.getElementById("latest-order-total-row");
    const latestOrderTotalLabel = document.getElementById("latest-order-total-label");
    const latestOrderTotal = document.getElementById("latest-order-total");
    const orderActions = document.getElementById("order-actions");
    const orderHistoryList = document.getElementById("order-history-list");

    let currentProfile = null;
    let currentOrders = [];

    function renderAddress(adresse) {
        if (!addressDisplay) return;
        addressDisplay.replaceChildren();
        if (!adresse || !adresse.rue) {
            addressDisplay.textContent = "Aucune adresse enregistrée.";
            return;
        }
        const lines = [
            currentProfile ? `${currentProfile.prenom} ${currentProfile.nom}` : "",
            adresse.rue,
            `${adresse.codePostal} ${adresse.ville}`,
            adresse.pays,
        ].filter(Boolean);

        lines.forEach((line, index) => {
            addressDisplay.append(document.createTextNode(line));
            if (index < lines.length - 1) {
                addressDisplay.append(document.createElement("br"));
            }
        });

        if (addrStreetInput) addrStreetInput.value = adresse.rue || "";
        if (addrPostalInput) addrPostalInput.value = adresse.codePostal || "";
        if (addrCityInput) addrCityInput.value = adresse.ville || "";
        if (addrCountryInput) addrCountryInput.value = adresse.pays || "France";
    }

    function applyProfile(profile) {
        currentProfile = profile;
        if (greetingTitle) greetingTitle.textContent = `Bonjour ${profile.prenom}`;
        if (firstNameInput) firstNameInput.value = profile.prenom || "";
        if (lastNameInput) lastNameInput.value = profile.nom || "";
        if (emailInput) emailInput.value = profile.email || "";
        if (phoneInput) phoneInput.value = profile.telephone || "";
        renderAddress(profile.adresse);
    }

    function formatOrderDate(iso) {
        if (!iso) return "";
        try {
            return new Intl.DateTimeFormat("fr-FR", {
                day: "numeric",
                month: "long",
                year: "numeric",
            }).format(new Date(iso));
        } catch {
            return "";
        }
    }

    function buildOrderLineElement(ligne) {
        const row = document.createElement("div");
        row.className = "order-line";

        const nameSpan = document.createElement("span");
        nameSpan.className = "order-line-name";
        const qtyStrong = document.createElement("strong");
        qtyStrong.textContent = `${ligne.quantite} ×`;
        nameSpan.append(qtyStrong, document.createTextNode(ligne.nom));

        const priceSpan = document.createElement("span");
        priceSpan.className = "order-line-price";
        priceSpan.textContent = api.formatEuroFromCents(ligne.totalLigneCentimes);

        row.append(nameSpan, priceSpan);
        return row;
    }

    function renderOrders(orders) {
        currentOrders = Array.isArray(orders) ? orders : [];
        if (latestOrderLines) latestOrderLines.replaceChildren();
        if (orderHistoryList) {
            orderHistoryList.replaceChildren();
            orderHistoryList.hidden = true;
        }

        if (currentOrders.length === 0) {
            if (latestOrderTitle) latestOrderTitle.textContent = "Aucune commande pour le moment";
            if (latestOrderStatus) latestOrderStatus.hidden = true;
            if (ordersEmpty) ordersEmpty.hidden = false;
            if (latestOrderTotalRow) latestOrderTotalRow.hidden = true;
            if (orderActions) orderActions.hidden = true;
            return;
        }

        const latest = currentOrders[0];
        if (ordersEmpty) ordersEmpty.hidden = true;
        if (latestOrderTitle) {
            latestOrderTitle.textContent = `N° ${latest.numero} · ${formatOrderDate(latest.creeLe)}`;
        }
        if (latestOrderStatus) {
            latestOrderStatus.textContent = latest.statut.replace(/_/g, " ");
            latestOrderStatus.hidden = false;
        }
        if (latestOrderLines) {
            latestOrderLines.replaceChildren(...latest.lignes.map(buildOrderLineElement));
        }
        if (latestOrderTotalLabel) {
            latestOrderTotalLabel.textContent = latest.modeReception === "pickup"
                ? "Total TTC · retrait gratuit à Lambersart"
                : "Total TTC · livraison à domicile";
        }
        if (latestOrderTotal) {
            latestOrderTotal.textContent = api.formatEuroFromCents(latest.totalCentimes);
        }
        if (latestOrderTotalRow) latestOrderTotalRow.hidden = false;
        if (orderActions) orderActions.hidden = false;
    }

    async function initializeAccount() {
        try {
            const profile = await api.apiFetch("/api/compte", { method: "GET" });
            applyProfile(profile);
            const orders = await api.apiFetch("/api/commandes", { method: "GET" });
            renderOrders(orders);
        } catch (error) {
            if (error.status === 401) {
                window.location.replace(api.resolvePageUrl("authentification.html?redirect=compte"));
                return;
            }
            showToast(error.message || "Impossible de charger votre compte.");
        }
    }

    initializeAccount();

    const navBtns = document.querySelectorAll(".account-nav-btn[data-target]");
    const sectionMap = {
        dashboard: document.querySelector(".account-content"),
        orders: document.getElementById("section-orders"),
        addresses: document.getElementById("section-addresses"),
        info: document.getElementById("section-info"),
    };

    navBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            navBtns.forEach((b) => b.classList.remove("is-active"));
            btn.classList.add("is-active");
            const targetEl = sectionMap[btn.dataset.target];
            if (targetEl && btn.dataset.target !== "dashboard") {
                targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        });
    });

    document.getElementById("logout-btn")?.addEventListener("click", async () => {
        try {
            await api.apiFetch("/api/auth/logout", { method: "POST" });
        } finally {
            window.location.assign(api.resolvePageUrl("authentification.html"));
        }
    });

    const infoForm = document.getElementById("info-form");
    const infoError = document.getElementById("info-error");

    infoForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (infoError) {
            infoError.hidden = true;
            infoError.textContent = "";
        }
        if (!infoForm.checkValidity()) {
            infoForm.reportValidity();
            return;
        }

        try {
            const updated = await api.apiFetch("/api/compte", {
                method: "PUT",
                body: JSON.stringify({
                    prenom: firstNameInput.value.trim(),
                    nom: lastNameInput.value.trim(),
                    email: emailInput.value.trim(),
                    telephone: phoneInput.value.trim(),
                }),
            });
            applyProfile(updated);
            showToast("Vos informations ont bien été enregistrées.");
        } catch (error) {
            if (infoError) {
                infoError.textContent = error.message || "Erreur lors de la mise à jour.";
                infoError.hidden = false;
            }
        }
    });

    const passwordForm = document.getElementById("password-form");
    const passwordError = document.getElementById("password-error");

    document.getElementById("change-password-btn")?.addEventListener("click", () => {
        if (!passwordForm) return;
        passwordForm.hidden = !passwordForm.hidden;
        if (!passwordForm.hidden) document.getElementById("current-password")?.focus();
    });

    document.getElementById("cancel-password-btn")?.addEventListener("click", () => {
        if (!passwordForm) return;
        passwordForm.reset();
        passwordForm.hidden = true;
        if (passwordError) passwordError.hidden = true;
    });

    passwordForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (passwordError) {
            passwordError.hidden = true;
            passwordError.textContent = "";
        }
        if (!passwordForm.checkValidity()) {
            passwordForm.reportValidity();
            return;
        }

        const motDePasseActuel = document.getElementById("current-password").value;
        const nouveauMotDePasse = document.getElementById("new-password").value;
        const confirmPassword = document.getElementById("confirm-password").value;

        if (nouveauMotDePasse !== confirmPassword) {
            if (passwordError) {
                passwordError.textContent = "Les deux nouveaux mots de passe ne correspondent pas.";
                passwordError.hidden = false;
            }
            return;
        }

        try {
            const response = await api.apiFetch("/api/auth/change-password", {
                method: "POST",
                body: JSON.stringify({ motDePasseActuel, nouveauMotDePasse }),
            });
            passwordForm.reset();
            passwordForm.hidden = true;
            showToast(response.message);
        } catch (error) {
            if (passwordError) {
                passwordError.textContent = error.message || "Impossible de modifier le mot de passe.";
                passwordError.hidden = false;
            }
        }
    });

    const addressForm = document.getElementById("address-form");
    const addressError = document.getElementById("address-error");

    document.getElementById("edit-address-btn")?.addEventListener("click", () => {
        if (!addressForm) return;
        addressForm.hidden = !addressForm.hidden;
        if (!addressForm.hidden) addrStreetInput?.focus();
    });

    document.getElementById("cancel-address-btn")?.addEventListener("click", () => {
        if (!addressForm) return;
        addressForm.hidden = true;
        if (addressError) addressError.hidden = true;
    });

    addressForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (addressError) {
            addressError.hidden = true;
            addressError.textContent = "";
        }
        if (!addressForm.checkValidity()) {
            addressForm.reportValidity();
            return;
        }

        try {
            const updatedAddress = await api.apiFetch("/api/compte/adresse", {
                method: "PUT",
                body: JSON.stringify({
                    rue: addrStreetInput.value.trim(),
                    codePostal: addrPostalInput.value.trim(),
                    ville: addrCityInput.value.trim(),
                    pays: addrCountryInput.value.trim(),
                }),
            });
            if (currentProfile) currentProfile.adresse = updatedAddress;
            renderAddress(updatedAddress);
            addressForm.hidden = true;
            showToast("Votre adresse de livraison a été enregistrée.");
        } catch (error) {
            if (addressError) {
                addressError.textContent = error.message || "Impossible d'enregistrer l'adresse.";
                addressError.hidden = false;
            }
        }
    });

    document.getElementById("view-order-btn")?.addEventListener("click", () => {
        if (currentOrders.length === 0) return;
        const latest = currentOrders[0];
        showToast(`Commande ${latest.numero} · ${latest.adresseLivraison}`);
    });

    document.getElementById("all-orders-btn")?.addEventListener("click", () => {
        if (!orderHistoryList || currentOrders.length === 0) return;
        if (!orderHistoryList.hidden) {
            orderHistoryList.hidden = true;
            return;
        }

        const nodes = currentOrders.map((order) => {
            const wrapper = document.createElement("div");
            wrapper.className = "order-history-item";

            const header = document.createElement("div");
            header.className = "card-header-row";
            const title = document.createElement("h3");
            title.className = "order-number";
            title.textContent = `N° ${order.numero} · ${formatOrderDate(order.creeLe)}`;
            const badge = document.createElement("span");
            badge.className = "status-badge";
            badge.textContent = order.statut.replace(/_/g, " ");
            header.append(title, badge);

            const lines = document.createElement("div");
            lines.className = "order-lines";
            lines.append(...order.lignes.map(buildOrderLineElement));

            const totalRow = document.createElement("div");
            totalRow.className = "order-total-row";
            const label = document.createElement("span");
            label.className = "label";
            label.textContent = order.adresseLivraison;
            const val = document.createElement("span");
            val.className = "value";
            val.textContent = api.formatEuroFromCents(order.totalCentimes);
            totalRow.append(label, val);

            wrapper.append(header, lines, totalRow);
            return wrapper;
        });

        orderHistoryList.replaceChildren(...nodes);
        orderHistoryList.hidden = false;
    });

    document.getElementById("download-data-btn")?.addEventListener("click", async () => {
        try {
            const payload = await api.apiFetch("/api/compte/export", { method: "GET" });
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "mes-donnees-vic-et-mel.json";
            a.click();
            URL.revokeObjectURL(url);
            showToast("Vos données personnelles ont été téléchargées.");
        } catch (error) {
            showToast(error.message || "Impossible de télécharger vos données.");
        }
    });

    const deleteForm = document.getElementById("delete-account-form");
    const deleteError = document.getElementById("delete-error");

    document.getElementById("delete-account-btn")?.addEventListener("click", () => {
        if (!deleteForm) return;
        deleteForm.hidden = !deleteForm.hidden;
        if (!deleteForm.hidden) document.getElementById("delete-password")?.focus();
    });

    document.getElementById("cancel-delete-btn")?.addEventListener("click", () => {
        if (!deleteForm) return;
        deleteForm.reset();
        deleteForm.hidden = true;
        if (deleteError) deleteError.hidden = true;
    });

    deleteForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (deleteError) {
            deleteError.hidden = true;
            deleteError.textContent = "";
        }
        if (!deleteForm.checkValidity()) {
            deleteForm.reportValidity();
            return;
        }

        const motDePasse = document.getElementById("delete-password").value;
        try {
            await api.apiFetch("/api/compte", {
                method: "DELETE",
                body: JSON.stringify({ motDePasse }),
            });
            showToast("Votre compte a bien été supprimé.");
            window.setTimeout(() => {
                window.location.assign(api.resolvePageUrl("index.html"));
            }, 500);
        } catch (error) {
            if (deleteError) {
                deleteError.textContent = error.message || "Impossible de supprimer le compte.";
                deleteError.hidden = false;
            }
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
});
