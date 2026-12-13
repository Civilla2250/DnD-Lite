import {createCharacter} from "./character.js";

export const CURRENT_SCHEMA_VERSION = 5;
export const DEFAULT_STORAGE_KEY = "dnd-lite-character-v5";

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

export function validateCharacterData(value) {
    const issues = [];

    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return {valid: false, issues: ["Dane postaci muszą być obiektem JSON."]};
    }
    if (!Number.isInteger(value.schemaVersion)) {
        issues.push("Brak poprawnej wersji schematu.");
    }
    if (value.schemaVersion > CURRENT_SCHEMA_VERSION) {
        issues.push("Plik pochodzi z nowszej wersji kreatora.");
    }
    if (value.abilities !== undefined && (!value.abilities || typeof value.abilities !== "object" || Array.isArray(value.abilities))) {
        issues.push("Pole abilities musi być obiektem.");
    }
    ["skills", "spells", "expertise", "statModifiers", "pendingChoices"].forEach(field => {
        if (value[field] !== undefined && !Array.isArray(value[field])) {
            issues.push(`Pole ${field} musi być tablicą.`);
        }
    });
    if (value.attributes !== undefined && (!value.attributes || typeof value.attributes !== "object" || Array.isArray(value.attributes))) {
        issues.push("Pole attributes musi być obiektem.");
    }

    if (value.name !== undefined && typeof value.name !== "string") issues.push("Imię postaci musi być tekstem.");
    if(value.playState!==undefined){
        const p=value.playState;
        if(!p||typeof p!=="object"||Array.isArray(p))issues.push("Nieprawidłowy stan gry.");
        else {
            for(const key of ['rageActive','rageUseStrength','monkNonMonkWeapon','innateMagicActive'])if(p[key]!==undefined&&typeof p[key]!=='boolean')issues.push('Nieprawidłowy przełącznik stanu gry.');
            if(p.createdSpellSlots!==undefined&&(!p.createdSpellSlots||typeof p.createdSpellSlots!=='object'||Array.isArray(p.createdSpellSlots)||Object.entries(p.createdSpellSlots).some(([id,n])=>!['spell-slots-1','spell-slots-2'].includes(id)||!Number.isSafeInteger(n)||n<0)))issues.push('Nieprawidłowe dodatkowe komórki zaklęć.');
            if(p.concentration?.abilityId!==undefined&&typeof p.concentration.abilityId!=='string')issues.push('Nieprawidłowa zdolność koncentracji.');
            if(p.concentration?.originMagic!==undefined&&typeof p.concentration.originMagic!=='boolean')issues.push('Nieprawidłowa koncentracja talentu.');
            if(p.concentration?.racial!==undefined&&typeof p.concentration.racial!=='boolean')issues.push('Nieprawidłowa koncentracja rasowa.');
            if(p.concentration?.improvised!==undefined&&typeof p.concentration.improvised!=='boolean')issues.push('Nieprawidłowa Improwizacja koncentracji.');
            if(p.concentration?.castLevel!==undefined&&(!Number.isInteger(p.concentration.castLevel)||p.concentration.castLevel<0||p.concentration.castLevel>9))issues.push('Nieprawidłowy krąg koncentracji.');
            if(p.activeMonkElementId!=null&&typeof p.activeMonkElementId!=='string')issues.push('Nieprawidłowy aktywny żywioł.');
            if(p.concentration!=null&&(!p.concentration||typeof p.concentration!=='object'||Array.isArray(p.concentration)||['spellId','target','ownerClassId'].some(k=>typeof p.concentration[k]!=='string')))issues.push('Nieprawidłowy zapis koncentracji.');
            if(p.temporaryHpSource!==undefined&&!['rage','other'].includes(p.temporaryHpSource))issues.push('Nieprawidłowe źródło tymczasowego zdrowia.');
            for(const key of ["resources","companions"])if(p[key]!==undefined&&(!p[key]||typeof p[key]!=="object"||Array.isArray(p[key])))issues.push("Nieprawidłowe liczniki gry.");
            if(p.resources&&Object.values(p.resources).some(v=>!Number.isFinite(v)||v<0))issues.push("Nieprawidłowy licznik zasobu.");
            for(const key of ["currentHp","temporaryHp"])if(p[key]!=null&&(!Number.isFinite(p[key])||p[key]<0))issues.push("Nieprawidłowe zdrowie.");
            if(p.activeFormId!=null&&typeof p.activeFormId!=="string")issues.push("Nieprawidłowa forma.");
            if(p.notes!==undefined&&typeof p.notes!=="string")issues.push("Notatki gry muszą być tekstem.");
            if(p.armorMode!==undefined&&!['combat','representative'].includes(p.armorMode))issues.push("Nieprawidłowy tryb pancerza.");
            if(p.mixtures!==undefined&&(!p.mixtures||typeof p.mixtures!=="object"||Array.isArray(p.mixtures)||Object.values(p.mixtures).some(v=>!Number.isInteger(v)||v<0)))issues.push("Nieprawidłowe liczniki mikstur.");
            if(p.companions&&Object.values(p.companions).some(v=>!v||!Number.isFinite(v.hp)||v.hp<0||typeof v.compact!=="boolean"))issues.push("Nieprawidłowy stan towarzysza.");
        }
    }
    if(value.loadout!==undefined&&(!value.loadout||typeof value.loadout!=="object"||Array.isArray(value.loadout)||Object.values(value.loadout).some(v=>v!==null&&typeof v!=="string")))issues.push("Nieprawidłowy noszony ekwipunek.");
    if (value.identity !== undefined && (!value.identity || typeof value.identity !== "object" || Array.isArray(value.identity))) issues.push("Tożsamość musi być obiektem.");
    for (const field of ["race", "class", "background", "perk"]) {
        if (value[field] != null && (typeof value[field] !== "object" || typeof value[field].id !== "string")) issues.push(`Nieprawidłowy wybór: ${field}.`);
    }
    for (const field of ["perks", "resources", "choiceSelections", "recoveryChoices", "recoveryEntries"]) {
        if (value[field] !== undefined && !Array.isArray(value[field])) issues.push(`Pole ${field} musi być listą.`);
    }
    if (value.abilities && typeof value.abilities === "object" && Object.values(value.abilities).some(list => !Array.isArray(list))) issues.push("Kategorie zdolności muszą być listami.");
    if (Array.isArray(value.pendingChoices) && value.pendingChoices.some(c => !c || typeof c.id !== "string" ||
        (c.selection != null && (!Array.isArray(c.selection) || c.selection.some(id => typeof id !== "string"))))) issues.push("Nieprawidłowa lista wyborów postaci.");
    if (value.attributes && typeof value.attributes === "object" && Object.values(value.attributes).some(v => v !== null && !Number.isFinite(v))) issues.push("Wartości cech muszą być liczbami lub null.");
    if(value.baseAttributes!==undefined && (!value.baseAttributes || typeof value.baseAttributes!=='object' || Array.isArray(value.baseAttributes) ||
        Object.values(value.baseAttributes).some(v=>v!==null&&!Number.isInteger(v))))issues.push('Nieprawidłowe bazowe wartości cech.');
    if(value.legacyPerks!==undefined && (!Array.isArray(value.legacyPerks)||value.legacyPerks.some(p=>typeof p?.id!=='string')))issues.push('Nieprawidłowe archiwalne talenty.');
    if(value.backgroundBonuses!==undefined && (!value.backgroundBonuses||typeof value.backgroundBonuses!=='object'||Array.isArray(value.backgroundBonuses)||
        Object.values(value.backgroundBonuses).some(o=>!o||typeof o!=='object'||Array.isArray(o)||Object.values(o).some(n=>![1,2].includes(n)))))issues.push('Nieprawidłowe premie pochodzenia.');
    const referenceLists = [value.skills, value.expertise, value.spells, value.perks, value.resources, value.equipment?.items,
        ...Object.values(value.abilities ?? {})].filter(Array.isArray);
    for (const list of referenceLists) {
        if (list.some(entry => !(typeof entry === "string" && entry) && (!entry || typeof entry !== "object" || typeof entry.id !== "string"))) issues.push("Nieprawidłowy element zapisanej listy.");
        if (list.some(entry => entry?.sources !== undefined && (!Array.isArray(entry.sources) || entry.sources.some(s => !s || typeof s.type !== "string" || typeof s.id !== "string")))) issues.push("Nieprawidłowe źródła zapisanych elementów.");
    }
    if (Array.isArray(value.perks) && value.perks.some(p => !p || typeof p !== "object")) issues.push("Talenty muszą zawierać obiekty z identyfikatorem.");
    if (Array.isArray(value.resources) && value.resources.some(p => !p || typeof p !== "object")) issues.push("Zasoby muszą zawierać obiekty z identyfikatorem.");
    for (const field of ["recoveryChoices", "choiceSelections"]) {
        if (Array.isArray(value[field]) && value[field].some(c => !c || typeof c.id !== "string" ||
            [c.selection, c.selectedIds].some(ids => ids != null && (!Array.isArray(ids) || ids.some(id => typeof id !== "string"))))) issues.push("Nieprawidłowa historia wyborów.");
    }
    if (Array.isArray(value.recoveryEntries) && value.recoveryEntries.some(r => !r || !["abilities", "equipment", "skills", "spells"].includes(r.field) ||
        !(typeof r.entry === "string" || (r.entry && typeof r.entry.id === "string")))) issues.push("Nieprawidłowe dane do odzyskiwania.");
    if (value.equipment != null && (typeof value.equipment !== "object" || Array.isArray(value.equipment) ||
        (value.equipment.items !== undefined && !Array.isArray(value.equipment.items)))) issues.push("Nieprawidłowy zapis wyposażenia.");
    if (Array.isArray(value.statModifiers) && value.statModifiers.some(m => !m || typeof m.target !== "string" || !Number.isFinite(m.value))) issues.push("Nieprawidłowe modyfikatory postaci.");

    return {valid: issues.length === 0, issues};
}

export function migrateCharacter(value) {
    const validation = validateCharacterData(value);
    if (!validation.valid) {
        throw new Error(validation.issues.join(" "));
    }

    const character = createCharacter();
    const source = clone(value);
    Object.assign(character, source);

    character.schemaVersion = CURRENT_SCHEMA_VERSION;
    character.identity = {...createCharacter().identity, ...(source.identity ?? {})};
    character.abilities = {
        ...character.abilities,
        ...(source.abilities ?? {})
    };
    character.statModifiers = Array.isArray(source.statModifiers) ? source.statModifiers : [];
    character.pendingChoices = Array.isArray(source.pendingChoices) ? source.pendingChoices : [];
    character.choiceSelections = Array.isArray(source.choiceSelections) ? source.choiceSelections : [];
    character.perks = Array.isArray(source.perks)
        ? source.perks
        : source.perk ? [source.perk] : [];
    character.perk = character.perks[0] ?? null;
    character.skills = Array.isArray(source.skills) ? source.skills : [];
    character.spells = Array.isArray(source.spells) ? source.spells : [];
    character.resources = Array.isArray(source.resources) ? source.resources : [];
    character.equipment = {
        setId: source.equipment?.setId ?? null,
        items: Array.isArray(source.equipment?.items) ? source.equipment.items : []
    };
    character.attributes = {
        ...createCharacter().attributes,
        ...(source.attributes ?? {})
    };
    character.attributeAssignments = source.attributeAssignments ?? {};
    character.currentStep = typeof source.currentStep === "string" ? source.currentStep : "race";
    character.stats = {
        ...createCharacter().stats,
        ...(source.stats ?? {})
    };

    if (character.stats.maxHp === null && Number.isFinite(source.stats?.hp)) {
        character.stats.maxHp = source.stats.hp;
    }
    if (character.stats.armorClass === null && Number.isFinite(source.stats?.ac)) {
        character.stats.armorClass = source.stats.ac;
    }
    if (character.stats.maxMana === null && Number.isFinite(source.stats?.mana)) {
        character.stats.maxMana = source.stats.mana;
    }

    return character;
}

export function loadCharacter(storageKey = DEFAULT_STORAGE_KEY) {
    try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) {
            return {character: createCharacter(), restored: false, error: null};
        }
        return {character: migrateCharacter(JSON.parse(raw)), restored: true, error: null};
    } catch (error) {
        return {character: createCharacter(), restored: false, error: error.message};
    }
}

export function saveCharacter(character, storageKey = DEFAULT_STORAGE_KEY) {
    try {
        const payload = {...character, schemaVersion: CURRENT_SCHEMA_VERSION};
        localStorage.setItem(storageKey, JSON.stringify(payload));
        return {saved: true, error: null};
    } catch (error) {
        return {saved: false, error: error.message};
    }
}

export function parseCharacterFile(text) {
    let value;
    try {
        value = JSON.parse(text);
    } catch {
        throw new Error("Plik nie zawiera poprawnego JSON.");
    }
    return migrateCharacter(value);
}

export function serializeCharacter(character) {
    return JSON.stringify({...character, schemaVersion: CURRENT_SCHEMA_VERSION}, null, 2);
}
