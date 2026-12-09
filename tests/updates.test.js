import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pdfFixture} from "./pdfFixtures.js";
import {reconcileCharacter, selectionProblem} from "../js/catalogState.js";
import {validateCompletion} from "../js/completion.js";
import {calculateCharacterStats} from "../js/statCalculator.js";
import {getChoiceOptions} from "../js/choiceEngine.js";
import {parseCharacterFile} from "../js/storage.js";
import {artworkVariants} from "../js/artwork.js";

const manifest = JSON.parse(await readFile(new URL("./fixtures/v0.8/manifest.json", import.meta.url)));
const catalogs = Object.fromEntries(await Promise.all(Object.entries(manifest.catalogs).map(async ([name, file]) =>
    [name, JSON.parse(await readFile(new URL(`./fixtures/v0.8/${file}`, import.meta.url)))])));
catalogs.config = JSON.parse(await readFile(new URL(`./fixtures/v0.8/${manifest.config}`, import.meta.url)));
const fixture = id => structuredClone(pdfFixture(id || "fighter", catalogs));

test("restoration is pure, repeatable and retains all four complete profiles", () => {
    for (const id of ["fighter", "wizard", "bard", "warlock"]) {
        const saved = fixture(id), before = JSON.stringify(saved), current = reconcileCharacter(saved, catalogs);
        assert.equal(JSON.stringify(saved), before);
        assert.deepEqual(reconcileCharacter(current, catalogs), current);
        assert.equal(validateCompletion(current, catalogs).valid, true);
        assert.equal(current.name, saved.name);
        assert.deepEqual(current.attributes, saved.attributes);
    }
});

test("current class definitions and changed ability effects replace old snapshots", () => {
    const saved = fixture(), data = structuredClone(catalogs);
    const before = calculateCharacterStats(saved, catalogs).stats.maxHp;
    const definition = data.classes.find(c => c.id === "fighter");
    definition.baseHealth += 7; definition.name = "Zmieniona nazwa"; definition.storyDescription = "Nowy opis";
    data.abilities.find(a => a.id === "fighter-guard").statModifiers = [{target: "stats.maxHp", operation: "add", value: 4}];
    const restored = reconcileCharacter(saved, data);
    assert.equal(restored.class.name, "Zmieniona nazwa");
    assert.equal(restored.class.storyDescription, "Nowy opis");
    assert.equal(restored.stats.maxHp, before + 11);
});

test("removed pool options remain visible as invalid selections without granting effects", () => {
    const saved = fixture(), data = structuredClone(catalogs);
    data.classes.find(c => c.id === "fighter").selectableAbilityPools[0].abilityIds = ["fighter-quick-step"];
    const restored = reconcileCharacter(saved, data);
    assert.deepEqual(restored.pendingChoices[0].selection, ["fighter-parry"]);
    assert.equal(Object.values(restored.abilities).flat().some(a => a.id === "fighter-parry"), false);
    assert.ok(restored.catalogNotices.length);
    assert.equal(validateCompletion(restored, data).valid, false);
});

test("new mandatory pools appear while existing valid selections survive", () => {
    const saved = fixture(), data = structuredClone(catalogs);
    data.classes.find(c => c.id === "fighter").selectableAbilityPools.push({id: "extra", label: "Nowy wybór testowy", abilityIds: ["fighter-quick-step"], requiredCount: 1, maximumCount: 1});
    const restored = reconcileCharacter(saved, data);
    assert.deepEqual(restored.pendingChoices[0].selection, saved.pendingChoices[0].selection);
    assert.ok(validateCompletion(restored, data).issues.some(i => i.message.includes("Nowy wybór")));
});

test("attribute changes revalidate talent requirements and remove only invalid grants", () => {
    const data = structuredClone(catalogs), saved = fixture();
    data.perks[0].requirements = [{type: "attribute_min", attributeId: "intelligence", value: 16}];
    const invalid = reconcileCharacter(saved, data);
    assert.equal(invalid.perks.length, 1);
    assert.equal(validateCompletion(invalid, data).valid, false);
    invalid.attributes.intelligence = 18;
    data.config.attributeMethods[0].values = data.config.attributeMethods[0].values.map(v => v === 12 ? 18 : v);
    const valid = reconcileCharacter(invalid, data);
    assert.equal(validateCompletion(valid, data).valid, true);
    assert.equal(valid.stats.maxHp, invalid.stats.maxHp + 2);
});

test("ability requirements are rechecked and recover when base scores recover", () => {
    const saved = fixture(), data = structuredClone(catalogs);
    data.abilities.find(a => a.id === "fighter-parry").requirements = [{type: "attribute_min", attributeId: "dexterity", value: 16}];
    const invalid = reconcileCharacter(saved, data);
    assert.equal(invalid.abilities.reactions.some(a => a.id === "fighter-parry"), false);
    invalid.attributes.dexterity = 18;
    assert.ok(reconcileCharacter(invalid, data).abilities.reactions.some(a => a.id === "fighter-parry"));
});

test("perks depending on chosen abilities restore independently of iteration order", () => {
    const data = structuredClone(catalogs), saved = fixture();
    data.perks[0].requirements = [{type: "ability", id: "fighter-parry"}];
    const current = reconcileCharacter(saved, data);
    assert.equal(validateCompletion(current, data).valid, true);
    assert.ok(current.statModifiers.some(m => m.sources?.some(s => s.type === "perk")));
});

test("missing class and perk remain repairable and block final export", () => {
    const saved = fixture(), data = structuredClone(catalogs);
    data.classes = data.classes.filter(c => c.id !== saved.class.id);
    data.perks = [];
    const current = reconcileCharacter(saved, data);
    assert.equal(current.class.id, saved.class.id);
    assert.equal(current.perks[0].id, saved.perks[0].id);
    assert.equal(validateCompletion(current, data).valid, false);
    assert.ok(current.catalogNotices.length);
});

test("background inventory and equipment sources survive kit changes", () => {
    const saved = fixture();
    saved.background = catalogs.backgrounds.find(b => b.id === "apprentice");
    const current = reconcileCharacter(saved, catalogs);
    assert.ok(current.equipment.items.some(i => i.id === "notebook" && i.sources.some(s => s.type === "background")));
    assert.ok(current.equipment.items.some(i => i.id === "sword"));
});

test("returning to an earlier class restores archived choices", () => {
    const saved = fixture();
    saved.class = catalogs.classes.find(c => c.id === "wizard");
    const wizard = reconcileCharacter(saved, catalogs);
    assert.ok(wizard.recoveryChoices.some(c => c.id === "class:fighter:fighter-technique"));
    wizard.class = catalogs.classes.find(c => c.id === "fighter");
    const fighter = reconcileCharacter(wizard, catalogs);
    assert.deepEqual(fighter.pendingChoices.find(c => c.id === "class:fighter:fighter-technique").selection, ["fighter-parry"]);
});

test("unready content is data-driven and empty explicit pools are empty", () => {
    const saved = fixture();
    assert.ok(selectionProblem({...saved.class, creationStatus: "preview"}, saved, "class"));
    assert.ok(selectionProblem({...saved.class, baseHealth: null}, saved, "class"));
    assert.deepEqual(getChoiceOptions({optionsSource: "abilities", optionIds: []}, catalogs, saved), []);
});

test("artwork supports zero, one, two variants and legacy image", () => {
    assert.equal(artworkVariants({}).length, 0);
    assert.equal(artworkVariants({image: "old.webp"})[0][2], "old.webp");
    assert.equal(artworkVariants({images: {female: "female.webp"}}).length, 1);
    assert.equal(artworkVariants({image: "old.webp", images: {male: "m.webp", female: "f.webp"}}).length, 2);
    assert.equal(artworkVariants({image: "old.webp", images: {male: null, female: null}}).length, 1);
});

test("malformed imported form and selection data are rejected before use", () => {
    assert.throws(() => parseCharacterFile(JSON.stringify({schemaVersion: 5, name: {}})));
    assert.throws(() => parseCharacterFile(JSON.stringify({schemaVersion: 5, pendingChoices: [{id: "x", selection: "wrong"}]})));
    assert.throws(() => parseCharacterFile(JSON.stringify({schemaVersion: 5, abilities: {actions: {}}})));
});

test("removed legacy entries survive repeated saves and recover when a definition returns", () => {
    const saved = fixture(), data = structuredClone(catalogs);
    saved.spells.push("light");
    data.spells = data.spells.filter(s => s.id !== "light");
    const current = reconcileCharacter(reconcileCharacter(saved, data), data);
    assert.ok(current.recoveryEntries.some(r => r.field === "spells" && r.entry === "light"));
    assert.ok(reconcileCharacter(current, catalogs).spells.some(s => s.id === "light"));
});

test("changed attribute arrays require reassignment without erasing old scores", () => {
    const saved = fixture(), data = structuredClone(catalogs);
    data.config.attributeMethods[0].values = [16, 14, 13, 12, 10, 8];
    const current = reconcileCharacter(saved, data);
    assert.deepEqual(current.attributes, saved.attributes);
    assert.ok(validateCompletion(current, data).issues.some(i => i.stepId === "attributes"));
});

test("source-free legacy inventory does not double-apply current kit modifiers", () => {
    const saved = fixture(), expected = calculateCharacterStats(saved, catalogs).stats.armorClass;
    saved.equipment.items = saved.equipment.items.map(i => i.id);
    const restored = reconcileCharacter(saved, catalogs);
    assert.equal(restored.stats.armorClass, expected);
    assert.equal(reconcileCharacter(restored, catalogs).stats.armorClass, expected);
});
