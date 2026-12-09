
export function createCharacter() {
    return {
        schemaVersion: 5,
        name: "",
        identity: {
            playerName: "",
            age: null,
            gender: "",
            appearance: "",
            personality: "",
            backstory: "",
            notes: ""
        },
        level: 1,
        currentStep: "race",
        race: null,
        class: null,
        background: null,
        perk: null,
        perks: [],
        equipment: {setId: null, items: []},
        abilities: {actions: [], bonusActions: [], reactions: [], passives: []},
        statModifiers: [],
        pendingChoices: [],
        choiceSelections: [],
        skills: [],
        expertise: [],
        playState: {resources: {}, currentHp: null, temporaryHp: 0, activeFormId: null, companions: {}, notes: ""},
        spells: [],
        resources: [],
        attributes: {
            strength: null,
            dexterity: null,
            constitution: null,
            intelligence: null,
            wisdom: null,
            charisma: null
        },
        attributeAssignments: {},
        stats: {maxHp: null, armorClass: null, maxMana: null, initiative: null, speed: null}
    };
}

export const character = createCharacter();
