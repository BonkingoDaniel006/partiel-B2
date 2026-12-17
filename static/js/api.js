(() => {
    const CART_STORAGE_KEY = "vicetmel_cart_v1";
    const SAFE_IMAGE_PATTERN = /^\/static\/img\/[A-Za-z0-9._-]+$/;
    const REDIRECT_ALLOWLIST = {
        panier: "panier.html",
        compte: "compte.html",
        boutique: "boutique.html",
        accueil: "index.html",
        authentification: "authentification.html",
    };

    function resolvePageUrl(pageFile) {
        const clean = String(pageFile || "index.html").replace(/^\/+/, "");
        const prefix = window.location.pathname.startsWith("/templates/") ? "/templates/" : "/";
        return `${prefix}${clean}`;
    }

    const PROD_API_BASE_URL = "https://api-vicetmel.onrender.com";

    function resolveApiBaseUrl() {
        if (window.location.origin === PROD_API_BASE_URL) {
            return "";
        }
        return PROD_API_BASE_URL;
    }

    const API_BASE_URL = resolveApiBaseUrl();
    let cachedCsrf = null;

    function resolveSafeImage(route, fallback = "/static/img/photo-produit.jpg") {
        if (typeof route !== "string") return fallback;
        let normalized = route.trim();
        if (!normalized) return fallback;
        if (normalized.startsWith("static/img/")) {
            normalized = `/${normalized}`;
        } else if (!normalized.includes("/")) {
            normalized = `/static/img/${normalized}`;
        }
        if (normalized.includes("..") || !SAFE_IMAGE_PATTERN.test(normalized)) {
            return fallback;
        }
        return normalized;
    }

    async function getCsrfToken(forceRefresh = false) {
        if (!forceRefresh && cachedCsrf?.token) {
            return cachedCsrf;
        }
        const response = await fetch(`${API_BASE_URL}/api/auth/csrf`, {
            method: "GET",
            credentials: "include",
        });
        if (!response.ok) {
            throw new Error("Impossible d'obtenir le jeton de sécurité CSRF.");
        }
        const data = await response.json();
        cachedCsrf = {
            token: data.token,
            headerName: data.headerName || "X-XSRF-TOKEN",
        };
        return cachedCsrf;
    }

    async function apiFetch(path, options = {}) {
        const method = (options.method || "GET").toUpperCase();
        const isMutating = !["GET", "HEAD", "OPTIONS"].includes(method);
        const headers = new Headers(options.headers || {});

        if (options.body !== undefined && !headers.has("Content-Type")) {
            headers.set("Content-Type", "application/json");
        }

        if (isMutating) {
            const csrf = await getCsrfToken(false);
            headers.set(csrf.headerName, csrf.token);
        }

        let response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            method,
            headers,
            credentials: "include",
        });

        if (isMutating && response.status === 403) {
            const csrf = await getCsrfToken(true);
            headers.set(csrf.headerName, csrf.token);
            response = await fetch(`${API_BASE_URL}${path}`, {
                ...options,
                method,
                headers,
                credentials: "include",
            });
        }

        const contentType = response.headers.get("content-type") || "";
        const data = contentType.includes("application/json")
            ? await response.json().catch(() => null)
            : null;

        if (!response.ok) {
            const error = new Error(data?.message || `Erreur HTTP ${response.status}`);
            error.status = response.status;
            error.data = data;
            throw error;
        }

        return data;
    }

    async function getCurrentUser() {
        try {
            return await apiFetch("/api/auth/me", { method: "GET" });
        } catch (error) {
            if (error.status === 401) {
                return null;
            }
            throw error;
        }
    }

    function sanitizeRedirect(rawTarget, fallback = "compte.html") {
        const key = typeof rawTarget === "string" ? rawTarget.trim().toLowerCase() : "";
        const target = Object.prototype.hasOwnProperty.call(REDIRECT_ALLOWLIST, key)
            ? REDIRECT_ALLOWLIST[key]
            : fallback;
        return resolvePageUrl(target);
    }

    function sanitizeCartItem(item) {
        if (!item || typeof item !== "object") return null;
        const id = Number(item.id);
        const prix = Number(item.prix);
        const quantite = Number(item.quantite);
        if (!Number.isInteger(id) || id <= 0) return null;
        if (!Number.isFinite(prix) || prix < 0) return null;
        if (!Number.isInteger(quantite) || quantite < 1 || quantite > 50) return null;
        if (typeof item.nom !== "string" || !item.nom.trim()) return null;

        return {
            id,
            nom: item.nom.trim().slice(0, 80),
            description: typeof item.description === "string" ? item.description.trim().slice(0, 250) : "",
            prix,
            quantite,
            image: resolveSafeImage(item.image),
        };
    }

    function getCart() {
        try {
            const raw = window.localStorage.getItem(CART_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed.map(sanitizeCartItem).filter(Boolean);
        } catch {
            return [];
        }
    }

    function saveCart(items) {
        const sanitized = Array.isArray(items) ? items.map(sanitizeCartItem).filter(Boolean) : [];
        try {
            window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(sanitized));
        } catch {
            // Storage disabled or full
        }
        syncCartBadge();
        return sanitized;
    }

    function addToCart(product) {
        const items = getCart();
        const id = Number(product?.id);
        if (!Number.isInteger(id) || id <= 0) {
            return items;
        }
        const existing = items.find((item) => item.id === id);
        if (existing) {
            existing.quantite = Math.min(50, existing.quantite + 1);
        } else {
            const created = sanitizeCartItem({
                id,
                nom: product.nom,
                description: product.description || "",
                prix: Number(product.prix),
                quantite: 1,
                image: product.image,
            });
            if (created) items.push(created);
        }
        return saveCart(items);
    }

    function updateCartItem(id, quantite) {
        const numericId = Number(id);
        const qty = Math.max(1, Math.min(50, parseInt(quantite, 10) || 1));
        const items = getCart().map((item) =>
            item.id === numericId ? { ...item, quantite: qty } : item
        );
        return saveCart(items);
    }

    function removeCartItem(id) {
        const numericId = Number(id);
        const items = getCart().filter((item) => item.id !== numericId);
        return saveCart(items);
    }

    function clearCart() {
        return saveCart([]);
    }

    function getCartCount() {
        return getCart().reduce((sum, item) => sum + item.quantite, 0);
    }

    function syncCartBadge() {
        const count = getCartCount();
        document.querySelectorAll("#cart-count, #header-cart-badge").forEach((badge) => {
            badge.textContent = String(count);
            badge.hidden = count === 0;
        });
    }

    function formatEuroFromCents(cents) {
        return new Intl.NumberFormat("fr-FR", {
            style: "currency",
            currency: "EUR",
        }).format(Number(cents || 0) / 100);
    }

    window.VicetmelApi = {
        API_BASE_URL,
        resolvePageUrl,
        resolveSafeImage,
        getCsrfToken,
        apiFetch,
        getCurrentUser,
        sanitizeRedirect,
        getCart,
        saveCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        getCartCount,
        syncCartBadge,
        formatEuroFromCents,
    };
})();

