document.addEventListener("DOMContentLoaded", () => {
    const api = window.VicetmelApi;
    api?.syncCartBadge();
    const API_BASE_URL = api ? api.API_BASE_URL : "https://api-vicetmel.onrender.com";
    const ITEMS_PER_PAGE = 8;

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

    const grid = document.getElementById("products-grid");
    const productsStatus = document.getElementById("products-status");
    const pillButtons = document.querySelectorAll(".pill-btn");
    const scentSelect = document.getElementById("filter-scent");
    const priceSelect = document.getElementById("filter-price");
    const sortSelect = document.getElementById("sort-by");
    const resultsCount = document.getElementById("results-count");
    const emptyState = document.getElementById("empty-state");
    const resetFiltersBtn = document.getElementById("reset-filters-btn");
    const pagination = document.getElementById("pagination");

    const categoryFromUrl = new URLSearchParams(window.location.search).get("category");
    let activeCategory = Array.from(pillButtons).some((button) => button.dataset.category === categoryFromUrl)
        ? categoryFromUrl
        : "all";
    let currentPage = 1;
    let cards = [];
    let hasLoaded = false;

    pillButtons.forEach((button) => {
        button.classList.toggle("is-active", button.dataset.category === activeCategory);
    });

    function normalizeText(value) {
        return String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    }

    function categoryForType(type) {
        const normalized = normalizeText(type);
        if (normalized.includes("personnalis")) return "personnalisees";
        if (normalized.includes("poudre")) return "poudre";
        if (normalized.includes("fondant")) return "fondants";
        if (normalized.includes("sachet")) return "sachets";
        if (normalized.includes("diffuseur")) return "diffuseurs";
        if (normalized.includes("accessoire")) return "accessoires";
        if (normalized.includes("bougie")) return "bougies";
        return "autre";
    }

    function scentForProduct(product) {
        const text = normalizeText(`${product.nom} ${product.type} ${product.description}`);
        if (text.includes("exotique") || text.includes("monoi") || text.includes("tahiti") || text.includes("vanille")) {
            return "exotique";
        }
        if (text.includes("cocooning") || text.includes("coton") || text.includes("linge")) {
            return "cocooning";
        }
        if (text.includes("fruite") || text.includes("fruit") || text.includes("fraise") || text.includes("framboise")) {
            return "fruite";
        }
        if (
            text.includes("floral") ||
            text.includes("fleur") ||
            text.includes("oranger") ||
            text.includes("rose") ||
            text.includes("lavande")
        ) {
            return "floral";
        }
        if (text.includes("boise") || text.includes("bois") || text.includes("santal") || text.includes("ambre") || text.includes("cedre")) {
            return "boise";
        }
        return "all";
    }

    function imageForType(type) {
        const normalizedType = normalizeText(type);
        if (normalizedType.includes("personnalis")) return "/static/img/bougie2.jpg";
        if (normalizedType.includes("fondant")) return "/static/img/Fondant1.jpg";
        if (normalizedType.includes("sachet") || normalizedType.includes("poudre")) {
            return "/static/img/sachet1.jpg";
        }
        if (normalizedType.includes("diffuseur")) return "/static/img/hero-bougie.jpg";
        if (normalizedType.includes("bougie")) return "/static/img/bougie1.jpg";
        return "/static/img/photo-produit.jpg";
    }

    function resolveProductImage(product) {
        const fallback = imageForType(product.type);
        if (api) {
            return api.resolveSafeImage(product.image, fallback);
        }
        const route = typeof product.image === "string" ? product.image.trim() : "";
        if (!route || route.includes("..")) return fallback;
        if (/^\/static\/img\/[A-Za-z0-9._-]+$/.test(route)) return route;
        if (/^static\/img\/[A-Za-z0-9._-]+$/.test(route)) return `/${route}`;
        if (!route.includes("/") && /^[A-Za-z0-9._-]+$/.test(route)) return `/static/img/${route}`;
        return fallback;
    }

    function createProductCard(product, index) {
        if (
            !product ||
            typeof product.nom !== "string" ||
            typeof product.type !== "string" ||
            typeof product.description !== "string" ||
            !Number.isFinite(Number(product.prix))
        ) {
            throw new Error("L’API a renvoyé un produit avec des données invalides.");
        }

        const priceValue = Number(product.prix);
        const card = document.createElement("article");
        card.className = "product-card";
        card.dataset.id = String(product.id ?? index + 1);
        card.dataset.category = categoryForType(product.type);
        card.dataset.scent = scentForProduct(product);
        card.dataset.price = String(priceValue);
        card.dataset.order = String(index + 1);

        const imageWrap = document.createElement("div");
        imageWrap.className = "product-img-wrap";
        const image = document.createElement("img");
        const safeImage = resolveProductImage(product);
        image.src = safeImage;
        image.alt = product.nom;
        image.addEventListener("error", () => {
            image.src = imageForType(product.type);
        }, { once: true });
        imageWrap.append(image);

        const category = document.createElement("p");
        category.className = "product-cat";
        category.textContent = product.type.toLocaleUpperCase("fr-FR");

        const name = document.createElement("h2");
        name.textContent = product.nom;

        const description = document.createElement("p");
        description.className = "product-desc";
        description.textContent = product.description;

        const price = document.createElement("p");
        price.className = "product-price";
        price.textContent = new Intl.NumberFormat("fr-FR", {
            style: "currency",
            currency: "EUR",
        }).format(priceValue);

        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "btn btn-outline btn-full add-to-cart";
        addButton.dataset.icon = "add_to_cart";
        addButton.dataset.id = String(product.id ?? "");
        addButton.dataset.product = product.nom;
        addButton.dataset.description = product.description;
        addButton.dataset.price = String(priceValue);
        addButton.dataset.image = safeImage;

        const labelDesktop = document.createElement("span");
        labelDesktop.className = "label-desktop";
        labelDesktop.textContent = "Ajouter au panier";

        const labelMobile = document.createElement("span");
        labelMobile.className = "label-mobile";
        labelMobile.textContent = "Ajouter";

        addButton.append(labelDesktop, labelMobile);
        window.VicetmelIcons?.decorateButton(addButton, "add_to_cart");
        card.append(imageWrap, category, name, description, price, addButton);
        return card;
    }

    function showStatus(message, { retry = false } = {}) {
        if (!productsStatus) return;
        const text = document.createElement("p");
        text.textContent = message;
        const nodes = [text];

        if (retry) {
            const retryButton = document.createElement("button");
            retryButton.type = "button";
            retryButton.className = "btn btn-outline";
            retryButton.textContent = "Réessayer";
            retryButton.addEventListener("click", loadProducts);
            nodes.push(retryButton);
        }

        productsStatus.replaceChildren(...nodes);
        productsStatus.hidden = false;
    }

    function hideStatus() {
        if (!productsStatus) return;
        productsStatus.hidden = true;
        productsStatus.replaceChildren();
    }

    function matchesPrice(price, range) {
        if (range === "all") return true;
        if (range === "under-10") return price < 10;
        if (range === "10-20") return price >= 10 && price <= 20;
        if (range === "over-20") return price > 20;
        return true;
    }

    function renderPagination(totalPages) {
        if (!pagination) return;
        if (totalPages <= 1) {
            pagination.hidden = true;
            pagination.replaceChildren();
            return;
        }

        const buttons = [];

        const prevBtn = document.createElement("button");
        prevBtn.type = "button";
        prevBtn.className = "page-btn page-prev";
        prevBtn.dataset.action = "prev";
        prevBtn.disabled = currentPage <= 1;
        prevBtn.textContent = "← Précédent";
        buttons.push(prevBtn);

        for (let page = 1; page <= totalPages; page += 1) {
            const pageBtn = document.createElement("button");
            pageBtn.type = "button";
            pageBtn.className = `page-btn${page === currentPage ? " is-active" : ""}`;
            pageBtn.dataset.page = String(page);
            pageBtn.textContent = String(page);
            buttons.push(pageBtn);
        }

        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "page-btn page-next";
        nextBtn.dataset.action = "next";
        nextBtn.disabled = currentPage >= totalPages;
        nextBtn.textContent = "Suivant →";
        buttons.push(nextBtn);

        pagination.replaceChildren(...buttons);
        pagination.hidden = false;
    }

    function applyFilters() {
        if (!grid || !hasLoaded) return;

        const scent = scentSelect?.value || "all";
        const priceRange = priceSelect?.value || "all";
        const sortBy = sortSelect?.value || "featured";
        const query = normalizeText(searchInput?.value || "");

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

        const matchingCards = sorted.filter((card) => {
            const catMatch = activeCategory === "all" || card.dataset.category === activeCategory;
            const scentMatch = scent === "all" || card.dataset.scent === scent;
            const priceMatch = matchesPrice(parseFloat(card.dataset.price), priceRange);
            const textMatch = query === "" || normalizeText(card.textContent).includes(query);
            return catMatch && scentMatch && priceMatch && textMatch;
        });

        const totalPages = Math.max(1, Math.ceil(matchingCards.length / ITEMS_PER_PAGE));
        if (currentPage > totalPages) currentPage = totalPages;

        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        const pageSet = new Set(matchingCards.slice(startIndex, startIndex + ITEMS_PER_PAGE));

        sorted.forEach((card) => {
            card.hidden = !pageSet.has(card);
        });

        if (resultsCount) {
            resultsCount.textContent = `${matchingCards.length} produit${matchingCards.length > 1 ? "s" : ""}`;
        }

        if (emptyState) {
            emptyState.hidden = cards.length === 0 || matchingCards.length > 0;
        }

        renderPagination(totalPages);
    }

    async function loadProducts() {
        if (!grid) return;

        hasLoaded = false;
        cards = [];
        grid.replaceChildren();
        grid.setAttribute("aria-busy", "true");
        if (emptyState) emptyState.hidden = true;
        if (pagination) pagination.hidden = true;
        if (resultsCount) resultsCount.textContent = "Chargement des produits…";
        showStatus("Chargement des produits…");

        try {
            const response = await fetch(`${API_BASE_URL}/api/produits`);
            if (!response.ok) {
                throw new Error(`L’API produits a répondu avec le statut ${response.status}.`);
            }

            const products = await response.json();
            if (!Array.isArray(products)) {
                throw new Error("L’API produits a renvoyé une réponse invalide.");
            }

            cards = products.map((product, index) => createProductCard(product, index));
            grid.replaceChildren(...cards);
            hasLoaded = true;

            if (cards.length === 0) {
                if (resultsCount) resultsCount.textContent = "0 produit";
                showStatus("Aucun produit n’est disponible pour le moment.");
            } else {
                hideStatus();
                applyFilters();
            }
        } catch (error) {
            console.error("Impossible de charger les produits depuis l’API.", error);
            if (resultsCount) resultsCount.textContent = "0 produit";
            showStatus("Les produits n’ont pas pu être chargés. Vérifiez que l’API est démarrée.", {
                retry: true,
            });
        } finally {
            grid.removeAttribute("aria-busy");
        }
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

    scentSelect?.addEventListener("change", () => {
        currentPage = 1;
        applyFilters();
    });
    priceSelect?.addEventListener("change", () => {
        currentPage = 1;
        applyFilters();
    });
    sortSelect?.addEventListener("change", () => {
        currentPage = 1;
        applyFilters();
    });
    searchInput?.addEventListener("input", () => {
        currentPage = 1;
        applyFilters();
    });
    searchClear?.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        currentPage = 1;
        applyFilters();
    });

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
        if (!(e.target instanceof Element)) return;
        const btn = e.target.closest(".page-btn");
        if (!btn || btn.disabled) return;

        const totalPages = pagination.querySelectorAll(".page-btn[data-page]").length;
        if (btn.dataset.page) {
            currentPage = Number(btn.dataset.page);
        } else if (btn.dataset.action === "prev" && currentPage > 1) {
            currentPage -= 1;
        } else if (btn.dataset.action === "next" && currentPage < totalPages) {
            currentPage += 1;
        }

        applyFilters();
        document.querySelector(".shop-header")?.scrollIntoView({ behavior: "smooth" });
    });

    loadProducts();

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

    document.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) return;
        const btn = event.target.closest(".add-to-cart");
        if (!btn) return;

        const name = btn.dataset.product || "Produit";
        if (api && btn.dataset.id) {
            api.addToCart({
                id: Number(btn.dataset.id),
                nom: name,
                description: btn.dataset.description || "",
                prix: Number(btn.dataset.price),
                image: btn.dataset.image,
            });
        } else {
            cartCount += 1;
            if (cartBadge) {
                cartBadge.textContent = String(cartCount);
                cartBadge.hidden = false;
            }
        }
        showToast(`« ${name} » a été ajouté à votre panier.`);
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
