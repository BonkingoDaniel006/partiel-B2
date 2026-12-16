
        document.addEventListener("DOMContentLoaded", () => {
            // 1. Menu mobile plein écran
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

            mobileDrawer?.querySelectorAll("a").forEach((link) => {
                link.addEventListener("click", () => setDrawerState(false));
            });

            // 2. Barre de recherche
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

            // 3. Pré-sélection de l'offre au clic sur "Demander un devis" dans les cartes
            const requestSelect = document.getElementById("request-type");
            document.querySelectorAll(".select-offer").forEach((btn) => {
                btn.addEventListener("click", () => {
                    const chosenOffer = btn.dataset.offer;
                    if (requestSelect && chosenOffer) {
                        requestSelect.value = chosenOffer;
                    }
                });
            });

            // 4. Validation et soumission du formulaire de devis
            const quoteForm = document.getElementById("quote-form");
            const feedback = document.getElementById("form-feedback");

            quoteForm?.addEventListener("submit", (e) => {
                e.preventDefault();
                if (!feedback) return;

                if (!quoteForm.checkValidity()) {
                    quoteForm.reportValidity();
                    return;
                }

                const name = document.getElementById("full-name").value.trim();
                const offer = requestSelect?.value || "Atelier";
                feedback.textContent = `Merci ${name} ! Votre demande de devis (${offer}) a bien été enregistrée. Romain vous répondra sous 48 h ouvrées.`;
                feedback.hidden = false;
                quoteForm.reset();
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
