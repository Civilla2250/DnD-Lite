const list = document.getElementById("rules-list");

async function renderRules() {
    try {
        const response = await fetch("./data/rules.json");
        if (!response.ok) throw new Error("Nie udało się wczytać instrukcji.");
        const rules = await response.json();

        list.replaceChildren();
        rules.forEach((rule, index) => {
            const section = document.createElement("details");
            section.className = "rule-item";
            section.open = index === 0;

            const heading = document.createElement("summary");
            heading.textContent = rule.title;
            const description = document.createElement("p");
            description.textContent = rule.text;
            section.append(heading, description);
            list.appendChild(section);
        });
    } catch (error) {
        console.error(error);
        list.textContent = error.message;
    }
}

renderRules();
