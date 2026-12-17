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

    const redirectParam = new URLSearchParams(window.location.search).get("redirect");
    const redirectTarget = api.sanitizeRedirect(redirectParam, "/templates/compte.html");

    api.getCurrentUser().then((user) => {
        if (user) {
            window.location.replace(redirectTarget);
        }
    }).catch(() => {
        // API inaccessible ou utilisateur non connecté : rester sur la page
    });

    const loginForm = document.getElementById("login-form");
    const loginError = document.getElementById("login-error");

    loginForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (loginError) {
            loginError.hidden = true;
            loginError.textContent = "";
        }

        if (!loginForm.checkValidity()) {
            loginForm.reportValidity();
            return;
        }

        const email = document.getElementById("login-email").value.trim();
        const motDePasse = document.getElementById("login-password").value;
        const submitBtn = loginForm.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;

        try {
            const profile = await api.apiFetch("/api/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, motDePasse }),
            });
            showToast(`Connexion réussie pour ${profile.prenom}. Redirection...`);
            window.setTimeout(() => {
                window.location.assign(redirectTarget);
            }, 400);
        } catch (error) {
            if (loginError) {
                loginError.textContent = error.message || "Impossible de se connecter.";
                loginError.hidden = false;
            }
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    });

    document.getElementById("forgot-password-btn")?.addEventListener("click", async () => {
        const emailInput = document.getElementById("login-email");
        const email = emailInput?.value.trim() || "";
        if (!email) {
            showToast("Renseignez votre adresse e-mail puis cliquez sur « Mot de passe oublié ? ».");
            emailInput?.focus();
            return;
        }

        try {
            const response = await api.apiFetch("/api/auth/forgot-password", {
                method: "POST",
                body: JSON.stringify({ email }),
            });
            showToast(response.message);
        } catch (error) {
            showToast(error.message || "Impossible d'envoyer la demande.");
        }
    });

    const registerForm = document.getElementById("register-form");
    const registerError = document.getElementById("register-error");

    registerForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (registerError) {
            registerError.hidden = true;
            registerError.textContent = "";
        }

        if (!registerForm.checkValidity()) {
            registerForm.reportValidity();
            return;
        }

        const prenom = document.getElementById("reg-firstname").value.trim();
        const nom = document.getElementById("reg-lastname").value.trim();
        const email = document.getElementById("reg-email").value.trim();
        const motDePasse = document.getElementById("reg-password").value;
        const conditionsAcceptees = Boolean(document.getElementById("reg-terms")?.checked);
        const newsletter = Boolean(document.getElementById("reg-newsletter")?.checked);

        if (motDePasse.length < 12 || motDePasse.length > 72 || !/\d/.test(motDePasse)) {
            if (registerError) {
                registerError.textContent = "Le mot de passe doit contenir entre 12 et 72 caractères et au moins un chiffre.";
                registerError.hidden = false;
            }
            document.getElementById("reg-password")?.focus();
            return;
        }

        const submitBtn = registerForm.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;

        try {
            const profile = await api.apiFetch("/api/auth/register", {
                method: "POST",
                body: JSON.stringify({
                    prenom,
                    nom,
                    email,
                    motDePasse,
                    conditionsAcceptees,
                    newsletter,
                }),
            });
            showToast(`Bienvenue ${profile.prenom} ! Votre compte a bien été créé.`);
            registerForm.reset();
            window.setTimeout(() => {
                window.location.assign(redirectTarget);
            }, 400);
        } catch (error) {
            if (registerError) {
                registerError.textContent = error.message || "Impossible de créer le compte.";
                registerError.hidden = false;
            }
        } finally {
            if (submitBtn) submitBtn.disabled = false;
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
