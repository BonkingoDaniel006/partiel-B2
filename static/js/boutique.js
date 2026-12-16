document.addEventListener("DOMContentLoaded", () => {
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
    const searchClear = document.getElementById("search-clear");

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

    searchClear?.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        applyFilters();
    });

    const grid = document.getElementById("products-grid");
    const cards = Array.from(document.querySelectorAll(".product-card"));
    const pillButtons = document.querySelectorAll(".pill-btn");
    const scentSelect = document.getElementById("filter-scent");
    const priceSelect = document.getElementById("filter-price");
    const sortSelect = document.getElementById("sort-by");
    const resultsCount = document.getElementById("results-count");
    const emptyState = document.getElementById("empty-state");
    const resetFiltersBtn = document.getElementById("reset-filters-btn");
    const pagination = document.getElementById("pagination");
    const pageCount = Math.max(1, ...cards.map((card) => Number(card.dataset.page) || 1));

    const categoryFromUrl = new URLSearchParams(window.location.search).get("category");
    let activeCategory = Array.from(pillButtons).some((button) => button.dataset.category === categoryFromUrl)
        ? categoryFromUrl
        : "all";
    let currentPage = 1;
    pillButtons.forEach((button) => {
        button.classList.toggle("is-active", button.dataset.category === activeCategory);
    });

    function matchesPrice(price, range) {
        if (range === "all") return true;
        if (range === "under-10") return price < 10;
        if (range === "10-20") return price >= 10 && price <= 20;
        if (range === "over-20") return price > 20;
        return true;
    }

    function applyFilters() {
        const scent = scentSelect?.value || "all";
        const priceRange = priceSelect?.value || "all";
        const sortBy = sortSelect?.value || "featured";
        const query = (searchInput?.value || "").trim().toLowerCase();

        const sorted = [...cards].sort((a, b) => {
            const priceA = parseFloat(a.dataset.price);
            const priceB = parseFloat(b.dataset.price);
            const orderA = parseInt(a.dataset.order, 10);
            const orderB = parseInt(b.dataset.order, 10);

            if (sortBy === "price-asc") return priceA - priceB;
            if (sortBy === "price-desc") return priceB - priceA;
            return orderA - orderB;
        });

        sorted.forEach((card) => grid.appendChild(card));

        const isDefaultState =
            activeCategory === "all" &&
            scent === "all" &&
            priceRange === "all" &&
            query === "";

        let visibleCount = 0;

        sorted.forEach((card) => {
            const catMatch = activeCategory === "all" || card.dataset.category === activeCategory;
            const scentMatch = scent === "all" || card.dataset.scent === scent;
            const priceMatch = matchesPrice(parseFloat(card.dataset.price), priceRange);
            const textMatch = query === "" || card.textContent.toLowerCase().includes(query);
            const pageMatch = !isDefaultState || Number(card.dataset.page) === currentPage;

            const show = catMatch && scentMatch && priceMatch && textMatch && pageMatch;
            card.hidden = !show;
            if (show) visibleCount++;
        });

        if (resultsCount) {
            if (isDefaultState) {
                resultsCount.textContent = `${cards.length} produits`;
            } else {
                resultsCount.textContent = `${visibleCount} produit${visibleCount > 1 ? "s" : ""}`;
            }
        }

        if (emptyState) emptyState.hidden = visibleCount > 0;
        if (pagination) pagination.hidden = !isDefaultState;
        pagination?.querySelectorAll(".page-btn[data-page]").forEach((pageButton) => {
            pageButton.classList.toggle("is-active", Number(pageButton.dataset.page) === currentPage);
        });
        const prevBtn = pagination?.querySelector(".page-prev");
        const nextBtn = pagination?.querySelector(".page-next");
        if (prevBtn) prevBtn.disabled = currentPage === 1;
        if (nextBtn) nextBtn.disabled = currentPage === pageCount;
    }

    pillButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            pillButtons.forEach((b) => b.classList.remove("is-active"));
            btn.classList.add("is-active");
            activeCategory = btn.dataset.category;
            currentPage = 1;
            applyFilters();
        });
    });

    scentSelect?.addEventListener("change", applyFilters);
    priceSelect?.addEventListener("change", applyFilters);
    sortSelect?.addEventListener("change", applyFilters);
    searchInput?.addEventListener("input", applyFilters);

    resetFiltersBtn?.addEventListener("click", () => {
        activeCategory = "all";
        currentPage = 1;
        pillButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.category === "all"));
        if (scentSelect) scentSelect.value = "all";
        if (priceSelect) priceSelect.value = "all";
        if (sortSelect) sortSelect.value = "featured";
        if (searchInput) searchInput.value = "";
        applyFilters();
    });

    pagination?.addEventListener("click", (e) => {
        const btn = e.target.closest(".page-btn");
        if (!btn || btn.disabled) return;

        if (btn.dataset.page) {
            currentPage = Number(btn.dataset.page);
        } else if (btn.dataset.action === "prev" && currentPage > 1) {
            currentPage -= 1;
        } else if (btn.dataset.action === "next" && currentPage < pageCount) {
            currentPage += 1;
        }

        applyFilters();
        document.querySelector(".shop-header")?.scrollIntoView({ behavior: "smooth" });
    });

    applyFilters();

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

    document.querySelectorAll(".footer-heading").forEach((heading) => {
        heading.addEventListener("click", () => {
            if (window.innerWidth > 860) return;
            const col = heading.closest(".footer-col");
            const isOpen = col.classList.toggle("is-open");
            heading.setAttribute("aria-expanded", String(isOpen));
        });
    });
});
