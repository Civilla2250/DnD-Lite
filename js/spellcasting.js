const idOf = value => typeof value === 'string' ? value : value?.id;

// Derived solely from current catalog definitions; saved spell snapshots are not rules.
export function spellcastingDetails(character, catalogs) {
    const cls = catalogs.classes?.find(c => c.id === character.class?.id);
    const casting = cls?.spellcasting;
    if (!casting?.enabled) return null;
    const ids = new Set((character.spells ?? []).map(idOf));
    const spells = (catalogs.spells ?? []).filter(s => ids.has(s.id) && s.creationStatus === 'ready' &&
        casting.allowedLevels?.includes(s.level));
    const owned = new Set(Object.values(character.abilities ?? {}).flat().map(idOf));
    const abilities = (catalogs.abilities ?? []).filter(a => owned.has(a.id));
    const markRule = abilities.find(a => a.huntersMark)?.huntersMark;
    const mark = spells.some(s=>s.id===markRule?.spellId) ? markRule : null;
    const score = character.attributes?.[casting.attributeId];
    const modifier = Number.isFinite(score) ? Math.floor((score - 10) / 2) : null;
    const proficiency = catalogs.config?.proficiencyBonus?.value ?? 0;
    const saved = character.playState?.concentration;
    const concentration = saved?.ownerClassId === cls.id && (spells.some(s => s.id === saved.spellId && s.concentration) ||
        (saved.improvised && casting.improvisationResourceId && catalogs.spells?.some(s=>s.id===saved.spellId&&s.concentration&&s.classIds?.includes(cls.id)&&casting.allowedLevels.includes(s.level))) ||
        abilities.some(a=>a.id===saved.abilityId&&a.concentrationEffect)) ? saved : null;
    const armor = catalogs.equipment?.find(i => i.id === character.loadout?.armorId);
    const freeCasts=abilities.map(a=>a.freeSpellCast).filter(rule=>rule&&spells.some(s=>s.id===rule.spellId));
    const atWillSpells=abilities.flatMap(a=>a.atWillSpellIds??[]).filter(id=>spells.some(s=>s.id===id));
    const armorTraining=[...(cls.armorTraining??[]),...abilities.flatMap(a=>a.armorTraining??[])];
    const form=abilities.find(a=>a.id===character.playState?.activeFormId);
    const innateActive=Boolean(casting.innateResourceId&&character.playState?.innateMagicActive);
    return {spells, freeCasts, attributeId: casting.attributeId, modifier,
        atWillSpells, pactSlotLevel:casting.pactSlotLevel, innateActive,
        attackAdvantage:innateActive, improvisationResourceId:casting.improvisationResourceId,
        formBlocked:Boolean(form?.blocksSpellcasting),
        attackBonus: modifier === null ? null : proficiency + modifier + abilities.reduce((sum,a)=>sum+(a.spellAttackBonus??0),0),
        saveDc: modifier === null ? null : 8 + proficiency + modifier + (innateActive?1:0),
        concentration, mark, markDice: abilities.find(a => a.huntersMarkDice)?.huntersMarkDice ?? mark?.dice,
        armorBlocked: cls.armorTraining ? Boolean(armor && !armorTraining.includes(armor.armorCategory)) : cls.id === 'ranger' && armor?.armorCategory === 'heavy'};
}

export function reconcileSpellcasting(character, catalogs) {
    const cls=catalogs.classes?.find(c=>c.id===character.class?.id);
    if(character.playState?.innateMagicActive&&!cls?.spellcasting?.innateResourceId)character.playState.innateMagicActive=false;
    const saved = character.playState?.concentration;
    if (saved && !spellcastingDetails(character, catalogs)?.concentration) {
        character.playState.concentration = null;
        character.catalogNotices ??= [];
        character.catalogNotices.push('Zakończono koncentrację: zaklęcie lub jego klasa nie należą już do aktualnego profilu.');
    }
}
