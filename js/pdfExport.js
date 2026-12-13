import {chosenBonus} from './background.js';
import {calculateCharacterStats} from "./statCalculator.js";
import {validateCompletion} from "./completion.js";
import {ABILITY_CATEGORIES} from "./abilities.js";
import {remainingResource} from "./classPlay.js";

const idOf = value => typeof value === "string" ? value : value?.id;
const signed = value => Number.isFinite(value) ? `${value >= 0 ? "+" : ""}${value}` : "—";
const shown = value => value ?? "—";
const present = value => value !== null && value !== undefined && value !== "";
const rechargeLabels = {per_session: "Co sesję", per_combat: "Co walkę", long_rest: "Po długim odpoczynku", short_rest: "Po krótkim odpoczynku"};

// Only presentation fields are printed: sources, IDs and mechanics internals never leak.
function valueText(value, resources = []) {
    if (!present(value)) return "";
    if (typeof value !== "object") return String(value);
    if (Array.isArray(value)) return value.map(v => valueText(v, resources)).filter(Boolean).join(", ");
    const resource = resources.find(r => r.id === value.resourceId)?.name;
    return [value.label ?? value.name, value.amount ?? value.value ?? value.maximum, resource,
        value.dice, value.type, value.unit, value.description].filter(present).join(" ");
}

export function detailLines(item, resources = []) {
    const fields = [["resourceCost", "Koszt"], ["uses", "Limit użyć"], ["damage", "Obrażenia"],
        ["healing", "Leczenie"], ["range", "Zasięg"], ["duration", "Czas trwania"],
        ["castingTime", "Czas rzucania"], ["components", "Składniki"],
        ["target", "Cel"], ["area", "Obszar"], ["armorValue", "Pancerz"], ["properties", "Właściwości"]];
    const lines = fields.map(([key, label]) => {
        const text = valueText(item[key], resources);
        return text ? `${label}: ${text}` : "";
    }).filter(Boolean);
    if (item.recharge) lines.push(`Odzyskiwanie: ${rechargeLabels[item.recharge] ?? item.rechargeLabel ?? "Według opisu zdolności"}`);
    if(item.concentration)lines.push('Wymaga koncentracji — tylko jedno takie zaklęcie naraz.');
    if(item.ritual)lines.push('Rytuał: dodatkowe 10 minut, bez komórki.');
    return lines;
}

export function pdfFilename(name, draft = false) {
    const safe = String(name || "Bez-imienia").normalize("NFC").replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").replace(/[. ]+$/g, "").trim().slice(0, 100) || "Bez-imienia";
    return `DnD-Lite-${safe}${draft ? "-robocza" : ""}.pdf`;
}

const tableLayout = {
    hLineWidth: () => 0.4, vLineWidth: () => 0.4,
    hLineColor: () => "#c5c5c0", vLineColor: () => "#c5c5c0",
    paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 3, paddingBottom: () => 3
};
const heading = text => ({text, style: "section", headlineLevel: 1});
const paragraph = text => ({text, margin: [0, 0, 0, 4]});
const tracking = maximum => Number.isInteger(maximum) && maximum > 0 && maximum <= 12
    ? `Wykorzystano: ${"[  ] ".repeat(maximum)}` : "Wykorzystano: __________";

function categorySymbol(type) {
    const paths = {
        main_action: '<circle cx="10" cy="10" r="7" fill="#387044"/>',
        bonus_action: '<path d="M10 2 L18 17 L2 17 Z" fill="#9a7625"/>',
        reaction: '<path d="M10 1 L19 10 L10 19 L1 10 Z" fill="#366a98"/>',
        passive: '<path d="M6 6 C-2 6 -2 14 6 14 C10 14 10 6 14 6 C22 6 22 14 14 14 C10 14 10 6 6 6" fill="none" stroke="#76538c" stroke-width="2"/>'
    };
    return {svg: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">${paths[type]}</svg>`, width: 14};
}

export function buildPdfDefinition(character, catalogs, {draft = false} = {}) {
    const report = validateCompletion(character, catalogs);
    if (!report.valid && !draft) {
        const error = new Error("Uzupełnij wymagane wybory przed pobraniem finalnej karty.");
        error.issues = report.issues;
        throw error;
    }
    const computed = calculateCharacterStats(character, catalogs);
    const name = character.name?.trim() || "Bez imienia";
    const lookup = (catalog, value) => (catalogs[catalog] ?? []).find(item => item.id === idOf(value));
    const selected = (catalog, values) => [...new Set((values ?? []).map(idOf))].map(id => lookup(catalog, id)).filter(Boolean);
    const resources = computed.resources;
    const content = [
        {text: "BOHATER", style: "eyebrow"},
        {text: name, style: "name"},
        paragraph(`${lookup("races", character.race)?.name ?? "Rasa: —"}  /  ${lookup("classes", character.class)?.name ?? "Klasa: —"}${catalogs.config?.progressionEnabled===false?'':`  /  Poziom ${shown(character.level)}`}`),
        paragraph(`Pochodzenie: ${lookup("backgrounds", character.background)?.name ?? "—"}${character.identity?.playerName ? `  •  Gracz: ${character.identity.playerName}` : ""}`)
    ];
    const specialization=selected('abilities',Object.values(character.abilities??{}).flat()).find(a=>a.role==='specialization');
    if(specialization)content.push(paragraph(`Specjalizacja: ${specialization.name}`));
    if(character.class?.rulesVersion){
        content.push(paragraph(`Wzór zdrowia: ${character.class.baseHealth} + ${character.class.healthAttributeMultiplier} × modyfikator Kondycji.`));
        content.push(paragraph('Rzuty obronne: '+(catalogs.attributes??[]).map(a=>`${a.name} ${signed(computed.savingThrows[a.id])}`).join('; ')));
        if(character.class.equipmentProficiencies)content.push(paragraph('Biegłości w wyposażeniu: '+character.class.equipmentProficiencies));
        if(character.playState?.armorMode)content.push(paragraph('Tryb pancerza: '+(character.playState.armorMode==='representative'?'reprezentacyjny':'bojowy')));
        if(character.playState?.mixtures){
            const recipes=selected('abilities',Object.values(character.abilities??{}).flat()).flatMap(a=>a.recipes??[]);
            for(const recipe of recipes)if(character.playState.mixtures[recipe.id])content.push(paragraph(`Mikstura ${recipe.name}: ${character.playState.mixtures[recipe.id]} szt. — ${recipe.description}`));
        }
        content.push(paragraph(`Aktualne HP: ${shown(character.playState?.currentHp??computed.stats.maxHp)}; tymczasowe HP: ${character.playState?.temporaryHp??0}.`));
        const form=computed.forms.find(f=>f.id===character.playState?.activeFormId);
        if(form)content.push(paragraph(`Aktualna forma: ${form.name}. Własne zdrowie pozostaje zachowane.`));
        for(const pet of computed.companions)content.push(paragraph(`${pet.name}: HP ${character.playState?.companions?.[pet.id]?.hp??pet.maxHp}/${pet.maxHp}, KP ${pet.armorClass}, ruch ${pet.speed} m. ${character.playState?.companions?.[pet.id]?.compact?'Tryb kompaktowy — bez ataku.':`Atak ${pet.attack}, obrażenia ${pet.damage}.`}`));
    }
    if (draft) content.push({text: "KARTA ROBOCZA - niekompletna postać", bold: true, margin: [0, 5, 0, 4]},
        ...report.issues.map(issue => paragraph(issue.message)));
    content.push(heading("Zdrowie i obrona"));
    const s = computed.stats;
    if(computed.initiativeAdvantage)content.push(paragraph('Inicjatywa: przewaga (2k20, wyższy wynik, o ile nie znosi jej utrudnienie).'));
    for(const dc of computed.difficultyClasses)content.push(paragraph(`${dc.name} — ${dc.label}: ${shown(dc.value)}.`));
    if(!computed.spellcasting && character.playState?.concentration?.racial)content.push(paragraph('Koncentracja: '+lookup('spells',character.playState.concentration.spellId)?.name));
    if(computed.spellcasting){
        const c=computed.spellcasting,s=c.concentration;
        content.push(paragraph(`Magia — atak zaklęciem: ${signed(c.attackBonus)}; trudność obrony: ${shown(c.saveDc)}.`));
        content.push(paragraph(s?`Koncentracja: ${(catalogs.spells.find(x=>x.id===s.spellId)??catalogs.abilities.find(x=>x.id===s.abilityId))?.name??'efekt'}${s.target?' — '+s.target:''}. Czas i zakończenie efektu rozlicz z MG.`:'Koncentracja: brak.'));
        if(c.innateActive)content.push(paragraph('Wrodzona magia aktywna: ułatwienie ataków zaklęciami; +1 do trudności obrony uwzględniono. Czas: 1 minuta.'));
        if(c.pactSlotLevel)content.push(paragraph(`Magia paktu: wszystkie zaklęcia z komórki ${c.pactSlotLevel}. kręgu, także zaklęcia 1. kręgu.`));
        if(s?.castLevel)content.push(paragraph(`Koncentracja — krąg użytej komórki: ${s.castLevel}. Zastosuj odpowiednie wzmocnienie i czas z opisu zaklęcia.`));
        if(c.armorBlocked||c.formBlocked)content.push(paragraph('Rzucanie nowych zaklęć zablokowane przez pancerz lub zwierzęcą formę.'));
        if(c.mark)content.push(paragraph(`Znak łowcy: ${c.markDice} od mocy przy Twoim trafieniu oznaczonego celu rzutem ataku; premia warunkowa.`));
    }
    if(computed.monk.martial){
        content.push(paragraph('Sztuki walki: '+(computed.monk.enabled?'aktywne':'wyłączone — pancerz, tarcza lub używana broń spoza broni mnicha')+'.'));
        if(computed.monk.element)content.push(paragraph(`Wzmocnienie żywiołem: ${computed.monk.element.name} — ${computed.monk.elementActive?'AKTYWNE (maks. 1 minuta czasu w grze)':'nieaktywne'}.`));
        const dex=computed.attributes.dexterity?.modifier;if(Number.isFinite(dex)&&computed.monk.deflect)content.push(paragraph(`Odparcie: 1k10 ${signed(dex+computed.monk.deflect.levelBonus)} redukcji obrażeń; przekierowanie: ${computed.monk.deflect.dice} ${signed(dex)} obrażeń po nieudanej obronie na Zręczność. Koszt przekierowania: 1 Ki, tylko po redukcji do zera.`));
    }
    const stats = [`Zdrowie maks.: ${shown(s.maxHp)}    Aktualne: __________`, `Klasa pancerza: ${shown(s.armorClass)}`,
        `Inicjatywa: ${signed(s.initiative)}`, `Prędkość ruchu: ${shown(s.speed)}`];
    if (s.maxMana !== null) stats.push(`Mana maks.: ${s.maxMana}    Aktualna: __________`);
    const statRows = [];
    for (let i = 0; i < stats.length; i += 2) {
        statRows.push(i + 1 < stats.length
            ? [{text: stats[i]}, {text: stats[i + 1]}]
            : [{text: stats[i], colSpan: 2}, {}]);
    }
    content.push({table: {widths: ["*", "*"], body: statRows}, layout: tableLayout});
    if(computed.rage.rule){
        content.push(heading('Szał — stan gry'),paragraph(computed.rage.active?'AKTYWNY: odporność na obuchowe, kłute i cięte; przewaga testów i rzutów obronnych na Siłę. +2 w podanych obrażeniach ataków używających Siły.':'NIEAKTYWNY: premie Szału nie są doliczone.'),
            paragraph('Można rozpocząć także podczas eksploracji (free roam). Maks. 10 minut czasu w grze. W turach: koniec po turze bez ataku; także po utracie zdolności działania lub założeniu ciężkiego pancerza.'));
        if(computed.rage.active&&character.playState?.rageUseStrength)content.push(paragraph('Pierwotna siła aktywna: Akrobatyka, Zastraszanie, Percepcja, Skradanie i Sztuka przetrwania używają Siły. Ataki finezyjne używają Siły.'));
    }
    if (resources.length) {
        content.push(heading("Zasoby klasowe"));
        resources.forEach(resource => {
            const original = character.resources.find(r => r.id === resource.id) ?? {};
            content.push(paragraph(`${resource.name || "Zasób"}: maks. ${shown(resource.maximum)}    Aktualnie: __________`),
                paragraph(tracking(resource.maximum)), ...detailLines({recharge: original.recharge, rechargeLabel: original.rechargeLabel}).map(paragraph));
            if(character.class?.rulesVersion)content.push(paragraph(`Pozostało: ${shown(remainingResource(character,resource))}. Krótki odpoczynek: ${resource.shortRestRecovery==='all'?'cała pula':resource.shortRestRecovery?`+${resource.shortRestRecovery}`:'bez odnowienia'}.`));
        });
    }
    if(computed.attacks.length){
        content.push(heading('Ataki'));
        content.push(paragraph('Rzuć 1k20 i dodaj premię ataku. Domyślnie korzystniejsza dozwolona cecha; w Szale możliwy wybór Siły. Poniższe opcje nie przyznają dodatkowych ataków.'));
        for(const a of computed.attacks)content.push(paragraph(`${a.name}: atak ${signed(a.attackBonus)}; obrażenia ${a.damage}${a.range?`; zasięg ${a.range} m`:''}. ${a.notes}`));
    }
    content.push({columns: [
        {width: "*", stack: [heading("Atrybuty"), {table: {headerRows: 1, widths: ["*", 40, 50], body: [
            [{text: "Atrybut", bold: true}, "Wartość", {text: "Modyfikator", bold: true}],
            ...(catalogs.attributes ?? []).map(a => [a.name, String(shown(computed.attributes[a.id]?.score)), {text: signed(computed.attributes[a.id]?.modifier), bold: true}])
        ]}, layout: tableLayout}]},
        {width: "*", stack: [heading("Umiejętności"), {table: {headerRows: 1, widths: ["*", 38, 35], body: [
            [{text: "Umiejętność", bold: true}, "Biegłość", {text: "Premia", bold: true}],
            ...(catalogs.skills ?? []).map(skill => [skill.name, (character.skills ?? []).some(a => idOf(a) === skill.id) ? "Tak" : "—", {text: signed(computed.skills[skill.id]), bold: true}])
        ]}, layout: tableLayout}]}
    ], columnGap: 14});    content.push(heading("Wyposażenie"));
    const equipment = selected("equipment", character.equipment?.items);
    if(character.loadout)content.push(paragraph(`Noszony pancerz: ${lookup('equipment',character.loadout.armorId)?.name??'brak'}; tarcza: ${lookup('equipment',character.loadout.shieldId)?.name??'brak'}.`));
    if (!equipment.length) content.push(paragraph("Brak wybranego wyposażenia."));
    equipment.forEach(item => content.push({text: item.name, bold: true, margin: [0, 4, 0, 2], headlineLevel: 2},
        ...[item.description, ...detailLines(item, resources)].filter(Boolean).map(paragraph)));
    const boosts=chosenBonus(character);
    if(boosts)content.push(paragraph('Premie z pochodzenia: '+Object.entries(boosts).map(([id,n])=>lookup('attributes',id).name+' +'+n).join(', ')));
    const perks = selected("perks", character.perks);
    if (perks.length) content.push(heading("Talenty"), ...perks.map(p => paragraph(`${p.name}: ${p.description || ""}`)));
    content.push({unbreakable: true, stack: [heading("Notatki"), {canvas: [0, 16, 32].map(y => ({type: "line", x1: 0, x2: 515, y1: y, y2: y, lineWidth: 0.4, lineColor: "#bbb"})), margin: [0, 8, 0, 0]}]});

    content.push({text: "ZDOLNOŚCI I ZAKLĘCIA", style: "eyebrow", pageBreak: "before"});
    const abilities = selected("abilities", Object.values(character.abilities ?? {}).flat());
    if (computed.ancestry.lines.length) content.push(heading('Cechy rasowe'), ...computed.ancestry.lines.map(line=>paragraph(line)));
    if(computed.originMagic.spells.length)content.push(heading('Magia pochodzenia'),...computed.originMagic.lines.map(line=>paragraph(line)));
    const spells = selected("spells", [...(character.spells ?? []), ...computed.ancestry.spells,...computed.originMagic.spells]);
    const seen = new Set();
    const entries = [...abilities, ...spells].filter(item => {if (seen.has(item.id)) return false; seen.add(item.id); return true;});
    const pendingSpells=spells.filter(s=>s.creationStatus==='preview');
    if(pendingSpells.length)content.push(heading('Zaklęcia — parametry do ustalenia'),...pendingSpells.map(s=>paragraph(`${s.name}: ${s.description}`)));
    ABILITY_CATEGORIES.forEach(category => {
        content.push({columns: [{...categorySymbol(category.type), width: 20}, {text: category.title, style: "section", margin: [0, 0, 0, 0]}], columnGap: 6, margin: [0, 12, 0, 6], headlineLevel: 1});
        const items = entries.filter(item => !pendingSpells.some(s=>s.id===item.id) && (item.abilityType ?? item.type ?? "passive") === category.type);
        if (!items.length) content.push(paragraph("Brak przypisanych zdolności."));
        items.forEach(item => {
            content.push({text: item.name, bold: true, fontSize: 11, margin: [0, 7, 0, 3], headlineLevel: 2},
                paragraph(item.description || item.shortDescription || "Opis w przygotowaniu."),
                ...detailLines(item, resources).map(paragraph));
            if (present(item.uses)) content.push(paragraph(tracking(typeof item.uses === "number" ? item.uses : item.uses.maximum)));
        });
    });
    const identityLabels = {age: "Wiek", gender: "Płeć", appearance: "Wygląd", personality: "Osobowość", backstory: "Historia", notes: "Notatki bohatera"};
    const identity = Object.entries(identityLabels).filter(([key]) => present(character.identity?.[key]));
    if(character.playState?.notes)content.push(heading('Notatki z gry'),paragraph(character.playState.notes));
    if (identity.length) content.push(heading("Opowieść bohatera"), ...identity.map(([key, label]) => paragraph(`${label}: ${character.identity[key]}`)));
    if(computed.monk.martial||computed.spellcasting||computed.ancestry.spells.length||computed.originMagic.spells.length)content.push({text:'This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. Polskie opracowanie z autorskimi zmianami DnD-Lite.',fontSize:8,color:'#555',margin:[0,12,0,0]});
    return {
        pageSize: "A4", pageMargins: [40, Math.max(48, 30 + Math.ceil((name.length + 45) / 100) * 10), 40, 42],
        info: {title: `DnD-Lite - ${name}`, author: "DnD-Lite", subject: "Karta postaci", creator: "DnD-Lite 0.12.0"},
        defaultStyle: {font: "Roboto", fontSize: 9, lineHeight: 1.15, color: "#20231f"},
        styles: {name: {fontSize: 23, bold: true, margin: [0, 3, 0, 8]}, eyebrow: {fontSize: 11, bold: true, characterSpacing: 1.6}, section: {fontSize: 12, bold: true, margin: [0, 10, 0, 5]}},
        // Full names also appear in flowing body text; running heads wrap above the body.
        header: () => ({text: `DnD-Lite  /  ${name}${draft ? "  /  KARTA ROBOCZA" : ""}`, margin: [40, 19, 40, 0], fontSize: 8, color: "#555"}),
        footer: (page, count) => ({columns: [{text: "DnD-Lite 0.12.0 • Zasady robocze", width: "*"}, {text: `${page} / ${count}`, alignment: "right", width: 60}], margin: [40, 14, 40, 0], fontSize: 8, color: "#555"}),
        // Reserve room for a heading and at least two lines of its description.
        // A node may be reported on a page even if its first text line moved on.
        pageBreakBefore: (node, following) => Boolean(node.headlineLevel &&
            (following.length === 0 || node.startPosition?.top > 735)),
        content
    };
}

let libraryPromise;
function loadScript(relativePath) {
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = new URL(relativePath, import.meta.url).href;
        script.onload = resolve;
        script.onerror = () => {script.remove(); reject(new Error("Nie udało się wczytać lokalnej biblioteki PDF. Spróbuj ponownie."));};
        document.head.appendChild(script);
    });
}

async function loadPdfLibrary() {
    libraryPromise ??= (async () => {
        await loadScript("../assets/vendor/pdfmake/pdfmake.min.js");
        await loadScript("../assets/vendor/pdfmake/vfs_fonts.js");
        return globalThis.pdfMake;
    })().catch(error => {libraryPromise = null; throw error;});
    return libraryPromise;
}

export async function generateCharacterPdf(character, catalogs, options = {}) {
    // Capture data before asynchronous loading; never change the live model.
    const definition = buildPdfDefinition(character, catalogs, options);
    const library = await loadPdfLibrary();
    return new Promise((resolve, reject) => {
        try {
            // Fonts are already in local VFS: the synchronous stream API lets us
            // handle both layout exceptions and stream errors (0.2 callback APIs
            // otherwise discard asynchronous rendering rejections).
            const stream = library.createPdf(definition).getStream();
            const chunks = [];
            stream.on("data", chunk => chunks.push(new Uint8Array(chunk)));
            stream.on("error", reject);
            stream.on("end", () => resolve(new Blob(chunks, {type: "application/pdf"})));
            stream.end();
        } catch (error) { reject(error); }
    });
}

export function downloadPdfBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Keep the URL alive while mobile browsers start their download/share flow.
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

