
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

            // 3. Soumission du formulaire + Overlay de confirmation dynamique
            const contactForm = document.getElementById("contact-form");
            const subjectSelect = document.getElementById("subject");
            const modal = document.getElementById("confirmation-modal");
            const modalTitle = document.getElementById("modal-title");
            const modalText = document.getElementById("modal-text");
            const modalCloseBtn = document.getElementById("modal-close-btn");

            function openConfirmationModal(isQuoteRequest) {
                if (!modal || !modalTitle || !modalText) return;
                if (isQuoteRequest) {
                    modalTitle.textContent = "Votre demande de devis est envoyée";
                    modalText.textContent = "Merci ! Nous revenons vers vous rapidement pour fixer la date, le lieu et le nombre de participants.";
                } else {
                    modalTitle.textContent = "Votre message est envoyé";
                    modalText.textContent = "Merci ! Nous vous répondrons sous 48 h à l'adresse indiquée.";
                }
                modal.hidden = false;
                modalCloseBtn?.focus();
            }

            function closeConfirmationModal() {
                if (modal) modal.hidden = true;
            }

            contactForm?.addEventListener("submit", (e) => {
                e.preventDefault();
                if (!contactForm.checkValidity()) {
                    contactForm.reportValidity();
                    return;
                }
                const isQuote = subjectSelect?.value === "devis-atelier";
                openConfirmationModal(isQuote);
                contactForm.reset();
            });

            modalCloseBtn?.addEventListener("click", closeConfirmationModal);
            modal?.addEventListener("click", (e) => {
                if (e.target === modal) closeConfirmationModal();
            });
            document.addEventListener("keydown", (e) => {
                if (e.key === "Escape" && modal && !modal.hidden) {
                    closeConfirmationModal();
                }
            });

            // 4. Accordéons du footer sur mobile
            document.querySelectorAll(".footer-heading").forEach((heading) => {
                heading.addEventListener("click", () => {
                    if (window.innerWidth > 860) return;
                    const col = heading.closest(".footer-col");
                    const isOpen = col.classList.toggle("is-open");
                    heading.setAttribute("aria-expanded", String(isOpen));
                });
            });
        });
