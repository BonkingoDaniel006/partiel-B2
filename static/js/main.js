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

    // 2. Barre de recherche & filtrage des produits
    const searchToggle = document.getElementById("search-toggle");
    const mobileSearchTrigger = document.getElementById("mobile-search-trigger");
    const searchBar = document.getElementById("search-bar");
    const searchInput = document.getElementById("search-input");
    const searchSubmit = document.getElementById("search-submit");
    const productCards = document.querySelectorAll(".product-card");

    function openSearch() {
        setDrawerState(false);
        if (!searchBar) return;
        searchBar.hidden = false;
        searchInput?.focus();
    }

    searchToggle?.addEventListener("click", () => {
        if (!searchBar) return;
        searchBar.hidden = !searchBar.hidden;
        if (!searchBar.hidden) searchInput?.focus();
    });

    mobileSearchTrigger?.addEventListener("click", openSearch);

    function filterProducts() {
        const query = (searchInput?.value || "").trim().toLowerCase();
        productCards.forEach((card) => {
            const text = card.textContent.toLowerCase();
            card.classList.toggle("is-hidden", query.length > 0 && !text.includes(query));
        });
        document.getElementById("boutique")?.scrollIntoView({ behavior: "smooth" });
    }

    searchInput?.addEventListener("input", filterProducts);
    searchSubmit?.addEventListener("click", filterProducts);

    // 3. Ajout au panier + badge + notification
    let cartCount = 0;
    const cartBadge = document.getElementById("cart-count");
    const toast = document.getElementById("cart-toast");
    let toastTimer;

    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.hidden = true;
        }, 2600);
    }

    document.querySelectorAll(".add-to-cart").forEach((btn) => {
        btn.addEventListener("click", () => {
            cartCount += 1;
            if (cartBadge) {
                cartBadge.textContent = String(cartCount);
                cartBadge.hidden = false;
            }
            const name = btn.dataset.product || "Produit";
            showToast(`« ${name} » a été ajouté à votre panier.`);
        });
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
