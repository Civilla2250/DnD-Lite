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
    const concentration = saved?.ownerClassId === cls.id && spells.some(s => s.id === saved.spellId && s.concentration) ? saved : null;
    const armor = catalogs.equipment?.find(i => i.id === character.loadout?.armorId);
    const freeCasts=abilities.map(a=>a.freeSpellCast).filter(rule=>rule&&spells.some(s=>s.id===rule.spellId));
    return {spells, freeCasts, attributeId: casting.attributeId, modifier,
        attackBonus: modifier === null ? null : proficiency + modifier,
        saveDc: modifier === null ? null : 8 + proficiency + modifier,
        concentration, mark, markDice: abilities.find(a => a.huntersMarkDice)?.huntersMarkDice ?? mark?.dice,
        armorBlocked: cls.id === 'ranger' && armor?.armorCategory === 'heavy'};
}

export function reconcileSpellcasting(character, catalogs) {
    const saved = character.playState?.concentration;
    if (saved && !spellcastingDetails(character, catalogs)?.concentration) {
        character.playState.concentration = null;
        character.catalogNotices ??= [];
        character.catalogNotices.push('Zakończono koncentrację: zaklęcie lub jego klasa nie należą już do aktualnego profilu.');
    }
}
