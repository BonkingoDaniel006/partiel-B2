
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

            // 3. Chargement de la carte Google Maps après accord explicite
            const loadMapBtn = document.getElementById("load-map-btn");
            const mapContainer = document.getElementById("map-container");

            loadMapBtn?.addEventListener("click", () => {
                if (!mapContainer) return;
                mapContainer.innerHTML = `
                    <div class="map-embed">
                        <iframe
                            title="Carte de l'atelier boutique Vic & Mel à Lambersart"
                            src="https://www.openstreetmap.org/export/embed.html?bbox=3.015%2C50.642%2C3.045%2C50.658&amp;layer=mapnik&amp;marker=50.650%2C3.030"
                            loading="lazy"
                            referrerpolicy="no-referrer-when-downgrade">
                        </iframe>
                    </div>
                `;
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
