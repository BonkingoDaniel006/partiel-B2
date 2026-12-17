document.addEventListener("DOMContentLoaded", () => {
    const api = window.VicetmelApi;
    api?.syncCartBadge();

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
    const searchSubmit = document.getElementById("search-submit");
    const productsGrid = document.getElementById("products-grid");
    const productsStatus = document.getElementById("products-status");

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

    function filterProducts(scrollToProducts = false) {
        const query = (searchInput?.value || "").trim().toLowerCase();
        productsGrid?.querySelectorAll(".product-card").forEach((card) => {
            const text = card.textContent.toLowerCase();
            card.classList.toggle("is-hidden", query.length > 0 && !text.includes(query));
        });
        if (scrollToProducts) {
            document.getElementById("boutique")?.scrollIntoView({ behavior: "smooth" });
        }
    }

    searchInput?.addEventListener("input", () => filterProducts(true));
    searchSubmit?.addEventListener("click", () => filterProducts(true));

    function imageForType(type) {
        const normalizedType = type
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

        if (normalizedType.includes("fondant")) return "/static/img/Fondant1.jpg";
        if (normalizedType.includes("sachet") || normalizedType.includes("poudre")) {
            return "/static/img/sachet1.jpg";
        }
        if (normalizedType.includes("diffuseur")) return "/static/img/hero-bougie.jpg";
        if (normalizedType.includes("bougie")) return "/static/img/bougie1.jpg";
        return "/static/img/photo-produit.jpg";
    }

    function createProductCard(product) {
        if (
            !product ||
            typeof product.nom !== "string" ||
            typeof product.type !== "string" ||
            typeof product.description !== "string" ||
            !Number.isFinite(Number(product.prix))
        ) {
            throw new Error("L’API a renvoyé un produit avec des données invalides.");
        }

        const card = document.createElement("article");
        card.className = "product-card";
        card.dataset.name = product.nom;

        const imageWrap = document.createElement("div");
        imageWrap.className = "product-img-wrap";
        const image = document.createElement("img");
        const fallbackImage = imageForType(product.type);
        const safeImage = api
            ? api.resolveSafeImage(product.image, fallbackImage)
            : (typeof product.image === "string" && product.image.startsWith("/static/img/") && !product.image.includes("..")
                ? product.image
                : fallbackImage);
        image.src = safeImage;
        image.addEventListener("error", () => {
            image.src = fallbackImage;
        }, { once: true });
        image.alt = product.nom;
        imageWrap.append(image);

        const category = document.createElement("p");
        category.className = "product-cat";
        category.textContent = product.type.toLocaleUpperCase("fr-FR");

        const name = document.createElement("h3");
        name.textContent = product.nom;

        const description = document.createElement("p");
        description.className = "product-desc";
        description.textContent = product.description;

        const price = document.createElement("p");
        price.className = "product-price";
        price.textContent = new Intl.NumberFormat("fr-FR", {
            style: "currency",
            currency: "EUR",
        }).format(Number(product.prix));

        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "btn btn-outline btn-full add-to-cart";
        addButton.dataset.icon = "add_to_cart";
        addButton.dataset.id = String(product.id ?? "");
        addButton.dataset.product = product.nom;
        addButton.dataset.description = product.description;
        addButton.dataset.price = String(product.prix);
        addButton.dataset.image = safeImage;
        addButton.textContent = "Ajouter au panier";
        window.VicetmelIcons?.decorateButton(addButton, "add_to_cart");

        card.append(imageWrap, category, name, description, price, addButton);
        return card;
    }

    async function loadRandomProducts() {
        if (!productsGrid || !productsStatus) return;

        productsGrid.replaceChildren();
        productsGrid.setAttribute("aria-busy", "true");
        productsStatus.textContent = "Chargement des produits…";
        productsStatus.hidden = false;

        try {
            const baseUrl = api ? api.API_BASE_URL : "https://api-vicetmel.onrender.com";
            const response = await fetch(`${baseUrl}/api/produits/aleatoires`);
            if (!response.ok) {
                throw new Error(`L’API produits a répondu avec le statut ${response.status}.`);
            }

            const products = await response.json();
            if (!Array.isArray(products)) {
                throw new Error("L’API produits a renvoyé une réponse invalide.");
            }

            productsGrid.replaceChildren(...products.slice(0, 4).map(createProductCard));
            if (products.length === 0) {
                productsStatus.textContent = "Aucun produit n’est disponible pour le moment.";
            } else {
                productsStatus.hidden = true;
            }
            filterProducts();
        } catch (error) {
            console.error("Impossible de charger les produits depuis l’API.", error);
            productsStatus.textContent =
                "Les produits n’ont pas pu être chargés. Vérifiez que l’API est démarrée.";
        } finally {
            productsGrid.removeAttribute("aria-busy");
        }
    }

    loadRandomProducts();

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
