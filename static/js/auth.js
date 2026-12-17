
        document.addEventListener("DOMContentLoaded", () => {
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

            // 1. Formulaire de connexion
            const loginForm = document.getElementById("login-form");
            const loginError = document.getElementById("login-error");

            loginForm?.addEventListener("submit", (e) => {
                e.preventDefault();
                if (loginError) loginError.hidden = true;

                if (!loginForm.checkValidity()) {
                    loginForm.reportValidity();
                    return;
                }

                const email = document.getElementById("login-email").value.trim();
                showToast(`Connexion réussie pour ${email}. Redirection vers votre compte...`);
            });

            document.getElementById("forgot-password-btn")?.addEventListener("click", () => {
                const email = document.getElementById("login-email").value.trim();
                if (email) {
                    showToast(`Un lien de réinitialisation a été envoyé à ${email}.`);
                } else {
                    showToast("Renseignez votre adresse e-mail puis cliquez sur « Mot de passe oublié ? ».");
                    document.getElementById("login-email")?.focus();
                }
            });

            // 2. Formulaire d'inscription (validation 12 caractères + 1 chiffre)
            const registerForm = document.getElementById("register-form");
            const registerError = document.getElementById("register-error");

            registerForm?.addEventListener("submit", (e) => {
                e.preventDefault();
                if (registerError) {
                    registerError.hidden = true;
                    registerError.textContent = "";
                }

                if (!registerForm.checkValidity()) {
                    registerForm.reportValidity();
                    return;
                }

                const firstName = document.getElementById("reg-firstname").value.trim();
                const password = document.getElementById("reg-password").value;

                if (password.length < 12 || !/\d/.test(password)) {
                    if (registerError) {
                        registerError.textContent = "Le mot de passe doit contenir au moins 12 caractères et au moins un chiffre.";
                        registerError.hidden = false;
                    }
                    document.getElementById("reg-password")?.focus();
                    return;
                }

                showToast(`Bienvenue ${firstName} ! Votre compte a bien été créé.`);
                registerForm.reset();
            });

            // 3. Menu mobile plein écran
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

            // 4. Barre de recherche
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

            // 5. Accordéons du footer sur mobile
            document.querySelectorAll(".footer-heading").forEach((heading) => {
                heading.addEventListener("click", () => {
                    if (window.innerWidth > 860) return;
                    const col = heading.closest(".footer-col");
                    const isOpen = col.classList.toggle("is-open");
                    heading.setAttribute("aria-expanded", String(isOpen));
                });
            });
        });
