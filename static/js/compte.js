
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

            // 1. Navigation latérale du compte
            const navBtns = document.querySelectorAll(".account-nav-btn[data-target]");
            const sectionMap = {
                dashboard: document.querySelector(".account-content"),
                orders: document.getElementById("section-orders"),
                addresses: document.getElementById("section-addresses"),
                info: document.getElementById("section-info")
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

            document.getElementById("logout-btn")?.addEventListener("click", () => {
                showToast("Vous avez été déconnecté(e) de votre compte.");
            });

            // 2. Sauvegarde des informations personnelles
            const infoForm = document.getElementById("info-form");
            const greetingTitle = document.getElementById("greeting-title");
            const firstNameInput = document.getElementById("first-name");

            infoForm?.addEventListener("submit", (e) => {
                e.preventDefault();
                if (!infoForm.checkValidity()) {
                    infoForm.reportValidity();
                    return;
                }
                const firstName = firstNameInput.value.trim();
                if (greetingTitle && firstName) {
                    greetingTitle.textContent = `Bonjour ${firstName}`;
                }
                showToast("Vos informations ont bien été enregistrées.");
            });

            // 3. Actions secondaires (commande, mot de passe, adresse, RGPD)
            document.getElementById("view-order-btn")?.addEventListener("click", () => {
                showToast("Ouverture du détail de la commande VM-2026-0142.");
            });

            document.getElementById("all-orders-btn")?.addEventListener("click", () => {
                showToast("Affichage de l'historique complet de vos commandes.");
            });

            document.getElementById("change-password-btn")?.addEventListener("click", () => {
                showToast("Un lien de réinitialisation a été envoyé à votre adresse e-mail.");
            });

            document.getElementById("edit-address-btn")?.addEventListener("click", () => {
                showToast("Ouverture du formulaire de modification d'adresse.");
            });

            // Export RGPD en JSON
            document.getElementById("download-data-btn")?.addEventListener("click", () => {
                const payload = {
                    prenom: document.getElementById("first-name").value,
                    nom: document.getElementById("last-name").value,
                    email: document.getElementById("email").value,
                    telephone: document.getElementById("phone").value,
                    adresse: "12 rue des Exemples, 59000 Lille, France",
                    derniereCommande: "VM-2026-0142"
                };
                const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "mes-donnees-vic-et-mel.json";
                a.click();
                URL.revokeObjectURL(url);
                showToast("Vos données personnelles ont été téléchargées.");
            });

            document.getElementById("delete-account-btn")?.addEventListener("click", () => {
                if (confirm("Êtes-vous sûr(e) de vouloir supprimer définitivement votre compte ?")) {
                    showToast("Votre demande de suppression de compte a été prise en compte.");
                }
            });

            // 4. Menu mobile plein écran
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

            // 5. Barre de recherche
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

            // 6. Accordéons du footer sur mobile
            document.querySelectorAll(".footer-heading").forEach((heading) => {
                heading.addEventListener("click", () => {
                    if (window.innerWidth > 860) return;
                    const col = heading.closest(".footer-col");
                    const isOpen = col.classList.toggle("is-open");
                    heading.setAttribute("aria-expanded", String(isOpen));
                });
            });
        });
