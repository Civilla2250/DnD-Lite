import assert from "node:assert/strict";
import test from "node:test";
import {addAbilitySource, clearChoiceAssignment, replaceAbilitySource} from "../js/abilities.js";
import {applyChoiceSelection, installClassChoices} from "../js/choiceEngine.js";
import {createCharacter} from "../js/character.js";
import {calculateCharacterStats} from "../js/statCalculator.js";
import {migrateCharacter, parseCharacterFile, serializeCharacter} from "../js/storage.js";

const abilityDefinitions = [
    {id: "darkvision", type: "passive", statModifiers: []},
    {id: "fighter-guard", type: "passive", statModifiers: []},
    {id: "fighter-parry", type: "reaction", statModifiers: []},
    {id: "perception-bonus", type: "passive", statModifiers: [{target: "skills.perception", operation: "add", value: 2}]},
    {id: "human-skill", type: "passive", statModifiers: [], pendingChoice: {type: "skill_proficiency", count: 1, step: "skills", optionsSource: "skills", label: "Wybierz umiejętność"}}
];

test("changing a source removes only its grants and deduplicates shared abilities", () => {
    const character = createCharacter();
    addAbilitySource(character, abilityDefinitions, "class", "fighter", ["darkvision", "fighter-guard"]);
    replaceAbilitySource(character, abilityDefinitions, "race", null, "elf", ["darkvision", "perception-bonus"]);
    replaceAbilitySource(character, abilityDefinitions, "race", "elf", "human", ["human-skill"]);

    const assignments = Object.values(character.abilities).flat();
    assert.equal(assignments.filter(item => item.id === "darkvision").length, 1);
    assert.deepEqual(assignments.find(item => item.id === "darkvision").sources, [
        {type: "class", id: "fighter"}
    ]);
    assert.ok(assignments.some(item => item.id === "fighter-guard"));
    assert.ok(!assignments.some(item => item.id === "perception-bonus"));
    assert.equal(character.pendingChoices.length, 1);
});

test("class choice pools apply once and can be removed without touching race grants", () => {
    const character = createCharacter();
    replaceAbilitySource(character, abilityDefinitions, "race", null, "elf", ["darkvision"]);
    replaceAbilitySource(character, abilityDefinitions, "class", null, "fighter", ["fighter-guard"]);
    const classData = {
        id: "fighter",
        automaticAbilityIds: ["fighter-guard"],
        selectableAbilityPools: [{id: "technique", label: "Technika", abilityIds: ["fighter-parry"], requiredCount: 1}],
        spellChoicePools: [],
        availableSkillIds: ["athletics"],
        skillChoiceCount: 1,
        resources: []
    };
    installClassChoices(character, classData);
    const choice = character.pendingChoices.find(item => item.id === "class:fighter:technique");
    assert.ok(choice);
    const selected = applyChoiceSelection(character, abilityDefinitions, choice, ["fighter-parry"]);
    assert.equal(selected.applied, true);

    replaceAbilitySource(character, abilityDefinitions, "class", "fighter", "wizard", []);
    const assignments = Object.values(character.abilities).flat();
    assert.ok(assignments.some(item => item.id === "darkvision"));
    assert.ok(!assignments.some(item => item.id === "fighter-guard"));
    assert.ok(!assignments.some(item => item.id === "fighter-parry"));
    assert.ok(!character.skills.some(item => item.id === "athletics"));
    assert.equal(character.pendingChoices.length, 0);
});

test("attribute and stat calculations are repeatable and leave missing values blank", () => {
    const character = createCharacter();
    character.class = {baseHealth: 10, baseMana: null};
    character.attributes = {strength: 15, dexterity: 14, constitution: 13, intelligence: 12, wisdom: 10, charisma: 8};
    character.statModifiers = [
        {id: "hp-bonus", target: "stats.maxHp", operation: "add", value: 2, sources: [{type: "race", id: "dwarf"}]},
        {id: "armor-one", target: "stats.armorClass", operation: "add", value: 2, sources: [{type: "equipment", id: "shield"}]},
        {id: "armor-duplicate", target: "stats.armorClass", operation: "add", value: 2, sources: [{type: "equipment", id: "shield"}]}
    ];
    const catalogs = {
        attributes: Object.keys(character.attributes).map(id => ({id})),
        skills: [],
        equipment: [],
        config: {formulas: {
            attributeModifier: {kind: "dnd_modifier"},
            maxHp: {basePath: "class.baseHealth", attributeId: "constitution"},
            armorClass: {base: 10, attributeId: "dexterity"},
            initiative: {attributeId: "dexterity"}
        }}
    };
    const first = calculateCharacterStats(character, catalogs);
    const second = calculateCharacterStats(character, catalogs);
    assert.equal(first.stats.maxHp, 13);
    assert.equal(first.stats.armorClass, 14);
    assert.equal(first.stats.initiative, 2);
    assert.deepEqual(first, second);
    character.attributes.constitution = null;
    assert.equal(calculateCharacterStats(character, catalogs).stats.maxHp, null);
});

test("character export migrates old schemas and rejects future schemas", () => {
    const old = {schemaVersion: 3, name: "Bohater", stats: {hp: 8}, abilities: {passives: ["darkvision"]}};
    const migrated = migrateCharacter(old);
    assert.equal(migrated.schemaVersion, 5);
    assert.equal(migrated.stats.maxHp, 8);
    const roundTrip = parseCharacterFile(serializeCharacter(migrated));
    assert.equal(roundTrip.name, "Bohater");
    assert.throws(() => migrateCharacter({schemaVersion: 99}), /nowszej wersji/);
    assert.throws(() => parseCharacterFile("{"), /poprawnego JSON/);
});
