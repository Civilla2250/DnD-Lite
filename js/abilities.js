export const ABILITY_CATEGORIES = [
    {key: "actions", elementId: "ability-actions", title: "Akcje główne", type: "main_action", icon: "assets/icons/main-action.svg"},
    {key: "bonusActions", elementId: "ability-bonus-actions", title: "Akcje dodatkowe", type: "bonus_action", icon: "assets/icons/bonus-action.svg"},
    {key: "reactions", elementId: "ability-reactions", title: "Reakcje", type: "reaction", icon: "assets/icons/reaction.svg"},
    {key: "passives", elementId: "ability-passives", title: "Zdolności pasywne", type: "passive", icon: "assets/icons/passive.svg"}
];

const categoryByType = {
    main_action: "actions",
    bonus_action: "bonusActions",
    reaction: "reactions",
    passive: "passives"
};

function sameSource(first, second) {
    return first.type === second.type && first.id === second.id &&
        (first.choiceId ?? null) === (second.choiceId ?? null);
}

function collectAssignments(character) {
    const assignmentsById = new Map();

    ABILITY_CATEGORIES.forEach(({key}) => {
        character.abilities[key] ??= [];
        const uniqueInCategory = [];

        character.abilities[key].forEach(assignment => {
            const normalized = typeof assignment === "string"
                ? {id: assignment, sources: []}
                : assignment;

            if (!normalized?.id) {
                return;
            }

            normalized.sources = Array.isArray(normalized.sources)
                ? normalized.sources
                : [];

            const existing = assignmentsById.get(normalized.id);
            if (existing) {
                normalized.sources.forEach(source => {
                    if (!existing.sources.some(item => sameSource(item, source))) {
                        existing.sources.push(source);
                    }
                });
                return;
            }

            assignmentsById.set(normalized.id, normalized);
            uniqueInCategory.push(normalized);
        });

        character.abilities[key] = uniqueInCategory;
    });

    return assignmentsById;
}

function removeSourceFromList(assignments, sourceType, sourceId) {
    return assignments.filter(assignment => {
        if (typeof assignment === "string" || !Array.isArray(assignment.sources)) {
            return true;
        }

        const hadSource = assignment.sources.some(source =>
            source.type === sourceType && source.id === sourceId
        );
        assignment.sources = assignment.sources.filter(source =>
            source.type !== sourceType || source.id !== sourceId
        );

        return !hadSource || assignment.sources.length > 0;
    });
}

export function grantSourcedItem(collection, id, source, fields = {}) {
    const existing = collection.find(item =>
        (typeof item === "string" ? item : item.id) === id
    );

    if (!existing) {
        collection.push({id, ...fields, sources: [{...source}]});
        return;
    }

    if (typeof existing === "string") {
        const index = collection.indexOf(existing);
        collection[index] = {id, ...fields, sources: [{...source}]};
        return;
    }

    Object.assign(existing, fields);
    existing.sources ??= [];
    if (!existing.sources.some(item => sameSource(item, source))) {
        existing.sources.push({...source});
    }
}

function syncDerivedCharacterData(character, abilityDefinitions, assignmentsById) {
    const definitionsById = new Map(
        abilityDefinitions.map(ability => [ability.id, ability])
    );
    const existingChoices = character.pendingChoices ?? [];
    const existingModifiers = character.statModifiers ?? [];
    const generatedChoiceAbilityIds = new Set(
        abilityDefinitions.filter(ability => ability.pendingChoice).map(ability => ability.id)
    );
    const activeAbilityIds = new Set(assignmentsById.keys());

    character.statModifiers = existingModifiers.filter(modifier => !modifier.abilityId);
    character.pendingChoices = existingChoices.filter(choice =>
        !choice.abilityId ||
        !generatedChoiceAbilityIds.has(choice.abilityId) ||
        activeAbilityIds.has(choice.abilityId)
    );

    assignmentsById.forEach((assignment, abilityId) => {
        const definition = definitionsById.get(abilityId);
        if (!definition) {
            return;
        }

        (definition.statModifiers ?? []).forEach(modifier => {
            const key = `${abilityId}:${modifier.target}:${modifier.operation}:${modifier.value}`;
            const existing = character.statModifiers.find(item => item.id === key);

            if (existing) {
                assignment.sources.forEach(source => {
                    if (!existing.sources.some(item => sameSource(item, source))) {
                        existing.sources.push(source);
                    }
                });
                return;
            }

            character.statModifiers.push({
                id: key,
                abilityId,
                ...modifier,
                target: modifier.target,
                operation: modifier.operation,
                value: modifier.value,
                sources: [...assignment.sources]
            });
        });

        if (!definition.pendingChoice) {
            return;
        }

        const existingChoice = character.pendingChoices.find(choice =>
            choice.abilityId === abilityId
        );
        if (existingChoice) {
            Object.assign(existingChoice, definition.pendingChoice, {
                requiredCount: definition.pendingChoice.requiredCount ?? definition.pendingChoice.count ?? 0,
                maximumCount: definition.pendingChoice.maximumCount ?? definition.pendingChoice.count ?? 0
            });
            assignment.sources.forEach(source => {
                if (!existingChoice.sources.some(item => sameSource(item, source))) {
                    existingChoice.sources.push(source);
                }
            });
            return;
        }

        character.pendingChoices.push({
            id: `choice:${abilityId}`,
            abilityId,
            ...definition.pendingChoice,
            requiredCount: definition.pendingChoice.requiredCount ?? definition.pendingChoice.count ?? 0,
            maximumCount: definition.pendingChoice.maximumCount ?? definition.pendingChoice.count ?? 0,
            status: "pending",
            selection: null,
            sources: [...assignment.sources]
        });
    });
}

export function replaceAbilitySource(
    character,
    abilityDefinitions,
    sourceType,
    previousSourceId,
    nextSourceId,
    abilityIds
) {
    if (previousSourceId) {
        ABILITY_CATEGORIES.forEach(({key}) => {
            character.abilities[key] ??= [];
            character.abilities[key] = removeSourceFromList(
                character.abilities[key],
                sourceType,
                previousSourceId
            );
        });

        character.pendingChoices = removeSourceFromList(
            character.pendingChoices ?? [],
            sourceType,
            previousSourceId
        );
        character.statModifiers = removeSourceFromList(
            character.statModifiers ?? [],
            sourceType,
            previousSourceId
        );

        [
            character.skills,
            character.expertise,
            character.spells,
            character.choiceSelections,
            character.resources,
            character.equipment?.items
        ].forEach(collection => {
            if (Array.isArray(collection)) {
                const updated = removeSourceFromList(collection, sourceType, previousSourceId);
                collection.splice(0, collection.length, ...updated);
            }
        });
    }

    addAbilitySource(character, abilityDefinitions, sourceType, nextSourceId, abilityIds);
}

export function addAbilitySource(character, abilityDefinitions, sourceType, sourceId, abilityIds, choiceId = null) {
    const assignmentsById = collectAssignments(character);
    const definitionsById = new Map(
        abilityDefinitions.map(ability => [ability.id, ability])
    );
    const newSource = {type: sourceType, id: sourceId};
    if (choiceId) {
        newSource.choiceId = choiceId;
    }

    abilityIds.forEach(abilityId => {
        const definition = definitionsById.get(abilityId);
        const category = definition && categoryByType[definition.type];

        if (!definition || !category || !sourceId) {
            return;
        }

        const existing = assignmentsById.get(abilityId);
        if (existing) {
            if (!existing.sources.some(source => sameSource(source, newSource))) {
                existing.sources.push(newSource);
            }
            return;
        }

        const assignment = {
            id: abilityId,
            sources: [newSource]
        };
        character.abilities[category].push(assignment);
        assignmentsById.set(abilityId, assignment);
    });

    syncDerivedCharacterData(character, abilityDefinitions, assignmentsById);
}

export function clearChoiceAssignment(character, abilityDefinitions, choiceId) {
    ABILITY_CATEGORIES.forEach(({key}) => {
        character.abilities[key] = (character.abilities[key] ?? []).filter(assignment => {
            if (typeof assignment === "string" || !Array.isArray(assignment.sources)) {
                return true;
            }
            assignment.sources = assignment.sources.filter(source => source.choiceId !== choiceId);
            return assignment.sources.length > 0;
        });
    });

    [
        character.skills,
        character.expertise,
        character.spells,
        character.resources,
        character.choiceSelections,
        character.equipment?.items
    ].forEach(collection => {
        if (Array.isArray(collection)) {
            collection.splice(0, collection.length, ...removeSourceFromChoice(collection, choiceId));
        }
    });

    const assignmentsById = collectAssignments(character);
    syncDerivedCharacterData(character, abilityDefinitions, assignmentsById);
}

function removeSourceFromChoice(collection, choiceId) {
    return collection.filter(item => {
        if (typeof item === "string" || !Array.isArray(item.sources)) {
            return true;
        }
        item.sources = item.sources.filter(source => source.choiceId !== choiceId);
        return item.sources.length > 0;
    });
}
