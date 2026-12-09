import {createCharacter} from "../js/character.js";
import {addAbilitySource, grantSourcedItem} from "../js/abilities.js";
import {installClassChoices, getChoiceOptions, applyChoiceSelection} from "../js/choiceEngine.js";

// Test data only. Uses the same grants and choice engine as the creator.
export function pdfFixture(classId, catalogs) {
    const model = createCharacter();
    model.name = "Mira Żółć Łęcka";
    model.identity.playerName = "Zażółć gęślą jaźń ĄĆĘŁŃÓŚŹŻ ąćęłńóśźż";
    model.race = catalogs.races.find(r => r.id === "elf");
    model.class = catalogs.classes.find(c => c.id === classId);
    model.background = catalogs.backgrounds[0];
    model.perks = [catalogs.perks[0]];
    const apply = (item, type, abilityIds = item.abilityIds) => {
        const source = {type, id: item.id};
        addAbilitySource(model, catalogs.abilities, type, item.id, abilityIds ?? []);
        for (const id of item.skillIds ?? []) grantSourcedItem(model.skills, id, source, {proficient: true});
        for (const id of item.spellIds ?? []) grantSourcedItem(model.spells, id, source);
        for (const resource of item.resourceGrants ?? []) grantSourcedItem(model.resources, resource.id, source, resource);
        (item.statModifiers ?? []).forEach((m, i) => model.statModifiers.push({...m, id: `${type}:${item.id}:${i}`, sources: [source]}));
    };
    apply(model.race, "race");
    apply(model.class, "class", model.class.automaticAbilityIds);
    apply(model.background, "background");
    apply(model.perks[0], "perk");
    installClassChoices(model, model.class);
    catalogs.attributes.forEach((a, i) => model.attributes[a.id] = catalogs.config.attributeMethods[0].values[i]);
    for (const choice of model.pendingChoices) {
        const ids = getChoiceOptions(choice, catalogs, model).slice(0, choice.requiredCount ?? choice.count ?? 0).map(x => x.id);
        const result = applyChoiceSelection(model, catalogs.abilities, choice, ids, catalogs);
        if (!result.applied) throw new Error(result.message);
    }
    const set = catalogs["equipment-sets"].find(s => s.id === model.class.equipmentSetIds[0]);
    model.equipment.setId = set.id;
    for (const id of new Set([...set.itemIds, ...(model.background.itemIds ?? [])])) {
        grantSourcedItem(model.equipment.items, id, {type: "equipment", id: set.id});
        apply(catalogs.equipment.find(e => e.id === id), "equipment");
    }
    return model;
}
