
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
                const embedWrap = document.createElement("div");
                embedWrap.className = "map-embed";

                const iframe = document.createElement("iframe");
                iframe.title = "Carte de l'atelier boutique Vic & Mel à Lambersart";
                iframe.src = "https://www.openstreetmap.org/export/embed.html?bbox=3.015%2C50.642%2C3.045%2C50.658&layer=mapnik&marker=50.650%2C3.030";
                iframe.loading = "lazy";
                iframe.referrerPolicy = "no-referrer-when-downgrade";
                iframe.setAttribute("sandbox", "allow-scripts allow-same-origin");

                embedWrap.append(iframe);
                mapContainer.replaceChildren(embedWrap);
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
