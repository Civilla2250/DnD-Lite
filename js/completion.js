import {chosenBonus} from './background.js';
import {getChoiceOptions} from "./choiceEngine.js";
import {selectionProblem, contentStatus} from "./catalogState.js";
import {calculateCharacterStats} from "./statCalculator.js";

// Shared by navigation, summary and PDF export. Never trust a saved status alone.
export function getStepIssues(character, catalogs, config, step) {
    const issues = [];
    const catalogName = step.catalog ?? (step.renderer === "equipment" ? "equipment-sets" : null);
    const selected = step.renderer === "equipment" ? [character.equipment?.setId] :
        step.selectionField === "perks" ? character.perks ?? [] : [character[step.selectionField]];
    for (const value of selected.filter(Boolean)) {
        const definition = (catalogs[catalogName] ?? []).find(i => i.id === (typeof value === "string" ? value : value.id));
        const problem = selectionProblem(definition, character, step.selectionField);
        if (problem) issues.push(problem);
    }
    if (step.renderer === "equipment" && character.equipment?.setId) {
        const set = catalogs["equipment-sets"]?.find(s => s.id === character.equipment.setId);
        if (set?.classIds?.length && !set.classIds.includes(character.class?.id)) issues.push("Wybierz zestaw pasujący do obecnej klasy.");
    }
    if (step.id === "race" && !character.race) issues.push("Wybierz rasę.");
    if (step.id === "class" && !character.class) issues.push("Wybierz klasę.");
    if (step.id === "background" && step.required && !character.background) issues.push("Wybierz pochodzenie.");
    if (step.renderer === "attributes" && (catalogs.attributes ?? []).some(a => !Number.isFinite(character.attributes?.[a.id]))) issues.push("Przydziel wartości wszystkim cechom.");
    if (step.renderer === "attributes" && config.attributeMethods?.[0]?.values) {
        const remaining = [...config.attributeMethods[0].values];
        for (const attribute of catalogs.attributes ?? []) {
            const score = (character.baseAttributes ?? character.attributes)?.[attribute.id];
            if (!Number.isFinite(score)) continue;
            const index = remaining.indexOf(score);
            if (index < 0) { issues.push("Przydział cech nie pasuje do dostępnych wartości. Przydziel je ponownie."); break; }
            remaining.splice(index, 1);
        }
    }
    if (step.id==='attributes' && character.background?.originPerkId) {
        const bonus=chosenBonus(character);
        if (!bonus) issues.push('Wybierz premie do cech z pochodzenia.');
        else if(catalogs.attributes.some(a=>character.attributes[a.id]!==Math.min(20,character.baseAttributes?.[a.id]+(bonus[a.id]??0))))
            issues.push('Sprawdź wartości bazowe i premie z pochodzenia.');
    }
    if(step.id==='perk' && character.background?.originPerkId && character.perks?.[0]?.id!==character.background.originPerkId)
        issues.push('Brakuje talentu przypisanego do pochodzenia.');
    if (step.renderer === "equipment" && step.required && !character.equipment?.setId) issues.push("Wybierz zestaw wyposażenia.");
    if (step.renderer === "identity" && !character.name?.trim()) issues.push("Wpisz imię postaci.");
    if (step.id === "perk" && (character.perks ?? []).length < (config.choiceCounts?.perks ?? 0)) issues.push(`Wybierz ${config.choiceCounts.perks} talentów.`);
    if (step.id === "perk" && (character.perks ?? []).length > (config.choiceCounts?.perks ?? 0)) issues.push("Wybrano za dużo talentów. Usuń nadmiarowe wybory.");
    for (const choice of (character.pendingChoices ?? []).filter(c => c.step === step.id)) {
        const selected = [...new Set(choice.selection ?? [])];
        const allowed = new Set(getChoiceOptions(choice, catalogs, character).filter(i => contentStatus(i) !== "preview").map(item => item.id));
        if (selected.length < (choice.requiredCount ?? choice.count ?? 0) ||
            selected.length > (choice.maximumCount ?? choice.requiredCount ?? choice.count ?? Infinity) ||
            selected.some(id => !allowed.has(id))) issues.push(`Uzupełnij: ${choice.label || "wymagany wybór"}.`);
    }
    return issues;
}

export function validateCompletion(character, catalogs, config = catalogs.config) {
    const issues = (config.steps ?? []).filter(step => step.renderer !== "summary")
        .flatMap(step => getStepIssues(character, catalogs, config, step)
            .map(message => ({stepId: step.id, label: step.label, message})));
    const definitions = [character.class, ...Object.values(character.abilities ?? {}).flat()
        .map(a => catalogs.abilities?.find(d => d.id === (typeof a === "string" ? a : a.id)))].filter(Boolean);
    for (const definition of definitions) for (const message of definition.completionIssues ?? [])
        issues.push({stepId: "class", label: "Ustalenia klasy", message});
    for (const entry of character.spells ?? []) {
        const spell = catalogs.spells?.find(s => s.id === (typeof entry === "string" ? entry : entry.id));
        if (spell && contentStatus(spell) === "preview") issues.push({stepId: "abilities", label: "Magia", message: `${spell.name}: pełne reguły zaklęcia nie są jeszcze ustalone.`});
    }
    if (character.class && (catalogs.attributes ?? []).every(a => Number.isFinite(character.attributes?.[a.id]))) {
        const calculated = calculateCharacterStats(character, {...catalogs, config});
        if ((config.requiredStats ?? ["maxHp", "armorClass", "initiative"]).some(key => !Number.isFinite(calculated.stats[key]))) {
            issues.push({stepId: "class", label: "Klasa", message: "Brakuje wymaganych statystyk. Wybierz klasę z przygotowaną mechaniką."});
        }
    }
    return {valid: issues.length === 0, issues};
}
