// The standard array always belongs to the player. Never add a bonus to a derived score.
export function bonusOptions(background) {
    const ids = background?.boostAttributeIds;
    if (!Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3) return [];
    return [Object.fromEntries(ids.map(id=>[id,1])),
        ...ids.flatMap(a=>ids.filter(b=>b!==a).map(b=>({[a]:2,[b]:1})))];
}

export function chosenBonus(character) {
    const chosen = character.backgroundBonuses?.[character.background?.id];
    return bonusOptions(character.background).find(o=>Object.keys(o).length===Object.keys(chosen??{}).length &&
        Object.entries(o).every(([key,value])=>chosen?.[key]===value));
}

export function applyBackground(model,saved,perks) {
    const previous = (saved.perks??[]).filter(p=>!p.originOnly && !perks.some(t=>t.id===p.id&&t.originOnly));
    const base = {...(saved.baseAttributes??saved.attributes??model.attributes)};
    model.attributes = {...base};
    if (!model.background?.originPerkId) {
        delete model.baseAttributes;
        model.perks = structuredClone(saved.legacyPerks??previous);
        delete model.legacyPerks;
        return;
    }
    model.baseAttributes=base;
    model.legacyPerks=structuredClone(saved.legacyPerks??previous);
    const feat=perks.find(p=>p.id===model.background.originPerkId);
    model.perks=feat?[structuredClone(feat)]:[];
    for (const [id,n] of Object.entries(chosenBonus(model)??{})) {
        if (Number.isFinite(base[id])) model.attributes[id]=Math.min(20,base[id]+n);
    }
}
