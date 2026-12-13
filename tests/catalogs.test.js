import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {validateCatalogs} from "../js/dataValidator.js";

const dataUrl = new URL("../data/", import.meta.url);

async function readJson(path) {
    return JSON.parse(await readFile(new URL(path, dataUrl), "utf8"));
}

async function loadCatalogs() {
    const manifest = await readJson("manifest.json");
    const catalogs = {};
    await Promise.all(Object.entries(manifest.catalogs).map(async ([name, path]) => {
        catalogs[name] = await readJson(path);
    }));
    catalogs.config = await readJson(manifest.config);
    return catalogs;
}

test("manifest catalogs parse and their references are valid", async () => {
    const catalogs = await loadCatalogs();
    const result = validateCatalogs(catalogs);
    assert.deepEqual(result, {valid: true, issues: []});
});

test("all legacy classes and races are retained", async () => {
    const catalogs = await loadCatalogs();
    assert.equal(catalogs.classes.length, 14);
    assert.equal(catalogs.races.length, 12);
    assert.ok(catalogs.classes.some(item => item.id === "fighter"));
    assert.ok(catalogs.classes.some(item => item.id === "wizard"));
    assert.ok(catalogs.classes.some(item => item.id === "bard"));
    assert.ok(catalogs.classes.some(item => item.id === "warlock"));
});

test("validator reports duplicate identifiers, invalid types, and missing references", () => {
    const result = validateCatalogs({
        races: [{id: "human", abilityIds: ["missing"]}],
        classes: [],
        abilities: [{id: "a", type: "unknown", source: [{type: "race", id: "missing"}]}],
        skills: [{id: "test", attributeId: "missing"}, {id: "test", attributeId: "missing"}],
        attributes: [],
        config: {steps: [{id: "race"}, {id: "race", catalog: "missing"}]}
    });
    assert.equal(result.valid, false);
    assert.ok(result.issues.some(issue => issue.message.includes("Powielony identyfikator")));
    assert.ok(result.issues.some(issue => issue.message.includes("Nieprawidłowy typ")));
    assert.ok(result.issues.some(issue => issue.message.includes("Nie znaleziono")));
    assert.ok(result.issues.some(issue => issue.message.includes("Brak katalogu")));
});
