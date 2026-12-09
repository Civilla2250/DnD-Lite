function getAttributeModifier(score, formula) {
    if (!Number.isFinite(score)) {
        return null;
    }

    if (formula?.kind === "dnd_modifier") {
        return Math.floor((score - 10) / 2);
    }

    return null;
}

function modifiersForTarget(modifiers, target) {
    const seen = new Set();
    return modifiers.filter(modifier => {
        if (modifier.target !== target) {
            return false;
        }
        const sourceSignature = (modifier.sources ?? [])
            .map(source => `${source.type}:${source.id}:${source.choiceId ?? ""}`)
            .sort()
            .join(",");
        const owner = modifier.abilityId ?? "non-ability";
        const signature = `${owner}:${modifier.target}:${modifier.operation}:${modifier.value}:${sourceSignature}`;
        if (seen.has(signature)) {
            return false;
        }
        seen.add(signature);
        return true;
    });
}

function applyModifiers(baseValue, modifiers, target) {
    if (!Number.isFinite(baseValue)) {
        return null;
    }

    return modifiersForTarget(modifiers, target).reduce((value, modifier) => {
        if (modifier.operation === "setBase") {
            return modifier.value;
        }
        if (modifier.operation === "multiply") {
            return value * modifier.value;
        }
        if (modifier.operation === "add") {
            return value + modifier.value;
        }
        return value;
    }, baseValue);
}

function valueAtPath(object, path) {
    if (typeof path !== "string") return null;
    return path.split(".").reduce((value, key) => value?.[key], object) ?? null;
}

export function calculateCharacterStats(character, catalogs) {
    const formulaConfig = catalogs.config?.formulas ?? {};
    const attributes = {};

    (catalogs.attributes ?? []).forEach(attribute => {
        const score = character.attributes?.[attribute.id];
        attributes[attribute.id] = {
            score: Number.isFinite(score) ? score : null,
            modifier: getAttributeModifier(score, formulaConfig.attributeModifier)
        };
    });

    const modifiers = character.statModifiers ?? [];
    const hpFormula = formulaConfig.maxHp ?? {};
    const constitutionModifier = attributes[hpFormula.attributeId ?? "constitution"]?.modifier;
    const hpBase = valueAtPath(character, hpFormula.basePath);
    const maxHpBase = Number.isFinite(hpBase) && Number.isFinite(constitutionModifier)
        ? hpBase + constitutionModifier
        : null;
    const maxHp = applyModifiers(maxHpBase, modifiers, "stats.maxHp");

    const armorFormula = formulaConfig.armorClass ?? {};
    const dexterityModifier = attributes[armorFormula.attributeId ?? "dexterity"]?.modifier;
    const armorBase = applyModifiers(
        armorFormula.base,
        modifiers,
        "stats.armorClass"
    );
    const armorClass = Number.isFinite(armorBase) && Number.isFinite(dexterityModifier)
        ? armorBase + dexterityModifier
        : null;

    const initiativeAttribute = attributes[formulaConfig.initiative?.attributeId ?? "dexterity"]?.modifier;
    const initiative = Number.isFinite(initiativeAttribute)
        ? applyModifiers(initiativeAttribute, modifiers, "stats.initiative")
        : null;

    const classMana = valueAtPath(character, formulaConfig.maxMana?.basePath);
    const maxMana = Number.isFinite(classMana)
        ? applyModifiers(classMana, modifiers, "stats.maxMana")
        : null;

    const baseSpeed = Number.isFinite(character.class?.baseSpeed)
        ? character.class.baseSpeed
        : catalogs.config?.baseSpeed;
    const speed = Number.isFinite(baseSpeed)
        ? applyModifiers(baseSpeed, modifiers, "stats.speed")
        : null;

    const proficiencyBonus = catalogs.config?.proficiencyBonus?.value;
    const skills = {};
    (catalogs.skills ?? []).forEach(skill => {
        const attributeModifier = attributes[skill.attributeId]?.modifier;
        if (!Number.isFinite(attributeModifier)) {
            skills[skill.id] = null;
            return;
        }

        const assignment = (character.skills ?? []).find(item =>
            (typeof item === "string" ? item : item.id) === skill.id
        );
        const proficient = Boolean(assignment);
        const bonus = attributeModifier + (
            proficient && Number.isFinite(proficiencyBonus) ? proficiencyBonus : 0
        );
        skills[skill.id] = applyModifiers(bonus, modifiers, `skills.${skill.id}`);
    });

    const resources = (character.resources ?? []).map(resource => ({
        id: resource.id,
        name: resource.name,
        maximum: applyModifiers(resource.maximum, modifiers, `resources.${resource.id}`),
        status: resource.status ?? "robocza"
    }));

    return {
        attributes,
        stats: {
            maxHp,
            armorClass,
            maxMana,
            initiative,
            speed
        },
        skills,
        resources,
        status: "robocze"
    };
}
