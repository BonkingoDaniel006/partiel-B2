(() => {
    const SVG_NS = "http://www.w3.org/2000/svg";

    const DEFAULT_CONFIG = {
        buttonIcons: {
            add_to_cart: { icon: "shopping-bag", position: "right", size: 16, ariaLabel: "Ajouter au panier" },
            book_workshop: { icon: "calendar", position: "right", size: 16, ariaLabel: "Réserver un atelier" },
            discover_link: { icon: "arrow-right", position: "right", size: 16, ariaLabel: "Découvrir" },
            call_workshop: { icon: "phone", position: "right", size: 16, ariaLabel: "Appeler l'atelier" },
            request_quote: { icon: "file-text", position: "right", size: 16, ariaLabel: "Demander un devis" },
            send_request: { icon: "send", position: "right", size: 16, ariaLabel: "Envoyer ma demande" },
        },
        buttons: [
            { page: "accueil", label: "Découvrir la boutique", iconKey: "discover_link" },
            { page: "accueil", label: "Réserver un atelier", iconKey: "book_workshop" },
            { page: "accueil", label: "Ajouter au panier", iconKey: "add_to_cart" },
            { page: "accueil", label: "Découvrir les ateliers", iconKey: "discover_link" },
            { page: "accueil", label: "Lire notre Histoire", iconKey: "discover_link" },
            { page: "ateliers", label: "Réserver un atelier", iconKey: "book_workshop" },
            { page: "ateliers", label: "Appeler l'atelier", iconKey: "call_workshop" },
            { page: "ateliers", label: "Réserver une place", iconKey: "book_workshop" },
            { page: "ateliers", label: "Demander un devis", iconKey: "request_quote" },
            { page: "ateliers", label: "Envoyer ma demande", iconKey: "send_request" },
            { page: "fiche-produit", label: "Ajouter au panier", iconKey: "add_to_cart" },
            { page: "boutique", label: "Ajouter au panier", iconKey: "add_to_cart" },
            { page: "boutique-mobile", label: "Ajouter", iconKey: "add_to_cart" },
        ],
    };

    const EXTRA_LABEL_ALIASES = {
        "organiser un atelier": "book_workshop",
        "envoyer la demande": "send_request",
        "envoyer le message": "send_request",
    };

    const ICON_SHAPES = {
        "shopping-bag": [
            ["path", { d: "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" }],
            ["path", { d: "M3 6h18" }],
            ["path", { d: "M16 10a4 4 0 0 1-8 0" }],
        ],
        calendar: [
            ["rect", { width: "18", height: "18", x: "3", y: "4", rx: "2", ry: "2" }],
            ["line", { x1: "16", x2: "16", y1: "2", y2: "6" }],
            ["line", { x1: "8", x2: "8", y1: "2", y2: "6" }],
            ["line", { x1: "3", x2: "21", y1: "10", y2: "10" }],
        ],
        "arrow-right": [
            ["path", { d: "M5 12h14" }],
            ["path", { d: "m12 5 7 7-7 7" }],
        ],
        phone: [
            [
                "path",
                {
                    d: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z",
                },
            ],
        ],
        "file-text": [
            ["path", { d: "M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" }],
            ["polyline", { points: "14 2 14 8 20 8" }],
            ["line", { x1: "16", x2: "8", y1: "13", y2: "13" }],
            ["line", { x1: "16", x2: "8", y1: "17", y2: "17" }],
            ["line", { x1: "10", x2: "8", y1: "9", y2: "9" }],
        ],
        send: [
            ["line", { x1: "22", x2: "11", y1: "2", y2: "13" }],
            ["polygon", { points: "22 2 15 22 11 13 2 9 22 2" }],
        ],
    };

    let activeConfig = DEFAULT_CONFIG;
    let labelToIconKey = buildLabelMap(activeConfig);

    function normalizeLabel(text) {
        return String(text || "")
            .replace(/\s+/g, " ")
            .trim()
            .toLowerCase();
    }

    function buildLabelMap(config) {
        const map = { ...EXTRA_LABEL_ALIASES };
        const entries = Array.isArray(config?.buttons) ? config.buttons : [];
        entries.forEach((entry) => {
            if (entry && typeof entry.label === "string" && typeof entry.iconKey === "string") {
                map[normalizeLabel(entry.label)] = entry.iconKey;
            }
        });
        return map;
    }

    function resolveIconSpec(element, explicitKey) {
        const buttonIcons = activeConfig?.buttonIcons || {};
        const key = explicitKey || element?.dataset?.icon || "";

        if (key && buttonIcons[key]) {
            return { key, ...buttonIcons[key] };
        }
        if (key && ICON_SHAPES[key]) {
            return { key, icon: key, position: "right", size: 16 };
        }

        const label = normalizeLabel(element?.textContent);
        const mappedKey = labelToIconKey[label];
        if (mappedKey && buttonIcons[mappedKey]) {
            return { key: mappedKey, ...buttonIcons[mappedKey] };
        }
        return null;
    }

    function createSvgIcon(iconName, size = 16) {
        const shapes = ICON_SHAPES[iconName];
        if (!shapes) return null;

        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("class", "btn-icon");
        svg.setAttribute("width", String(size));
        svg.setAttribute("height", String(size));
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.8");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");

        shapes.forEach(([tag, attrs]) => {
            const el = document.createElementNS(SVG_NS, tag);
            Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
            svg.appendChild(el);
        });

        return svg;
    }

    function decorateButton(element, explicitKey) {
        if (!element || typeof element.querySelector !== "function") return false;
        const spec = resolveIconSpec(element, explicitKey);
        if (!spec || !ICON_SHAPES[spec.icon]) return false;

        if (!element.dataset.icon && spec.key) {
            element.dataset.icon = spec.key;
        }

        const existingIcon = element.querySelector("svg.btn-icon");
        if (existingIcon) {
            if (existingIcon.dataset.iconName === spec.icon) {
                return true;
            }
            existingIcon.remove();
        } else if (element.querySelector("svg")) {
            return false;
        }

        const svg = createSvgIcon(spec.icon, spec.size || 16);
        if (!svg) return false;
        svg.dataset.iconName = spec.icon;

        if (spec.position === "left") {
            element.prepend(svg);
        } else {
            element.append(svg);
        }
        return true;
    }

    function decorateAll(root = document) {
        if (!root || typeof root.querySelectorAll !== "function") return;
        root.querySelectorAll(".btn, [data-icon]").forEach((el) => decorateButton(el));
    }

    async function loadConfig() {
        if (typeof fetch !== "function" || window.location?.protocol === "file:") {
            return activeConfig;
        }
        try {
            const response = await fetch("/data.json", { cache: "no-cache" });
            if (!response.ok) return activeConfig;
            const json = await response.json();
            if (json && typeof json === "object" && json.buttonIcons) {
                activeConfig = json;
                labelToIconKey = buildLabelMap(activeConfig);
                decorateAll(document);
            }
        } catch {
            // Conserve la configuration par défaut embarquée
        }
        return activeConfig;
    }

    document.addEventListener("DOMContentLoaded", () => {
        decorateAll(document);
        loadConfig();
    });

    window.VicetmelIcons = {
        decorateButton,
        decorateAll,
        loadConfig,
        getConfig: () => activeConfig,
    };
})();

