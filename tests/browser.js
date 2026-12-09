import {readCatalogs} from "../js/dataLoader.js";
import {validateCatalogs, validateCharacterReferences} from "../js/dataValidator.js";
import {replaceAbilitySource, addAbilitySource} from "../js/abilities.js";
import {installClassChoices, applyChoiceSelection, getChoiceOptions} from "../js/choiceEngine.js";
import {createCharacter} from "../js/character.js";
import {calculateCharacterStats} from "../js/statCalculator.js";
import {migrateCharacter, parseCharacterFile, serializeCharacter} from "../js/storage.js";

const resultsElement = document.getElementById("test-results");
const summaryElement = document.getElementById("test-summary");
const results = [];

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

async function run(name, callback) {
    try {
        await callback();
        results.push({name, passed: true});
    } catch (error) {
        results.push({name, passed: false, error: error.message});
    }
}

const {catalogs, config} = await readCatalogs("./fixtures/v0.8/manifest.json");

await run("Wszystkie katalogi mają poprawne odwołania", () => {
    const result = validateCatalogs({...catalogs, config});
    assert(result.valid, JSON.stringify(result.issues));
});

await run("Zachowano 10 ras i 14 klas", () => {
    assert(catalogs.races.length === 10, "Oczekiwano 10 ras.");
    assert(catalogs.classes.length === 14, "Oczekiwano 14 klas.");
});

await run("Zmiana rasy zachowuje klasową zdolność współdzieloną", () => {
    const model = createCharacter();
    const definitions = catalogs.abilities;
    addAbilitySource(model, definitions, "class", "fighter", ["darkvision"]);
    replaceAbilitySource(model, definitions, "race", null, "elf", ["darkvision"]);
    replaceAbilitySource(model, definitions, "race", "elf", "human", ["human-versatility"]);
    const darkvision = model.abilities.passives.filter(item => item.id === "darkvision");
    assert(darkvision.length === 1, "Zdolność współdzielona ma duplikaty lub zniknęła.");
    assert(darkvision[0].sources.some(source => source.type === "class"), "Usunięto źródło klasy.");
    assert(!darkvision[0].sources.some(source => source.type === "race" && source.id === "elf"), "Pozostało stare źródło rasy.");
});

await run("Pula klasy zapisuje i usuwa tylko swój wybór", () => {
    const model = createCharacter();
    const fighter = catalogs.classes.find(item => item.id === "fighter");
    replaceAbilitySource(model, catalogs.abilities, "class", null, fighter.id, fighter.automaticAbilityIds);
    installClassChoices(model, fighter);
    const pool = model.pendingChoices.find(choice => choice.id === "class:fighter:fighter-technique");
    const outcome = applyChoiceSelection(model, catalogs.abilities, pool, ["fighter-parry"]);
    assert(outcome.applied, outcome.message);
    replaceAbilitySource(model, catalogs.abilities, "class", "fighter", "wizard", []);
    assert(!Object.values(model.abilities).flat().some(item => item.id === "fighter-parry"), "Wybrana zdolność klasy pozostała po zmianie.");
    assert(!model.pendingChoices.some(choice => choice.id.startsWith("class:fighter:")), "Pozostała pula starej klasy.");
});

await run("Premie są stabilne, deduplikowane i wymagają danych bazowych", () => {
    const model = createCharacter();
    model.class = {baseHealth: 10, baseMana: null};
    model.attributes = {strength: 15, dexterity: 14, constitution: 13, intelligence: 12, wisdom: 10, charisma: 8};
    model.statModifiers = [
        {id: "hp", target: "stats.maxHp", operation: "add", value: 2, sources: [{type: "race", id: "dwarf"}]},
        {id: "shield-a", target: "stats.armorClass", operation: "add", value: 2, sources: [{type: "equipment", id: "shield"}]},
        {id: "shield-b", target: "stats.armorClass", operation: "add", value: 2, sources: [{type: "equipment", id: "shield"}]}
    ];
    const catalogsForStats = {...catalogs, config};
    const result = calculateCharacterStats(model, catalogsForStats);
    assert(result.stats.maxHp === 13, `Nieoczekiwane HP: ${result.stats.maxHp}`);
    assert(result.stats.armorClass === 14, `Modyfikator wyposażenia naliczono wielokrotnie: ${result.stats.armorClass}`);
    assert(JSON.stringify(result) === JSON.stringify(calculateCharacterStats(model, catalogsForStats)), "Obliczenia nie są powtarzalne.");
    model.attributes.constitution = null;
    assert(calculateCharacterStats(model, catalogsForStats).stats.maxHp === null, "Brak cechy bazowej powinien dać pusty wynik.");
});

await run("Eksport i migracja schematu postaci", () => {
    const migrated = migrateCharacter({schemaVersion: 3, name: "Próba", stats: {hp: 8}});
    const restored = parseCharacterFile(serializeCharacter(migrated));
    assert(restored.schemaVersion === 5, "Nie zmigrowano schematu do 5.");
    assert(restored.stats.maxHp === 8, "Nie zachowano starszej wartości HP.");
});

await run("Importowana postać nie może zawierać osieroconych odwołań", () => {
    const valid = validateCharacterReferences({
        race: {id: "human"},
        class: {id: "fighter"},
        abilities: {passives: [{id: "human-versatility"}]},
        skills: [{id: "perception"}],
        spells: [],
        equipment: {setId: "fighter-kit", items: [{id: "sword"}]}
    }, catalogs);
    const invalid = validateCharacterReferences({
        race: {id: "missing-race"},
        class: {id: "fighter"},
        abilities: {actions: [{id: "missing-ability"}]},
        skills: [],
        spells: [],
        equipment: {setId: null, items: []}
    }, catalogs);
    assert(valid.valid, JSON.stringify(valid.issues));
    assert(!invalid.valid && invalid.issues.length === 2, "Nie wykryto wszystkich uszkodzonych odwołań.");
});

await run("Pule wyboru filtrują wymagania z danych", () => {
    const definitions = [
        {id: "allowed", type: "passive", statModifiers: []},
        {id: "requires-dexterity", type: "passive", requirements: [{type: "attribute_min", attributeId: "dexterity", value: 12}], statModifiers: []}
    ];
    const choice = {
        id: "requirement-pool",
        type: "ability",
        optionsSource: "abilities",
        optionIds: definitions.map(item => item.id),
        requiredCount: 1,
        maximumCount: 1,
        requirements: [{type: "class", id: "fighter"}],
        sources: [{type: "class", id: "fighter"}]
    };
    const model = createCharacter();
    model.class = {id: "fighter"};
    model.attributes.dexterity = 10;
    const catalogsForChoice = {abilities: definitions};
    assert(JSON.stringify(getChoiceOptions(choice, catalogsForChoice, model).map(item => item.id)) === JSON.stringify(["allowed"]), "Nie odfiltrowano elementu z niespełnionym wymaganiem.");
    assert(!applyChoiceSelection(model, definitions, choice, ["requires-dexterity"], catalogsForChoice).applied, "Wybrano zdolność z niespełnionym wymaganiem.");
    assert(applyChoiceSelection(model, definitions, choice, ["allowed"], catalogsForChoice).applied, "Dozwolony wybór nie został zapisany.");
});

results.forEach(result => {
    const row = document.createElement("li");
    row.className = result.passed ? "test-pass" : "test-fail";
    row.textContent = result.passed ? `OK · ${result.name}` : `BŁĄD · ${result.name}: ${result.error}`;
    resultsElement.appendChild(row);
});

const passed = results.filter(result => result.passed).length;
summaryElement.textContent = `Wynik: ${passed}/${results.length} testów zaliczonych.`;
