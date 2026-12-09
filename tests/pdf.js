import {readCatalogs} from "../js/dataLoader.js";
import {generateCharacterPdf, buildPdfDefinition, detailLines, pdfFilename, downloadPdfBlob} from "../js/pdfExport.js";
import {validateCompletion} from "../js/completion.js";
import {calculateCharacterStats} from "../js/statCalculator.js";
import {createCharacter} from "../js/character.js";
import {pdfFixture} from "./pdfFixtures.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = "./vendor/pdfjs/pdf.worker.min.js";
const loaded = await readCatalogs("./fixtures/v0.8/manifest.json");
const catalogs = {...loaded.catalogs, config: loaded.config};
const results = [];
export const artifacts = [];
// Test harness only; the app itself exports no test globals.
window.pdfTestArtifacts = artifacts;
window.pdfTestResults = results;
const assert = (ok, message) => {if (!ok) throw new Error(message);};
const flatText = definition => JSON.stringify(definition.content);
async function run(name, callback) {
    try { await callback(); results.push({name, passed: true}); }
    catch (error) { results.push({name, passed: false, error: error.message}); }
    const row = document.createElement("li");
    const result = results.at(-1);
    row.textContent = `${result.passed ? "OK" : "BŁĄD"} · ${name}${result.error ? `: ${result.error}` : ""}`;
    if (!result.passed) row.className = "fail";
    document.getElementById("results").appendChild(row);
}

async function inspect(label, character, data = catalogs, options = {}) {
    const before = JSON.stringify(character);
    const blob = await generateCharacterPdf(character, data, options);
    assert(before === JSON.stringify(character), "Eksport zmienił model postaci");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    assert(new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-", "Brak nagłówka PDF");
    const pdf = await pdfjsLib.getDocument({data: bytes}).promise;
    const texts = [];
    for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n);
        const view = page.getViewport({scale: 1});
        assert(Math.abs(view.width - 595.28) < 1 && Math.abs(view.height - 841.89) < 1, "Format nie jest A4");
        const text = await page.getTextContent();
        const items = text.items.filter(i => i.str?.trim());
        const joined = text.items.map(i => i.str).join(" ").replace(/\s+/g, " ");
        texts.push(joined);
        assert(!joined.includes("\u0000"), "Brakujący glif czcionki");
        assert(joined.includes(character.name || "Bez imienia"), `Brak imienia na stronie ${n}`);
        assert(new RegExp(`${n}\\s*/\\s*${pdf.numPages}`).test(joined), `Brak numeracji strony ${n}`);
        for (const item of items) {
            const x = item.transform[4], y = item.transform[5];
            assert(x >= 35 && x + item.width <= view.width - 35 && y >= 20 && y + item.height <= view.height - 10,
                `Tekst poza obszarem strony ${n}: ${item.str}`);
        }
        // Compare glyph-run rectangles, allowing font metric rounding at adjacent words.
        for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
            const i = items[a], j = items[b];
            const dx = Math.min(i.transform[4] + i.width, j.transform[4] + j.width) - Math.max(i.transform[4], j.transform[4]);
            const dy = Math.min(i.transform[5] + i.height * .8, j.transform[5] + j.height * .8) - Math.max(i.transform[5], j.transform[5]);
            assert(!(dx > 1 && dy > 1), `Nakładanie tekstu na stronie ${n}: ${i.str} / ${j.str}`);
        }
    }
    const artifact = {label, blob, pdf, texts, character};
    artifacts.push(artifact);
    const option = document.createElement("option");
    option.value = artifacts.length - 1;
    option.textContent = `${label} (${pdf.numPages} str.)`;
    document.getElementById("preview").appendChild(option);
    const button = document.createElement("button");
    button.textContent = `Pobierz: ${label}`;
    button.onclick = () => downloadPdfBlob(blob, pdfFilename(`${label}-${character.name}`, options.draft));
    document.getElementById("downloads").appendChild(button);
    return artifact;
}

for (const classId of ["fighter", "wizard", "bard", "warlock"]) {
    await run(`Pełna karta: ${classId}, A4, 2 strony, polskie znaki i granice tekstu`, async () => {
        const model = pdfFixture(classId, catalogs);
        assert(validateCompletion(model, catalogs).valid, "Fixture jest niekompletna");
        const artifact = await inspect(classId, model);
        assert(artifact.pdf.numPages === 2, `Oczekiwano 2 stron, otrzymano ${artifact.pdf.numPages}`);
        const text = artifact.texts.join(" ");
        assert(text.includes("ĄĆĘŁŃÓŚŹŻ ąćęłńóśźż"), "Nie zachowano polskich znaków");
        assert(!text.includes("Mana maks."), "Dodano manę nieprzewidzianą w katalogu");
        const stats = calculateCharacterStats(model, catalogs);
        assert(text.includes(`Zdrowie maks.: ${stats.stats.maxHp}`), "Statystyki różnią się od centralnego kalkulatora");
        if (classId === "warlock") assert(text.includes("Skupienie paktu") && text.includes("Po długim odpoczynku"), "Brak zasobu lub regeneracji");
    });
}

await run("Mana, wszystkie źródła, deduplikacja, limity i parametry", async () => {
    const data = structuredClone(catalogs), model = pdfFixture("wizard", data);
    model.class.baseMana = 7; // Synthetic fixture: production game rules remain unchanged.
    const ability = data.abilities.find(a => a.id === "human-determination");
    ability.resourceCost = {amount: 2, resourceId: "pact-focus"};
    ability.damage = {dice: "2k6", type: "ogień"};
    ability.healing = "1k4"; ability.range = "18 m";
    model.resources.push({id: "pact-focus", name: "Skupienie paktu", maximum: 3});
    model.abilities.passives.push(...["race", "class", "background", "perk", "equipment"].map(type => ({id: ability.id, sources: [{type, id: "test"}]})));
    const result = await inspect("mana-i-źródła", model, data);
    assert(result.pdf.numPages === 2, "Typowa karta z maną i zasobem powinna mieć dwie strony");
    const text = result.texts.join(" ");
    assert(text.includes("Mana maks.: 7") && text.includes("Aktualna:"), "Brak many");
    assert(text.split("Determinacja").length === 2, "Zdolność jest zdublowana");
    assert(text.includes("2 Skupienie paktu") && text.includes("Co sesję") && text.includes("Wykorzystano:"), "Brak kosztu, regeneracji lub pól użyć");
    assert(!text.includes("pact-focus") && !text.includes("human-determination"), "Wyciek identyfikatorów");
});

await run("Niekompletna postać: lista braków, blokada PDF i karta robocza", async () => {
    const model = createCharacter();
    const report = validateCompletion(model, catalogs);
    assert(!report.valid && report.issues.some(i => i.stepId === "identity"), "Brak wskazania etapu");
    let blocked = false;
    try {buildPdfDefinition(model, catalogs);} catch (e) {blocked = Boolean(e.issues?.length);}
    assert(blocked, "Eksport finalny nie został zablokowany");
    const result = await inspect("niekompletna-robocza", model, catalogs, {draft: true});
    assert(result.texts.every(t => t.includes("KARTA ROBOCZA")), "Brak oznaczenia roboczego");
    const full = pdfFixture("fighter", catalogs);
    full.pendingChoices[0].selection = [];
    full.pendingChoices[0].status = "resolved";
    assert(!validateCompletion(full, catalogs).valid, "Zaufano nieaktualnemu statusowi wyboru");
});

await run("Długie nazwy, opisy i rozbudowane katalogi: dodatkowe strony bez ucięcia", async () => {
    const data = structuredClone(catalogs), model = pdfFixture("warlock", data);
    model.name = "Żółć " + "Długie Nazwisko ".repeat(12).trim();
    for (let i = 0; i < 24; i++) {
        const spell = {id: `test-spell-${i}`, name: `Zaklęcie próby ${i}`, abilityType: "main_action", description: `Opis zaklęcia ${i}. ` + "Długi opis z polskimi znakami: żółć, źdźbło, łęgi. ".repeat(i === 0 ? 240 : 8) + `KONIEC OPISU ${i}`};
        data.spells.push(spell); model.spells.push({id: spell.id});
        const item = {id: `test-item-${i}`, name: `Przedmiot o bardzo długiej nazwie ${i} ` + "źdźbło ".repeat(15), description: `Opis przedmiotu ${i}. ` + "Właściwość. ".repeat(10)};
        data.equipment.push(item); model.equipment.items.push({id: item.id});
        data.skills.push({id: `test-skill-${i}`, name: `Umiejętność testowa ${i}`, attributeId: "wisdom"});
        model.resources.push({id: `test-resource-${i}`, name: `Zasób testowy ${i}`, maximum: i});
    }
    const result = await inspect("obszerny", model, data);
    assert(result.pdf.numPages > 4, "Nie dodano stron");
    const text = result.texts.join(" ");
    for (let i = 0; i < 24; i++) assert(text.includes(`KONIEC OPISU ${i}`), `Ucięty opis ${i}`);
    assert(text.includes("Zasób testowy 23") && text.includes("Umiejętność testowa 23"), "Ucięty katalog");
});

await run("Nazwy plików i puste opcjonalne pola", () => {
    assert(pdfFilename('Mira/Żółć:*') === "DnD-Lite-Mira-Żółć--.pdf", "Nazwa pliku nie została oczyszczona");
    assert(detailLines({resourceCost: null, uses: null, properties: [], recharge: null}).length === 0, "Puste pola techniczne");
    const model = pdfFixture("fighter", catalogs);
    const text = flatText(buildPdfDefinition(model, catalogs));
    assert(!text.includes("undefined") && !text.includes("[object Object]"), "Błędne formatowanie");
});

async function preview() {
    const artifact = artifacts[Number(document.getElementById("preview").value)];
    const container = document.getElementById("pages");
    container.replaceChildren();
    if (!artifact) return;
    for (let n = 1; n <= artifact.pdf.numPages; n++) {
        const p = await artifact.pdf.getPage(n), v = p.getViewport({scale: 1.25});
        const canvas = document.createElement("canvas");
        canvas.width = v.width; canvas.height = v.height;
        canvas.dataset.page = n;
        container.appendChild(canvas);
        await p.render({canvasContext: canvas.getContext("2d"), viewport: v}).promise;
    }
}
document.getElementById("preview").onchange = preview;
document.getElementById("status").textContent = `${results.filter(r => r.passed).length}/${results.length} testów PDF zaliczonych.`;
window.pdfTestsDone = true;
await preview();
