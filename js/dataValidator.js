export const ABILITY_TYPES = new Set([
    "main_action",
    "bonus_action",
    "reaction",
    "passive"
]);

const sourceCatalogs = {
    race: "races",
    class: "classes",
    background: "backgrounds",
    perk: "perks",
    equipment: "equipment",
    spell: "spells"
};

function addIssue(issues, path, message) {
    issues.push({path, message});
}

function checkReference(issues, catalogs, catalogName, id, path) {
    if (!Array.isArray(catalogs[catalogName])) {
        addIssue(issues, path, `Brak katalogu ${catalogName}.`);
        return;
    }

    if (!catalogs[catalogName].some(item => item.id === id)) {
        addIssue(issues, path, `Nie znaleziono ${catalogName}.${id}.`);
    }
}

function checkReferences(issues, catalogs) {
    (catalogs.races ?? []).forEach((race, index) => {
        (race.abilityIds ?? []).forEach(id =>
            checkReference(issues, catalogs, "abilities", id, `races[${index}].abilityIds`)
        );
    });

    (catalogs.abilities ?? []).forEach((ability, index) => {
        if (!ABILITY_TYPES.has(ability.type)) {
            addIssue(issues, `abilities[${index}].type`, `Nieprawidłowy typ ${ability.type}.`);
        }
        (ability.source ?? []).forEach((source, sourceIndex) => {
            const catalogName = sourceCatalogs[source.type];
            if (!catalogName) {
                addIssue(issues, `abilities[${index}].source[${sourceIndex}]`, `Nieznany typ źródła ${source.type}.`);
                return;
            }
            checkReference(issues, catalogs, catalogName, source.id, `abilities[${index}].source[${sourceIndex}]`);
        });
    });

    (catalogs.classes ?? []).forEach((classData, index) => {
        const path = `classes[${index}]`;
        (classData.automaticAbilityIds ?? []).forEach(id =>
            checkReference(issues, catalogs, "abilities", id, `${path}.automaticAbilityIds`)
        );
        (classData.selectableAbilityPools ?? []).forEach((pool, poolIndex) => {
            (pool.abilityIds ?? []).forEach(id =>
                checkReference(issues, catalogs, "abilities", id, `${path}.selectableAbilityPools[${poolIndex}]`)
            );
        });
        (classData.availableSpellIds ?? []).forEach(id =>
            checkReference(issues, catalogs, "spells", id, `${path}.availableSpellIds`)
        );
        (classData.spellChoicePools ?? []).forEach((pool, poolIndex) => {
            (pool.spellIds ?? []).forEach(id =>
                checkReference(issues, catalogs, "spells", id, `${path}.spellChoicePools[${poolIndex}]`)
            );
        });
        (classData.availableSkillIds ?? []).forEach(id =>
            checkReference(issues, catalogs, "skills", id, `${path}.availableSkillIds`)
        );
        (classData.equipmentSetIds ?? []).forEach(id =>
            checkReference(issues, catalogs, "equipment-sets", id, `${path}.equipmentSetIds`)
        );
    });

    (catalogs.skills ?? []).forEach((skill, index) => {
        checkReference(issues, catalogs, "attributes", skill.attributeId, `skills[${index}].attributeId`);
    });

    (catalogs.backgrounds ?? []).forEach((background, index) => {
        const path = `backgrounds[${index}]`;
        if (background.originPerkId || background.boostAttributeIds) {
            checkReference(issues,catalogs,'perks',background.originPerkId,path+'.originPerkId');
            if (!Array.isArray(background.boostAttributeIds) || background.boostAttributeIds.length!==3 ||
                new Set(background.boostAttributeIds).size!==3) addIssue(issues,path,'Pochodzenie 2024 wymaga trzech różnych cech.');
            else for (const id of background.boostAttributeIds) checkReference(issues,catalogs,'attributes',id,path+'.boostAttributeIds');
        }
        (background.skillIds ?? []).forEach(id => checkReference(issues, catalogs, "skills", id, `${path}.skillIds`));
        (background.abilityIds ?? []).forEach(id => checkReference(issues, catalogs, "abilities", id, `${path}.abilityIds`));
        (background.itemIds ?? []).forEach(id => checkReference(issues, catalogs, "equipment", id, `${path}.itemIds`));
    });

    (catalogs.perks ?? []).forEach((perk, index) => {
        const path = `perks[${index}]`;
        (perk.abilityIds ?? []).forEach(id => checkReference(issues, catalogs, "abilities", id, `${path}.abilityIds`));
        (perk.skillIds ?? []).forEach(id => checkReference(issues, catalogs, "skills", id, `${path}.skillIds`));
        (perk.spellIds ?? []).forEach(id => checkReference(issues, catalogs, "spells", id, `${path}.spellIds`));
    });

    (catalogs.equipment ?? []).forEach((item, index) => {
        (item.abilityIds ?? []).forEach(id => checkReference(issues, catalogs, "abilities", id, `equipment[${index}].abilityIds`));
    });

    (catalogs["equipment-sets"] ?? []).forEach((set, index) => {
        const path = `equipment-sets[${index}]`;
        (set.itemIds ?? []).forEach(id => checkReference(issues, catalogs, "equipment", id, `${path}.itemIds`));
        (set.classIds ?? []).forEach(id => checkReference(issues, catalogs, "classes", id, `${path}.classIds`));
    });

    const stepIds = new Set();
    (catalogs.config?.steps ?? []).forEach((step, index) => {
        if (!step.id) {
            addIssue(issues, `config.steps[${index}].id`, "Brak identyfikatora etapu.");
        } else if (stepIds.has(step.id)) {
            addIssue(issues, `config.steps[${index}].id`, `Powielony etap ${step.id}.`);
        }
        stepIds.add(step.id);

        if (step.catalog && !Array.isArray(catalogs[step.catalog])) {
            addIssue(issues, `config.steps[${index}].catalog`, `Brak katalogu ${step.catalog}.`);
        }
    });
}

export function validateCatalogs(catalogs) {
    const issues = [];
    const seenIds = new Map();

    Object.entries(catalogs).forEach(([catalogName, items]) => {
        if (!Array.isArray(items)) {
            return;
        }

        const ids = new Set();
        items.forEach((item, index) => {
            const path = `${catalogName}[${index}]`;
            if (!item || typeof item !== "object" || Array.isArray(item)) {
                addIssue(issues, path, "Wpis katalogu musi być obiektem.");
                return;
            }
            if (typeof item.id !== "string" || item.id.trim() === "") {
                addIssue(issues, `${path}.id`, "Identyfikator jest wymagany i musi być tekstem.");
                return;
            }
            if (ids.has(item.id)) {
                addIssue(issues, `${path}.id`, `Powielony identyfikator ${item.id} w katalogu ${catalogName}.`);
            }
            ids.add(item.id);
            if (item.creationStatus !== undefined && !["ready", "playtest", "preview"].includes(item.creationStatus)) {
                addIssue(issues, `${path}.creationStatus`, "Dozwolone statusy: ready, playtest, preview.");
            }
            if (item.images !== undefined && (!item.images || typeof item.images !== "object" || Array.isArray(item.images) ||
                ["male", "female"].some(key => item.images[key] !== undefined && item.images[key] !== null && typeof item.images[key] !== "string"))) {
                addIssue(issues, `${path}.images`, "Ilustracje male i female muszą być ścieżkami tekstowymi lub null.");
            }
        });
        seenIds.set(catalogName, ids);
    });

    checkReferences(issues, catalogs);

    return {
        valid: issues.length === 0,
        issues
    };
}

export function validateCharacterReferences(character, catalogs) {
    const issues = [];
    const checkSelected = (field, catalogName) => {
        const selected = character[field];
        if (selected?.id) {
            checkReference(issues, catalogs, catalogName, selected.id, field);
        }
    };

    checkSelected("race", "races");
    checkSelected("class", "classes");
    checkSelected("background", "backgrounds");
    checkSelected("perk", "perks");
    (character.perks ?? []).forEach((perk, index) => {
        if (perk?.id) checkReference(issues, catalogs, "perks", perk.id, `perks[${index}]`);
    });
    if (character.equipment?.setId) {
        checkReference(issues, catalogs, "equipment-sets", character.equipment.setId, "equipment.setId");
    }

    Object.entries(character.abilities ?? {}).forEach(([category, assignments]) => {
        (assignments ?? []).forEach((assignment, index) => {
            const id = typeof assignment === "string" ? assignment : assignment.id;
            if (id) checkReference(issues, catalogs, "abilities", id, `abilities.${category}[${index}]`);
        });
    });

    ["skills", "spells"].forEach(field => {
        const catalogName = field;
        (character[field] ?? []).forEach((assignment, index) => {
            const id = typeof assignment === "string" ? assignment : assignment.id;
            if (id) checkReference(issues, catalogs, catalogName, id, `${field}[${index}]`);
        });
    });
    (character.equipment?.items ?? []).forEach((assignment, index) => {
        const id = typeof assignment === "string" ? assignment : assignment.id;
        if (id) checkReference(issues, catalogs, "equipment", id, `equipment.items[${index}]`);
    });

    return {valid: issues.length === 0, issues};
}
