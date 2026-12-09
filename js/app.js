
import { character } from "./character.js";
import { ABILITY_CATEGORIES, replaceAbilitySource } from "./abilities.js";

const container = document.getElementById("options-container");
const navigation = [...document.querySelectorAll(".nav-item")];
const mobileStepSelect = document.getElementById("mobile-step-select");
const title = document.getElementById("section-title");
const description = document.getElementById("section-description");
const stepIntro = document.getElementById("step-intro");
const stepExplanation = document.getElementById("step-explanation");
const infoToggle = document.getElementById("info-toggle");
const previousButton = document.getElementById("previous-button");
const nextButton = document.getElementById("next-button");
const summaryPanel = document.getElementById("summary-panel");
const stepProgress = document.getElementById("step-progress");
const stepProgressText = document.getElementById("step-progress-text");

const stepGuides = {
    race: {
        title: "Wybierz rasę",
        description: "Zdecyduj, kim będzie Twój bohater.",
        intro: "Wybierasz pochodzenie bohatera. To ważne, bo nadaje mu miejsce w świecie i wpływa na opis postaci. Cechy rasowe są obecnie robocze.",
        explanation: "Wybierz rasę, która pasuje do historii, jaką chcesz opowiedzieć. Ilustracje można później przypisać z folderu assets."
    },
    class: {
        title: "Wybierz klasę",
        description: "Poznaj możliwe kierunki rozwoju bohatera.",
        intro: "Klasa określa, w czym Twój bohater będzie najlepszy, jak walczy i jakie wyjątkowe zdolności posiada. Wpływa na jego styl gry.",
        explanation: "Katalog klas przygotowuje miejsce na opisy, poziom trudności, zdolności i zestawy wyposażenia. Poza roboczym opisem wojownika pozostałe szczegóły pozostają do zaprojektowania."
    },
    abilities: {
        title: "Zdolności",
        description: "Wybór wyjątkowych możliwości bohatera.",
        intro: "Na tym etapie wybierzesz szczególne możliwości postaci. Pomogą określić, jak bohater wspiera drużynę i radzi sobie z wyzwaniami.",
        explanation: "Lista i działanie zdolności są w przygotowaniu. Nie przypisujemy im jeszcze zasad ani wartości."
    },
    skills: {
        title: "Umiejętności",
        description: "Wybierz dziedziny, w których bohater ma doświadczenie.",
        intro: "Umiejętności opiszą, w jakich zadaniach bohater czuje się pewniej. Pomogą pokazać jego mocne strony poza walką.",
        explanation: "Zestaw umiejętności i ich wpływ na testy zostaną ustalone później."
    },
    background: {
        title: "Pochodzenie",
        description: "Nadaj bohaterowi punkt zaczepienia w świecie.",
        intro: "Pochodzenie opisze wcześniejsze życie bohatera. Dzięki niemu łatwiej osadzić postać w świecie i jej historii.",
        explanation: "Gotowe pochodzenia i ich wpływ na postać pozostają do przygotowania."
    },
    attributes: {
        title: "Cechy",
        description: "Poznaj podstawowe atuty bohatera.",
        intro: "Cechy przedstawią ogólne możliwości bohatera. Pomogą opisać, co przychodzi mu naturalnie i jak podchodzi do wyzwań.",
        explanation: "Nazwy widoczne w podsumowaniu są szkicem. Wartości i zasady ich używania nie są jeszcze ustalone."
    },
    perk: {
        title: "Talent",
        description: "Wyróżnij indywidualny atut postaci.",
        intro: "Talent pozwoli podkreślić coś wyjątkowego w bohaterze. Może pomóc nadać mu własny charakter.",
        explanation: "Talenty i ich działanie są w przygotowaniu."
    },
    equipment: {
        title: "Wyposażenie",
        description: "Przygotuj bohatera do drogi.",
        intro: "Wyposażenie opisze przedmioty, które bohater zabiera ze sobą. Wpłynie na to, jakie rozwiązania ma pod ręką w opowieści.",
        explanation: "Przedmioty i zestawy wyposażenia będą uzupełnione po ustaleniu zasad."
    },
    identity: {
        title: "Tożsamość",
        description: "Nadaj bohaterowi imię i osobisty rys.",
        intro: "To tutaj określisz, jak bohater nazywa się i jak przedstawia innym. Tożsamość pomaga zapamiętać, kim jest postać.",
        explanation: "Pola tożsamości zostaną dodane podczas projektowania tego etapu."
    },
    summary: {
        title: "Podsumowanie",
        description: "Przejrzyj zebrane informacje o bohaterze.",
        intro: "Podsumowanie zbierze wszystkie wybrane informacje w jednym miejscu. Ułatwi sprawdzenie, czy postać odpowiada Twojemu pomysłowi.",
        explanation: "Eksport i karta postaci zostaną przygotowane po ustaleniu układu oraz zasad."
    }
};

let currentStep = 0;
let races = [];
let classes = [];
let abilities = [];
let abilitiesById = new Map();

async function loadJson(path) {
    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Nie udało się wczytać pliku ${path}.`);
    }

    return response.json();
}

async function initialize() {
    try {
        [races, classes, abilities] = await Promise.all([
            loadJson("./data/races.json"),
            loadJson("./data/classes.json"),
            loadJson("./data/abilities.json")
        ]);
        abilitiesById = new Map(abilities.map(ability => [ability.id, ability]));

        renderStep();
        updateSummary();
    } catch (error) {
        console.error(error);
        container.textContent = "Nie udało się wczytać danych kreatora.";
    }
}

function createRacePlaceholder(name) {
    const placeholder = document.createElement("div");
    placeholder.className = "image-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = name.charAt(0);
    return placeholder;
}

function createRaceArtwork(race) {
    if (!race.image) {
        return createRacePlaceholder(race.name);
    }

    const image = document.createElement("img");
    image.className = "option-image";
    image.alt = "";
    image.addEventListener("error", () => {
        image.replaceWith(createRacePlaceholder(race.name));
    }, {once: true});
    image.src = race.image;
    return image;
}

function categoryForAbility(ability) {
    return ABILITY_CATEGORIES.find(category => category.type === ability.type)
        ?? ABILITY_CATEGORIES.find(category => category.key === "passives");
}

function createAbilityContent(ability) {
    const content = document.createElement("div");
    content.className = "ability-content";

    const category = categoryForAbility(ability);
    const meta = document.createElement("div");
    meta.className = `ability-meta ability-meta-${ability.type}`;

    const icon = document.createElement("img");
    icon.className = "ability-icon";
    icon.src = category.icon;
    icon.alt = "";
    icon.setAttribute("aria-hidden", "true");

    const categoryName = document.createElement("span");
    categoryName.className = "ability-category-name";
    categoryName.textContent = category.title;
    meta.append(icon, categoryName);

    const name = document.createElement("strong");
    name.className = "ability-name";
    name.textContent = ability.name;

    const explanation = document.createElement("p");
    explanation.className = "ability-short-description";
    explanation.textContent = ability.shortDescription;

    const details = document.createElement("details");
    details.className = "ability-details";
    const detailsSummary = document.createElement("summary");
    detailsSummary.textContent = "Szczegóły działania";
    const detailedDescription = document.createElement("p");
    detailedDescription.textContent = ability.description;
    details.append(detailsSummary, detailedDescription);

    const status = document.createElement("span");
    status.className = "draft-label";
    status.textContent = "Zasada robocza";

    content.append(meta, name, explanation, details, status);
    return content;
}

function createRaceAbilityItem(ability) {
    const item = document.createElement("li");
    item.className = "race-ability";
    item.appendChild(createAbilityContent(ability));
    return item;
}

function renderRaces() {
    container.replaceChildren();

    races.forEach(race => {
        const card = document.createElement("article");
        const selected = character.race?.id === race.id;

        card.className = "option-card race-card";
        card.classList.toggle("selected", selected);
        card.appendChild(createRaceArtwork(race));

        const content = document.createElement("div");
        content.className = "option-content";

        const heading = document.createElement("h2");
        heading.textContent = race.name;

        const story = document.createElement("p");
        story.className = "race-story";
        story.textContent = race.storyDescription;

        const beginner = document.createElement("p");
        beginner.className = "race-beginner-description";
        beginner.textContent = race.beginnerDescription;

        const benefits = document.createElement("section");
        benefits.className = "race-benefits";

        const benefitsHeading = document.createElement("h3");
        benefitsHeading.textContent = "Co otrzymujesz?";

        const abilityList = document.createElement("ul");
        abilityList.className = "race-abilities";
        const raceAbilities = race.abilityIds
            .map(abilityId => abilitiesById.get(abilityId))
            .filter(Boolean);

        raceAbilities.forEach(ability => {
            abilityList.appendChild(createRaceAbilityItem(ability));
        });

        if (raceAbilities.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "race-abilities-empty";
            emptyMessage.textContent = "Zdolności tej rasy są jeszcze w przygotowaniu.";
            benefits.append(benefitsHeading, emptyMessage);
        } else {
            benefits.append(benefitsHeading, abilityList);
        }

        const status = document.createElement("span");
        status.className = "option-status";
        status.textContent = race.descriptionStatus === "roboczy"
            ? "Opis roboczy"
            : "";

        const selectionButton = document.createElement("button");
        selectionButton.type = "button";
        selectionButton.className = "race-select-button";
        selectionButton.setAttribute("aria-pressed", String(selected));
        selectionButton.textContent = selected ? "Wybrana rasa" : "Wybierz rasę";

        content.append(heading, story, beginner, benefits, status, selectionButton);
        card.appendChild(content);

        selectionButton.addEventListener("click", () => {
            replaceAbilitySource(
                character,
                abilities,
                "race",
                character.race?.id,
                race.id,
                race.abilityIds
            );
            character.race = race;

            renderRaces();
            updateSummary();
            updateNavigation();
        });

        container.appendChild(card);
    });
}

function renderClasses() {
    container.replaceChildren();

    classes.forEach(classData => {
        const card = document.createElement("button");
        const selected = character.class?.id === classData.id;
        const beginnerDescription = classData.beginnerDescription || "Opis dla początkujących w przygotowaniu.";

        card.type = "button";
        card.className = "option-card class-option";
        card.classList.toggle("selected", selected);
        card.setAttribute("aria-pressed", String(selected));
        card.innerHTML = `
            ${classData.image
                ? `<img class="option-image" src="${classData.image}" alt="">`
                : `<div class="image-placeholder" aria-hidden="true">${classData.name.charAt(0)}</div>`
            }
            <div class="option-content">
                <h2>${classData.name}</h2>
                <p>${beginnerDescription}</p>
                <p>Styl gry i trudność: do ustalenia.</p>
                <span class="option-status">Katalog roboczy</span>
            </div>
        `;

        card.addEventListener("click", () => {
            character.class = classData;
            renderClasses();
            updateSummary();
        });

        container.appendChild(card);
    });
}

function updateSummary() {
    document.getElementById("character-name").textContent =
        character.name || "Bez imienia";
    document.getElementById("character-race").textContent =
        character.race?.name || "Nie wybrano rasy";
    document.getElementById("character-class").textContent =
        character.class?.name || "Nie wybrano klasy";

    renderAbilitySummary();
}

function renderAbilitySummary() {
    ABILITY_CATEGORIES.forEach(({key, elementId}) => {
        const list = document.getElementById(elementId);
        const seen = new Set();
        const categoryAssignments = character.abilities[key] ?? [];
        const categoryAbilities = categoryAssignments
            .map(assignment => typeof assignment === "string" ? assignment : assignment.id)
            .filter(abilityId => {
                if (!abilityId || seen.has(abilityId)) {
                    return false;
                }
                seen.add(abilityId);
                return true;
            })
            .map(abilityId => abilitiesById.get(abilityId))
            .filter(Boolean);

        list.replaceChildren();

        if (categoryAbilities.length === 0) {
            const emptyMessage = document.createElement("li");
            emptyMessage.className = "empty-ability";
            emptyMessage.textContent = "Brak przypisanych zdolności.";
            list.appendChild(emptyMessage);
            return;
        }

        categoryAbilities.forEach(ability => {
            const item = document.createElement("li");
            item.className = "summary-ability";
            item.appendChild(createAbilityContent(ability));
            list.appendChild(item);
        });
    });

    renderPendingChoices();
}

function renderPendingChoices() {
    const section = document.getElementById("pending-choices-section");
    const list = document.getElementById("pending-choices");
    const choices = (character.pendingChoices ?? [])
        .filter(choice => choice.status === "pending");

    list.replaceChildren();
    section.hidden = choices.length === 0;

    choices.forEach(choice => {
        const item = document.createElement("li");
        const ability = abilitiesById.get(choice.abilityId);
        const name = document.createElement("strong");
        name.textContent = ability?.name ?? "Wybór postaci";
        const label = document.createElement("p");
        label.textContent = choice.label;
        item.append(name, label);
        list.appendChild(item);
    });
}

function updateNavigation() {
    navigation.forEach((button, index) => {
        button.classList.toggle("active", index === currentStep);
        if (index === currentStep) {
            button.setAttribute("aria-current", "step");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    navigation[0].classList.toggle("completed", character.race !== null);
    previousButton.disabled = currentStep === 0;
    nextButton.disabled =
        currentStep === navigation.length - 1 ||
        (currentStep === 0 && !character.race);

    const stepNumber = currentStep + 1;
    mobileStepSelect.value = navigation[currentStep].dataset.step;
    stepProgress.value = stepNumber;
    stepProgress.textContent = `${stepNumber} z ${navigation.length}`;
    stepProgressText.textContent = `Etap ${stepNumber} z ${navigation.length}`;
}

function renderStep() {
    const step = navigation[currentStep].dataset.step;
    const guide = stepGuides[step];

    title.textContent = guide.title;
    description.textContent = guide.description;
    stepIntro.textContent = guide.intro;
    stepExplanation.textContent = guide.explanation;
    stepExplanation.hidden = true;
    infoToggle.setAttribute("aria-expanded", "false");

    if (step === "race") {
        renderRaces();
    } else if (step === "class") {
        renderClasses();
    } else {
        container.replaceChildren();
        const placeholder = document.createElement("p");
        placeholder.className = "step-placeholder";
        placeholder.textContent = "Ten etap jest roboczy. Szczegóły i wybory zostaną przygotowane później.";
        container.appendChild(placeholder);
    }

    updateNavigation();
}

navigation.forEach((button, index) => {
    button.addEventListener("click", () => {
        currentStep = index;
        renderStep();
    });
});

mobileStepSelect.addEventListener("change", () => {
    currentStep = navigation.findIndex(
        button => button.dataset.step === mobileStepSelect.value
    );
    renderStep();
});

previousButton.addEventListener("click", () => {
    if (currentStep > 0) {
        currentStep--;
        renderStep();
    }
});

nextButton.addEventListener("click", () => {
    if (currentStep < navigation.length - 1) {
        currentStep++;
        renderStep();
    }
});

infoToggle.addEventListener("click", () => {
    const isExpanded = infoToggle.getAttribute("aria-expanded") === "true";
    infoToggle.setAttribute("aria-expanded", String(!isExpanded));
    stepExplanation.hidden = isExpanded;
});

const summaryBreakpoint = window.matchMedia("(max-width: 900px)");

function updateSummaryDisclosure() {
    summaryPanel.open = !summaryBreakpoint.matches;
}

updateSummaryDisclosure();
summaryBreakpoint.addEventListener("change", updateSummaryDisclosure);

initialize();
