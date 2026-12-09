export function artworkVariants(item) {
    const variants = [
        ["male", "Wariant męski", item.images?.male],
        ["female", "Wariant żeński", item.images?.female]
    ].filter(([, , src]) => typeof src === "string" && src.trim());
    if (!variants.length && item.image) variants.push(["default", "Ilustracja", item.image]);
    return variants;
}

export function createArtwork(item, {compact = false} = {}) {
    const variants = artworkVariants(item);
    const wrapper = document.createElement("div");
    wrapper.className = compact ? "artwork artwork-compact" : "artwork";
    wrapper.classList.toggle("artwork-empty", variants.length === 0);
    const frame = document.createElement("div");
    frame.className = "artwork-frame";
    wrapper.appendChild(frame);
    const show = index => {
        frame.replaceChildren();
        if (!variants.length) {
            const placeholder = document.createElement("span");
            placeholder.className = "artwork-placeholder";
            placeholder.textContent = compact ? (item.name || "?").charAt(0) : "Ilustracja w przygotowaniu";
            if (compact) placeholder.setAttribute("aria-hidden", "true");
            frame.appendChild(placeholder);
            return;
        }
        const [key, label, src] = variants[index];
        const img = document.createElement("img");
        img.src = src;
        img.alt = compact ? "" : `${item.name} — ${label.toLowerCase()}`;
        img.addEventListener("error", () => {
            const fallback = document.createElement("span");
            fallback.textContent = "Nie udało się wczytać ilustracji";
            fallback.className = "artwork-placeholder";
            img.replaceWith(fallback);
        }, {once: true});
        frame.appendChild(img);
        wrapper.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.variant === key)));
    };
    if (!compact && variants.length > 1) {
        const controls = document.createElement("div");
        controls.className = "artwork-controls";
        controls.setAttribute("role", "group");
        controls.setAttribute("aria-label", "Wariant ilustracji — nie zmienia zasad postaci");
        variants.forEach(([key, label], index) => {
            const button = document.createElement("button");
            button.type = "button"; button.dataset.variant = key; button.textContent = label;
            button.setAttribute("aria-label", label);
            button.addEventListener("click", () => show(index));
            controls.appendChild(button);
        });
        wrapper.appendChild(controls);
    }
    show(0);
    return wrapper;
}
