import {applyBackground} from './background.js';
import {createCharacter} from "./character.js";
import {addAbilitySource, grantSourcedItem} from "./abilities.js";
import {installClassChoices, getChoiceOptions, applyChoiceSelection, meetsRequirements} from "./choiceEngine.js";
import {calculateCharacterStats} from "./statCalculator.js";
import {reconcileRage} from './rage.js';
import {reconcileMonk} from './monk.js';
import {reconcileSpellcasting} from './spellcasting.js';

const clone = value => structuredClone(value);
const idOf = value => typeof value === "string" ? value : value?.id;
export function contentStatus(item) {
    return item?.creationStatus ?? (item?.mechanicsStatus === "szkielet" ? "preview" :
        /robocz/.test(item?.mechanicsStatus ?? item?.descriptionStatus ?? "") ? "playtest" : "ready");
}
export function selectionProblem(item, character, kind) {
    if (!item) return "Ten element nie istnieje już w katalogu. Wybierz ponownie.";
    if (contentStatus(item) === "preview") return "Mechanika w przygotowaniu. Możesz obejrzeć opis, ale nie wybrać tego elementu.";
    if (kind === "class" && !Number.isFinite(item.baseHealth)) return "Brakuje zasad zdrowia tej klasy. Wybierz inny profil.";
    if (kind === "equipment" && item.classIds?.length && !item.classIds.includes(character.class?.id)) return "Ten zestaw jest przeznaczony dla innej klasy. Możesz obejrzeć jego zawartość.";
    if (!meetsRequirements(item, character)) return "Postać nie spełnia wymagań tego wyboru. Zmień wybór lub wcześniejsze decyzje.";
    return "";
}
export const statusLabel = item => ({ready: "Gotowe", playtest: "Zasady testowe", preview: "Tylko podgląd — w przygotowaniu"})[contentStatus(item)];

// Rebuild only derived grants using existing engines. Identity, base scores,
// selections and unknown user fields remain intact. Missing choices are retained
// for recovery, never silently replaced by the first available option.
export function reconcileCharacter(saved, catalogs) {
    const model = {...createCharacter(), ...clone(saved)};
    const notices = [];
    model.recoveryEntries = [];
    const recovered = field => (saved.recoveryEntries ?? []).filter(r => r.field === field).map(r => r.entry);
    const retainMissing = (field, entry) => {
        if (!model.recoveryEntries.some(r => r.field === field && idOf(r.entry) === idOf(entry))) model.recoveryEntries.push({field, entry: clone(entry)});
        notices.push("Dawny ręczny wpis nie istnieje w katalogu. Zachowano go w zapisie do odzyskania po przywróceniu definicji.");
    };
    const lookup = (catalog, value) => (catalogs[catalog] ?? []).find(i => i.id === idOf(value));
    const previousChoices = new Map((saved.recoveryChoices ?? []).map(c => [c.id, clone(c)]));
    (saved.pendingChoices ?? []).forEach(c => previousChoices.set(c.id, clone(c)));
    (saved.choiceSelections ?? []).forEach(c => {
        if (!previousChoices.has(c.id)) previousChoices.set(c.id, {...clone(c), selection: c.selectedIds});
    });
    model.abilities = {actions: [], bonusActions: [], reactions: [], passives: []};
    model.statModifiers = []; model.skills = []; model.spells = []; model.resources = [];
    model.expertise = [];
    model.pendingChoices = []; model.choiceSelections = [];
    model.equipment = {setId: saved.equipment?.setId ?? null, items: []};
    const owners = [];
    for (const [field, catalog] of [["race", "races"], ["class", "classes"], ["background", "backgrounds"]]) {
        const current = lookup(catalog, saved[field]);
        model[field] = current ? clone(current) : saved[field] ?? null;
        if (saved[field] && !current) notices.push(`Usunięto z katalogu: ${saved[field].name || "wcześniejszy wybór"}. Wybierz ponownie.`);
        if (current && !selectionProblem(current, model, field)) owners.push([current, field]);
    }
    applyBackground(model,saved,catalogs.perks??[]);
    model.perks = model.perks.map(p => clone(lookup("perks", p) ?? p));
    model.perk = model.perks[0] ?? null;
    const set = lookup("equipment-sets", model.equipment.setId);
    if (set && (!set.classIds?.length || set.classIds.includes(model.class?.id)) && !selectionProblem(set, model)) owners.push([set, "equipment"]);
    else if (model.equipment.setId) notices.push("Poprzedni zestaw wyposażenia nie jest dostępny. Wybierz nowy zestaw.");

    const keepOldKit = set && !set.adventureKit && owners.some(([,type])=>type==='equipment');
    const grant = (item, type, ownerId = item.id, includeItems = true) => {
        const source = {type, id: ownerId};
        addAbilitySource(model, catalogs.abilities, type, ownerId, item.automaticAbilityIds ?? item.abilityIds ?? []);
        for (const id of item.skillIds ?? []) if (lookup("skills", id)) grantSourcedItem(model.skills, id, source, {proficient: true});
        for (const id of item.spellIds ?? []) if (lookup("spells", id)) grantSourcedItem(model.spells, id, source);
        (item.statModifiers ?? []).forEach((m, index) => model.statModifiers.push({...clone(m), itemId: !includeItems ? item.id : undefined, id: `${type}:${ownerId}:${item.id}:${index}`, sources: [source]}));
        for (const resource of item.resourceGrants ?? []) grantSourcedItem(model.resources, resource.id, source, resource);
        for (const choice of item.pendingChoices ?? []) {
            if(type==='background' && choice.step==='equipment' && !keepOldKit) continue;
            const id = `${type}:${ownerId}:${choice.id}`;
            grantSourcedItem(model.pendingChoices, id, source, {...clone(choice), id,
                requiredCount: choice.requiredCount ?? choice.count ?? 0, maximumCount: choice.maximumCount ?? choice.requiredCount ?? choice.count ?? 0});
        }
        if (includeItems && (type!=='background' || keepOldKit)) for (const id of item.itemIds ?? []) {
            const equipment = lookup("equipment", id);
            if (!equipment) continue;
            grantSourcedItem(model.equipment.items, id, source);
            grant(equipment, type, ownerId, false);
        }
    };
    owners.forEach(([item, type]) => grant(item, type));
    if (owners.some(([, type]) => type === "class")) installClassChoices(model, model.class);

    const manual = entry => typeof entry === "string" || !entry?.sources?.length || entry.sources.some(s => s.type === "legacy");
    for (const entry of [...Object.values(saved.abilities ?? {}).flat().filter(manual), ...recovered("abilities")]) {
        if (lookup("abilities", entry)) addAbilitySource(model, catalogs.abilities, "legacy", idOf(entry), [idOf(entry)]);
        else retainMissing("abilities", entry);
    }
    for (const entry of [...(saved.equipment?.items ?? []).filter(manual), ...recovered("equipment")]) {
        const item = lookup("equipment", entry);
        if (!item) { retainMissing("equipment", entry); continue; }
        const alreadyGranted = model.equipment.items.some(i => idOf(i) === item.id);
        grantSourcedItem(model.equipment.items, item.id, {type: "legacy", id: item.id});
        if (!alreadyGranted) grant(item, "legacy", item.id, false);
    }
    for (const entry of (saved.resources ?? []).filter(manual)) grantSourcedItem(model.resources, entry.id, {type: "legacy", id: entry.id}, entry);
    for (const entry of (saved.statModifiers ?? []).filter(m => !m.abilityId && !m.sources?.length)) model.statModifiers.push(clone(entry));

    // Older manually assigned, source-free entries are preserved when valid.
    for (const field of ["skills", "spells"]) for (const entry of [...(saved[field] ?? []), ...recovered(field)]) {
        if (!entry?.sources?.length && lookup(field, entry)) grantSourcedItem(model[field], idOf(entry), {type: "legacy", id: idOf(entry)}, {proficient: field === "skills"});
        else if (entry?.sources?.some(s => s.type === "legacy") && lookup(field, entry)) grantSourcedItem(model[field], idOf(entry), {type: "legacy", id: idOf(entry)}, {proficient: field === "skills"});
        else if (manual(entry) && !lookup(field, entry)) retainMissing(field, entry);
    }
    const grantedPerks = new Set(), grantedAbilities = new Set(), applied = new Map();
    // Monotone passes allow prerequisite choices and nested ability pools to be
    // restored independently of their order. Cycles cannot grant themselves.
    const limit = (catalogs.abilities?.length ?? 0) + (catalogs.perks?.length ?? 0) + previousChoices.size + 2;
    for (let pass = 0; pass < limit; pass++) {
        let changed = false;
        // Selected specialization/pact/form definitions may grant dependent choices,
        // resources and spells. Rebuild them from current catalogs, never snapshots.
        for (const assignment of Object.values(model.abilities).flat()) {
            const item = lookup("abilities", assignment);
            if (!item || grantedAbilities.has(item.id)) continue;
            if (item.skillIds?.length || item.abilityIds?.length || item.spellIds?.length || item.itemIds?.length || item.resourceGrants?.length || item.pendingChoices?.length)
                grant({...item, statModifiers: []}, "ability");
            grantedAbilities.add(item.id); changed = true;
        }
        for (const perk of model.perks) {
            const current = lookup("perks", perk);
            if (!current || grantedPerks.has(perk.id) || selectionProblem(current, model)) continue;
            grant(current, "perk"); grantedPerks.add(perk.id); changed = true;
        }
        for (const choice of [...model.pendingChoices]) {
            for (const [abilityId, count] of Object.entries(choice.countOverrides ?? {})) {
                if (Object.values(model.abilities).flat().some(a => a.id === abilityId)) {
                    choice.requiredCount = count; choice.maximumCount = count;
                }
            }
            const wanted = previousChoices.get(choice.id)?.selection ?? [];
            const available = new Set(getChoiceOptions(choice, catalogs, model).filter(i => contentStatus(i) !== "preview").map(i => i.id));
            const valid = [...new Set(wanted)].filter(id => available.has(id)).slice(0, choice.maximumCount ?? choice.requiredCount ?? 0);
            const signature = JSON.stringify(valid);
            if (applied.get(choice.id) === signature) continue;
            const temporary = {...choice, requiredCount: 0};
            applyChoiceSelection(model, catalogs.abilities, temporary, valid, catalogs);
            const live = model.pendingChoices.find(c => c.id === choice.id);
            if (live) { live.selection = [...wanted]; live.status = "pending"; }
            applied.set(choice.id, signature); changed = true;
        }
        if (!changed) break;
    }
    // Each extra independent grant of the same proficiency earns one replacement.
    // Build these after normal grants so changing a background cannot silently
    // discard a class choice. Replacement grants never generate further pools.
    if (catalogs.config?.duplicateSkillPolicy === "replacement") {
        const duplicates = model.skills.flatMap(skill => {
            const sources = [...new Map((skill.sources ?? []).map(s =>
                [`${s.type}:${s.id}:${s.choiceId ?? ''}`, s])).values()];
            return sources.slice(1).map(source => ({skill, source}));
        });
        for (const {skill, source} of duplicates) {
            const id = `replacement:${skill.id}:${source.type}:${source.id}:${source.choiceId ?? 'direct'}`;
            const choice = {id, label: `Powtórzona biegłość: ${lookup('skills',skill)?.name ?? skill.id} — wybierz inną umiejętność`,
                type: 'skill_proficiency', step: 'skills', optionsSource: 'skills',
                replacesDuplicateSkill: true, requiredCount: 1, maximumCount: 1,
                sources: [{type: source.type, id: source.id}], selection: []};
            model.pendingChoices.push(choice);
            const wanted = previousChoices.get(id)?.selection ?? [];
            const allowed = new Set(getChoiceOptions(choice,catalogs,model).map(i=>i.id));
            applyChoiceSelection(model,catalogs.abilities,{...choice,requiredCount:0},wanted.filter(i=>allowed.has(i)).slice(0,1),catalogs);
        }
    }
    // Replacement proficiency is installed after normal pools. Revalidate expertise
    // now as well, so it can legally refer to that proficiency after save/reload.
    for (const choice of model.pendingChoices.filter(p=>p.type==='skill_expertise')) {
        const wanted = previousChoices.get(choice.id)?.selection ?? [];
        const allowed = new Set(getChoiceOptions(choice,catalogs,model).map(i=>i.id));
        applyChoiceSelection(model,catalogs.abilities,{...choice,requiredCount:0},wanted.filter(i=>allowed.has(i)).slice(0,choice.maximumCount),catalogs);
    }
    for (const choice of model.pendingChoices) {
        choice.selection = previousChoices.get(choice.id)?.selection ?? [];
        const allowed = new Set(getChoiceOptions(choice, catalogs, model).filter(i => contentStatus(i) !== "preview").map(i => i.id));
        const count = new Set(choice.selection).size;
        const invalid = choice.selection.filter(id => !allowed.has(id));
        choice.status = invalid.length || count < choice.requiredCount || count > choice.maximumCount ? "pending" : "selected";
        if (invalid.length || count > choice.maximumCount) notices.push(`${choice.label}: wcześniejszy wybór nie jest już dozwolony. Wybierz ponownie.`);
    }
    model.recoveryChoices = [...previousChoices.values()].filter(c => !model.pendingChoices.some(live => live.id === c.id));
    for (const perk of model.perks) {
        const problem = selectionProblem(lookup("perks", perk), model);
        if (problem) notices.push(`${perk.name || "Talent"}: ${problem}`);
    }
    if (model.recoveryChoices.some(c => c.selection?.length)) notices.push("Część dawnych wyborów nie dotyczy obecnego profilu. Zachowano je w zapisie na wypadek powrotu do wcześniejszych wyborów.");
    model.catalogNotices = [...new Set(notices)];
    // A changed inventory cannot leave a phantom shield affecting defense.
    if (model.loadout) for (const key of ['armorId','shieldId']) {
        const id = model.loadout[key];
        if (id && !model.equipment.items.some(i=>i.id===id)) {
            model.loadout[key] = null;
            model.catalogNotices.push('Poprzednio noszony pancerz lub tarcza nie jest już w wyposażeniu. Sprawdź podsumowanie.');
        }
    }
    reconcileRage(model,catalogs);
    if(set?.includeProficientTool&&owners.some(([item,type])=>item.id===set.id&&type==='equipment')){
        for(const assignment of Object.values(model.abilities).flat()){
            const ability=lookup('abilities',assignment);
            const toolId=ability?.source?.some(s=>s.type==='class' && s.id===model.class?.id) && assignment.sources?.some(s=>s.type==='class'&&s.id===model.class?.id) ? ability.proficientToolId : null;
            if(toolId&&lookup('equipment',toolId))grantSourcedItem(model.equipment.items,toolId,{type:'equipment',id:set.id});
        }
    }
    const definitions = Object.values(model.abilities).flat().map(x=>lookup('abilities',x)).filter(Boolean);
    if (definitions.some(a=>a.includeBackgroundTool)) {
        const tool=definitions.find(a=>a.backgroundTool)?.proficientToolId;
        if(tool && lookup('equipment',tool))grantSourcedItem(model.equipment.items,tool,{type:'background',id:model.background.id});
    }
    reconcileMonk(model,catalogs);
    reconcileSpellcasting(model,catalogs);
    model.stats = calculateCharacterStats(model, catalogs).stats;
    return model;
}
