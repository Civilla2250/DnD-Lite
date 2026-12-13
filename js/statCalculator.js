import {calculateAttacks} from './attacks.js';
import {rageDetails} from './rage.js';
import {monkDetails} from './monk.js';
import {spellcastingDetails, racialSpellList} from './spellcasting.js';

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

    const activeIds = new Set(Object.values(character.abilities ?? {}).flat().map(a => typeof a === "string" ? a : a.id));
    const definitions = (catalogs.abilities ?? []).filter(a => activeIds.has(a.id));
    const loadout = character.loadout ?? {};
    const training=[...(character.class?.armorTraining??[]),...definitions.flatMap(a=>a.armorTraining??[])];
    const trainedShield=!character.class?.armorTraining||training.includes('shield');
    const isReport = character.class?.rulesVersion === "classes-0.3";
    const equipped = new Set([loadout.armorId, trainedShield?loadout.shieldId:null].filter(Boolean));
    const modifiers = (character.statModifiers ?? []).filter(m => !isReport || !m.itemId ||
        !catalogs.equipment?.some(i => i.id === m.itemId && i.type === "armor") || equipped.has(m.itemId));
    const hpFormula = formulaConfig.maxHp ?? {};
    const constitutionModifier = attributes[hpFormula.attributeId ?? "constitution"]?.modifier;
    const hpBase = valueAtPath(character, hpFormula.basePath);
    const maxHpBase = Number.isFinite(hpBase) && Number.isFinite(constitutionModifier)
        ? hpBase + constitutionModifier * (character.class?.healthAttributeMultiplier ?? hpFormula.attributeMultiplier ?? 1)
        : null;
    const maxHp = applyModifiers(maxHpBase, modifiers, "stats.maxHp");

    const armorFormula = formulaConfig.armorClass ?? {};
    const dexterityModifier = attributes[armorFormula.attributeId ?? "dexterity"]?.modifier;
    const armorBase = applyModifiers(
        armorFormula.base,
        modifiers,
        "stats.armorClass"
    );
    const armor = catalogs.equipment?.find(i => i.id === loadout.armorId);
    const defenseDexterity = armor?.armorDexterityCap === 0 ? 0 :
        Number.isFinite(armor?.armorDexterityCap) ? Math.min(dexterityModifier, armor.armorDexterityCap) : dexterityModifier;
    let armorClass = Number.isFinite(armorBase) && Number.isFinite(defenseDexterity)
        ? armorBase + defenseDexterity
        : null;
    if (!loadout.armorId) for (const ability of definitions) {
        const defense = ability.unarmoredDefense;
        if (!defense || (loadout.shieldId && !defense.allowShield)) continue;
        const mods = defense.attributes.map(id => attributes[id]?.modifier);
        if (mods.every(Number.isFinite)) {
            const shield = loadout.shieldId && trainedShield ? (catalogs.equipment?.find(i => i.id === loadout.shieldId)?.statModifiers ?? [])
                .filter(m => m.target === "stats.armorClass" && m.operation === "add").reduce((n,m)=>n+m.value,0) : 0;
            armorClass = Math.max(armorClass ?? 0, 10 + mods.reduce((n,x)=>n+x,0) + shield);
        }
    }
    if (loadout.shieldId && trainedShield && Number.isFinite(armorClass)) armorClass += definitions.reduce((n,a)=>n+(a.shieldArmorBonus??0),0);
    const model = definitions.find(a => a.armorModel);
    const combatModel = model && character.playState?.armorMode !== 'representative' ? model : null;
    if (combatModel?.combatArmorBonus && Number.isFinite(armorClass)) {
        const enhancement = definitions.filter(a => a.role === 'active-scheme').flatMap(a => a.statModifiers ?? [])
            .filter(m => m.target === 'stats.armorClass' && m.operation === 'add').reduce((n,m)=>n+m.value,0);
        armorClass += Math.max(0, combatModel.combatArmorBonus - enhancement);
    }
    if(model && !combatModel)armorClass=Number.isFinite(dexterityModifier)?10+dexterityModifier:null;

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
        : character.race?.baseSpeed ?? catalogs.config?.baseSpeed;
    let speed = Number.isFinite(baseSpeed)
        ? applyModifiers(baseSpeed, modifiers, "stats.speed") + (combatModel?.combatSpeedBonus ?? 0)
        : null;
    if (!loadout.armorId && !loadout.shieldId && Number.isFinite(speed)) speed += definitions.reduce((n,a)=>n+(a.unarmoredSpeedBonus??0),0);

    const proficiencyBonus = catalogs.config?.proficiencyBonus?.value;
    const skills = {};
    const rage=rageDetails(character,catalogs);
    (catalogs.skills ?? []).forEach(skill => {
        const attributeModifier = attributes[rage.active&&character.playState?.rageUseStrength&&rage.skillIds.includes(skill.id)?'strength':skill.attributeId]?.modifier;
        if (!Number.isFinite(attributeModifier)) {
            skills[skill.id] = null;
            return;
        }

        const assignment = (character.skills ?? []).find(item =>
            (typeof item === "string" ? item : item.id) === skill.id
        );
        const proficient = Boolean(assignment);
        const expert = proficient && (character.expertise ?? []).some(a => (typeof a === "string" ? a : a.id) === skill.id);
        const bonus = attributeModifier + (
            proficient && Number.isFinite(proficiencyBonus) ? proficiencyBonus * (expert ? 2 : 1) :
                Math.max(0, ...definitions.map(a => a.untrainedSkillBonus ?? 0))
        );
        const extra = definitions.flatMap(a=>a.skillAttributeBonuses??[]).filter(b=>b.skillId===skill.id)
            .reduce((n,b)=>n+Math.max(b.minimum??0,attributes[b.attributeId]?.modifier??0),0);
        skills[skill.id] = applyModifiers(bonus + extra, modifiers, `skills.${skill.id}`);
    });

    const resources = (character.resources ?? []).map(resource => ({
        id: resource.id,
        name: resource.name,
        maximum: applyModifiers(definitions.reduce((max,a)=>a.resourceOverrides?.[resource.id]??max,
            resource.maximumAttribute ? (Number.isFinite(attributes[resource.maximumAttribute]?.modifier) ?
                Math.max(resource.minimum??0,attributes[resource.maximumAttribute].modifier) : null) : resource.maximum), modifiers, `resources.${resource.id}`),
        recharge: resource.recharge,
        shortRestRecovery: resource.shortRestRecovery,
        status: resource.status ?? "robocza"
    }));
    if(character.class?.spellcasting?.createExtraSlots)for(const resource of resources){
        const extra=character.playState?.createdSpellSlots?.[resource.id];
        if(/^spell-slots-[12]$/.test(resource.id)&&Number.isSafeInteger(extra)&&extra>0)resource.maximum+=extra;
    }

    const forms = definitions.filter(a => a.role === "form");
    const form = forms.find(a => a.id === character.playState?.activeFormId);
    if (form?.formStats?.armorClass != null) {
        armorClass = form.formStats.armorClass;
        for (const a of definitions) if (a.formArmorMinimum) armorClass = Math.max(armorClass,
            a.formArmorMinimum.base + (attributes[a.formArmorMinimum.attributeId]?.modifier ?? 0));
    }
    if (form?.formStats?.speed != null) speed = form.formStats.speed;
    const monk=monkDetails(character,catalogs);
    if(monk.elementActive){if(Number.isFinite(armorClass))armorClass+=monk.element.elementEmpowerment.armorBonus??0;if(Number.isFinite(speed))speed+=monk.element.elementEmpowerment.speedBonus??0;}
    const savingThrows = Object.fromEntries((catalogs.attributes ?? []).map(a => [a.id,
        Number.isFinite(attributes[a.id]?.modifier) ? attributes[a.id].modifier +
            (character.class?.savingThrowProficiencies?.includes(a.id) ? proficiencyBonus ?? 0 : 0) : null]));
    const companions = definitions.filter(a=>a.companionStats).map(a=>({id:a.id,name:a.name,...a.companionStats,
        maxHp:a.companionStats.maxHp+definitions.reduce((n,d)=>n+(d.companionModifier?.maxHp??0),0),
        speed:a.companionStats.speed+definitions.reduce((n,d)=>n+(d.companionModifier?.speed??0),0)}));

    const ancestry = racialTraits(character, catalogs, definitions, attributes, proficiencyBonus);
    return {
        ancestry, attributes, originMagic:racialTraits(character,catalogs,definitions,attributes,proficiencyBonus,true),
        stats: {
            maxHp,
            armorClass,
            maxMana,
            initiative,
            speed
        },
        skills,
        rage,
        monk,
        spellcasting: spellcastingDetails(character,catalogs),
        resources,
        savingThrows, forms, companions, attacks: calculateAttacks(character,catalogs,attributes),
        initiativeAdvantage: definitions.some(a=>a.initiativeAdvantage),
        difficultyClasses: definitions.filter(a=>a.difficultyClass).map(a=>({name:a.name,label:a.difficultyClass.label??'trudność rozpoznania',
            value:Number.isFinite(attributes[a.difficultyClass.attributeId]?.modifier)?a.difficultyClass.base+attributes[a.difficultyClass.attributeId].modifier+(a.difficultyClass.proficiency?proficiencyBonus??0:0):null})),
        status: "robocze"
    };
}

// A spell may be known both through ancestry and a class, with different casting abilities.
function racialTraits(character, catalogs, definitions, attributes, proficiency, origin=false) {
    const race = character.race;
    const size = definitions.find(a => a.bodySize)?.bodySize ?? race?.size;
    const range = Math.max(0, ...definitions.map(a => a.visionRange ?? 0));
    const spells = racialSpellList(character,catalogs,definitions,origin);
    const field=origin?'originAttribute':'innateAttribute';
    const key = definitions.find(a => a[field])?.[field];
    const attribute = catalogs.attributes?.find(a => a.id === key)?.name;
    const modifier = attributes[key]?.modifier;
    const bonus = Number.isFinite(modifier) && Number.isFinite(proficiency) ? modifier + proficiency : null;
    const lines = [];
    if (!origin && size) lines.push('Rozmiar: ' + size);
    if (!origin && range) lines.push('Widzenie w ciemności: ' + range + ' m');
    if (spells.length) {
        lines.push((origin?'Magia pochodzenia — ':'Magia rasowa — ') + (attribute ?? 'wybierz cechę') + (bonus === null ? '' :
            ', atak ' + (bonus >= 0 ? '+' : '') + bonus + ', trudność obrony ' + (8 + bonus)));
        lines.push(spells.map(s => s.name).join(', '));
    }
    return {size, range, spells, attribute, bonus, lines};
}
