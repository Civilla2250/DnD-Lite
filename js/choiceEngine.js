import {addAbilitySource, clearChoiceAssignment, grantSourcedItem} from "./abilities.js";

function addChoice(character, choice, source) {
    grantSourcedItem(character.pendingChoices, choice.id, source, {
        ...choice,
        requiredCount: choice.requiredCount ?? choice.count ?? 0,
        maximumCount: choice.maximumCount ?? choice.requiredCount ?? choice.count ?? 0,
        selection: choice.selection ?? [],
        status: choice.status ?? "pending"
    });
}

export function installClassChoices(character, classData) {
    const source = {type: "class", id: classData.id};

    (classData.selectableAbilityPools ?? []).forEach(pool => {
        addChoice(character, {
            ...pool,
            id: `class:${classData.id}:${pool.id}`,
            label: pool.label,
            type: "ability",
            step: "abilities",
            optionsSource: "abilities",
            optionIds: pool.abilityIds ?? [],
            requiredCount: pool.requiredCount ?? 0,
            maximumCount: pool.maximumCount ?? pool.requiredCount ?? 0,
            requirements: pool.requirements ?? [],
            mechanicsStatus: classData.mechanicsStatus
        }, source);
    });

    (classData.spellChoicePools ?? []).forEach(pool => {
        addChoice(character, {
            ...pool,
            id: `class:${classData.id}:${pool.id}`,
            label: pool.label,
            type: pool.kind ?? "spell",
            step: "abilities",
            optionsSource: "spells",
            optionIds: pool.spellIds ?? [],
            spellKind: pool.kind ?? null,
            requiredCount: pool.requiredCount ?? 0,
            maximumCount: pool.maximumCount ?? pool.requiredCount ?? 0,
            requirements: pool.requirements ?? [],
            mechanicsStatus: classData.mechanicsStatus
        }, source);
    });

    if (classData.skillChoiceCount > 0 && !classData.skillsPending) {
        addChoice(character, {
            id: `class:${classData.id}:skills`,
            label: "Wybierz umiejętności klasy",
            type: "skill_proficiency",
            step: "skills",
            optionsSource: "skills",
            optionIds: classData.availableSkillIds ?? [],
            requiredCount: classData.skillChoiceCount,
            maximumCount: classData.skillChoiceCount,
            requirements: [],
            mechanicsStatus: classData.mechanicsStatus
        }, source);
    }

    (classData.resources ?? []).forEach(resource => {
        grantSourcedItem(character.resources, resource.id, source, resource);
    });
}

function characterHasAbility(character, abilityId) {
    return Object.values(character.abilities ?? {}).flat().some(assignment =>
        (typeof assignment === "string" ? assignment : assignment.id) === abilityId
    );
}

function meetsRequirement(requirement, character) {
    switch (requirement.type) {
        case "class":
            return character.class?.id === requirement.id;
        case "race":
            return character.race?.id === requirement.id;
        case "level_min":
            return character.level >= requirement.value;
        case "ability":
            return characterHasAbility(character, requirement.id);
        case "attribute_min":
            return Number.isFinite(character.attributes?.[requirement.attributeId]) &&
                character.attributes[requirement.attributeId] >= requirement.value;
        case "skill_proficiency":
            return character.skills.some(skill =>
                (typeof skill === "string" ? skill : skill.id) === requirement.skillId
            );
        default:
            return false;
    }
}

export function meetsRequirements(item, character) {
    return (item.requirements ?? []).every(requirement => meetsRequirement(requirement, character));
}

export function getChoiceOptions(choice, catalogs, character) {
    let candidates = catalogs[choice.optionsSource] ?? [];

    if (Array.isArray(choice.optionIds)) {
        const allowed = new Set(choice.optionIds);
        candidates = candidates.filter(item => allowed.has(item.id));
    }

    if (choice.optionsSource==='abilities') {
        const owned=Object.values(character.abilities??{}).flat();
        candidates=candidates.filter(item=>
            (!item.excludedOriginPerkId || item.excludedOriginPerkId!==character.background?.originPerkId) &&
            (!item.conflictingAbilityId || !owned.some(a=>a.id===item.conflictingAbilityId)));
        if(choice.uniqueTraining){
            const other = owned.filter(a=>a.sources?.some(s=>s.choiceId!==choice.id));
            const tools=new Set(other.map(a=>catalogs.abilities.find(b=>b.id===a.id)?.proficientToolId).filter(Boolean));
            candidates=candidates.filter(a=>!tools.has(a.proficientToolId) && !a.skillIds?.some(id=>
                character.skills.some(skill=>skill.id===id && skill.sources?.some(s=>s.type!=='ability'||s.id!==a.id))));
        }
    }
    if (choice.spellKind) {
        candidates = candidates.filter(item => item.kind === choice.spellKind);
    }
    if (choice.type === "skill_expertise") candidates = candidates.filter(item =>
        character.skills?.some(skill => (typeof skill === "string" ? skill : skill.id) === item.id));
    if (choice.replacesDuplicateSkill) candidates = candidates.filter(item =>
        !character.skills?.some(skill => skill.id === item.id &&
            skill.sources?.some(source => source.choiceId !== choice.id)));
    if (choice.allowedLevels) candidates = candidates.filter(item => choice.allowedLevels.includes(item.level));
    if (choice.schools) candidates = candidates.filter(item => choice.schools.includes(item.school));
    // Automatic gifts take precedence, then earlier pools. A later bonus pool
    // cannot consume a second choice for a spell already granted elsewhere.
    if (choice.uniqueSpells && choice.optionsSource === 'spells') {
        const order = new Map((character.pendingChoices ?? []).map((p,i)=>[p.id,i]));
        const current = order.get(choice.id) ?? Infinity;
        const elsewhere = new Set((character.spells ?? []).filter(s=>s.sources?.some(source=>
            source.choiceId !== choice.id && (!source.choiceId || (order.get(source.choiceId) ?? -1) < current)
        )).map(s=>s.id));
        candidates = candidates.filter(s=>!elsewhere.has(s.id));
    }

    candidates = candidates.filter(item =>
        [...(choice.requirements ?? []), ...(item.requirements ?? [])]
            .every(requirement => meetsRequirement(requirement, character))
    );

    return candidates;
}

export function applyChoiceSelection(character, abilityDefinitions, choice, selectedIds, catalogs = {}) {
    const uniqueIds = [...new Set(selectedIds)];
    const minimum = choice.requiredCount ?? 0;
    const maximum = choice.maximumCount ?? minimum;

    if (uniqueIds.length < minimum || uniqueIds.length > maximum) {
        return {
            applied: false,
            message: `Wybierz od ${minimum} do ${maximum} elementów.`
        };
    }

    const allowed = new Set(choice.optionIds ?? []);
    if (Array.isArray(choice.optionIds) && uniqueIds.some(id => !allowed.has(id))) {
        return {applied: false, message: "Wybrano element spoza dostępnej puli."};
    }
    const availableIds = new Set(getChoiceOptions(choice, {
        ...catalogs,
        abilities: catalogs.abilities ?? abilityDefinitions
    }, character).map(item => item.id));
    if (choice.optionsSource && uniqueIds.some(id => !availableIds.has(id))) {
        return {applied: false, message: "Wybrano opcję, której wymagania nie są spełnione."};
    }

    clearChoiceAssignment(character, abilityDefinitions, choice.id);

    const sources = choice.sources ?? [];
    sources.forEach(source => {
        const sourcedOwner = {...source, choiceId: choice.id};

        if (choice.type === "innate_spell") return; // Retain racial casting separately from class preparations.
        if (choice.optionsSource === "abilities") {
            addAbilitySource(
                character,
                abilityDefinitions,
                source.type,
                source.id,
                uniqueIds,
                choice.id
            );
            return;
        }

        const collection = choice.type === "skill_expertise" ? (character.expertise ??= []) : choice.optionsSource === "skills"
            ? character.skills
            : choice.optionsSource === "spells"
                ? character.spells
                : null;

        if (!collection) {
            return;
        }

        uniqueIds.forEach(id => {
            grantSourcedItem(collection, id, sourcedOwner, {
                proficient: choice.optionsSource === "skills"
            });
        });
    });

    choice.selection = uniqueIds;
    choice.status = "selected";
    sources.forEach(source => {
        grantSourcedItem(character.choiceSelections, choice.id, {
            ...source,
            choiceId: choice.id
        }, {
            selectedIds: uniqueIds,
            choiceType: choice.type
        });
    });

    return {applied: true, message: "Wybór zapisany."};
}

