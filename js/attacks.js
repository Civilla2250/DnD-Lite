import {rageDetails} from './rage.js';
import {monkDetails,isMonkWeapon} from './monk.js';
import {spellcastingDetails} from './spellcasting.js';
// Read-only attack summaries. Dice rolls and situational effects stay at the table.
export function calculateAttacks(character, catalogs, attributes) {
    const active = new Set(Object.values(character.abilities ?? {}).flat().map(a=>a.id));
    const abilities = (catalogs.abilities ?? []).filter(a=>active.has(a.id));
    const rules = abilities.map(a=>a.combatRule).filter(Boolean);
    const bonus = kind => rules.filter(r=>r.kind===kind).reduce((n,r)=>n+(r.value??0),0);
    const proficiency = catalogs.config?.proficiencyBonus?.value ?? 0;
    const best = ids => ids.map(id=>({id,modifier:attributes[id]?.modifier})).filter(a=>Number.isFinite(a.modifier))
        .sort((a,b)=>b.modifier-a.modifier)[0];
    const signed = n => `${n>=0?'+':''}${n}`;
    const rows = [];
    const rage=rageDetails(character,catalogs);
    const monk=monkDetails(character,catalogs);
    const martialDice=dice=>{const sides=/^1k(\d+)$/.exec(dice);return sides&&Number(sides[1])<Number(monk.martial.dice.slice(2))?monk.martial.dice:dice;};
    const masteryFor = kind => abilities.find(a=>kind&&a.mastery?.weaponKind===kind);
    const precision = abilities.map(a=>a.conditionalDamage).filter(p=>p?.kind==='precision').sort((a,b)=>b.count-a.count)[0];
    for (const assignment of character.equipment?.items ?? []) {
        const item = catalogs.equipment?.find(i=>i.id===(typeof assignment==='string'?assignment:assignment.id));
        const profile = item?.weaponProfile;
        if (!profile) continue;
        const martial=monk.enabled&&isMonkWeapon(profile);
        const attribute = best(character.playState?.rageUseStrength&&rage.active&&profile.attributeIds.includes('strength')?['strength']:martial?[...new Set([...profile.attributeIds,monk.martial.attributeId])]:profile.attributeIds);
        if (!attribute) continue;
        const ranged = profile.kind==='ranged';
        const proficient=!monk.martial||profile.category==='simple'||profile.category==='martial'&&profile.light===true;
        const attackBonus = attribute.modifier + (proficient?proficiency:0) + (ranged?bonus('ranged-attack'):0);
        const rageBonus=rage.active&&attribute.id==='strength'?rage.rule.damageBonus:0;
        const damageBonus = attribute.modifier + (!ranged&&profile.hands===1?bonus('one-handed-damage'):0)+rageBonus;
        const notes = [];
        if(!proficient)notes.push('Brak biegłości Mnicha w tej broni; nie doliczono premii z biegłości.');
        if(martial)notes.push('Broń mnicha: Sztuki walki aktywne.');
        if(profile.thrownRange)notes.push(`Rzut bronią: ${profile.thrownRange}/${profile.longRange} m; dalszy zasięg z utrudnieniem.`);
        if(rageBonus)notes.push(`Szał: +${rageBonus} już w obrażeniach trafienia.${rage.hitDice?' W rzeczywistym starciu każde trafienie tą bronią: dodatkowo '+rage.hitDice+'.':''}`);
        const mastery=masteryFor(profile.weaponKind);
        if(mastery)notes.push(mastery.description);
        if(precision&&(ranged||profile.finesse))notes.push(`Precyzyjny atak: +${precision.dice} tylko po spełnieniu warunków, raz na turę (wspólnie dla obu broni).`);
        if(profile.hands===2&&character.loadout?.shieldId)notes.push('Przed użyciem zdejmij tarczę.');
        if(!ranged&&profile.hands===2&&!profile.paired&&bonus('heavy-dice-minimum'))notes.push('Na kościach samej broni wyniki 1 i 2 licz jako 3.');
        const dice=martial?martialDice(item.damage.dice):item.damage.dice;
        rows.push({name:item.name,attackBonus,damage:`${dice} ${signed(damageBonus)}`,range:profile.range??null,
            attributeId:attribute.id,notes:notes.join(' ')});
        if(profile.versatileDice)rows.push({name:item.name+' — oburącz',attackBonus,damage:`${martial?martialDice(profile.versatileDice):profile.versatileDice} ${signed(damageBonus-(!ranged&&profile.hands===1?bonus('one-handed-damage'):0))}`,attributeId:attribute.id,notes:'Tylko atak wręcz, obie ręce wolne od tarczy. '+notes.join(' ')});
        if(profile.paired){
            const modifier = rules.some(r=>r.kind==='offhand-modifier')?attribute.modifier:Math.min(0,attribute.modifier);
            const offhand=masteryFor(profile.offhandWeaponKind);
            const offhandNotes=notes.filter(n=>!mastery||n!==mastery.description);
            if(offhand&&offhand.mastery.effect!=='nick')offhandNotes.push(offhand.description);
            rows.push({name:profile.offhandName??'Druga lekka broń',attackBonus,damage:`${dice} ${signed(modifier+rageBonus)}`,attributeId:attribute.id,
                notes:(offhand?.mastery.effect==='nick'?'Nick: w ramach akcji Atak zamiast akcji dodatkowej, raz na turę; bez trzeciego ataku. ':'Akcja dodatkowa. ')+offhandNotes.join(' ')});
        }
    }
    const unarmed = rules.find(r=>r.kind==='unarmed');
    if(monk.martial){const a=best(monk.enabled?['strength',monk.martial.attributeId]:['strength']);if(a){
        const element=monk.elementActive?monk.element.elementEmpowerment:null;
        rows.push({name:'Cios bez broni',attackBonus:a.modifier+proficiency,damage:monk.enabled?`${monk.martial.dice} ${signed(a.modifier)}`:String(Math.max(0,1+a.modifier)),attributeId:a.id,range:element?.reach??1.5,
            notes:(monk.enabled?'Sztuki walki: 1 cios jako akcja dodatkowa bez Ki albo 2 ciosy Gradu za 1 Ki. Wybierz jedną opcję.':'Sztuki walki wyłączone: zwykły cios 1 + Siła. Brak dodatkowego ciosu ze Sztuk walki.')+
             (monk.combinationDice?` Kombinacja: +${monk.combinationDice} przy drugim trafieniu tego samego celu bez broni w swojej turze, raz na turę.`:'')+
             (element?` Możesz wybrać obrażenia ${element.damageType}. ${monk.element.description}`:'')});
    }}
    if(unarmed){const a=best([unarmed.attributeId]);if(a)rows.push({name:'Cios bez broni',attackBonus:a.modifier+proficiency,
        damage:`${unarmed.dice} ${signed(a.modifier)}`,attributeId:a.id,notes:'Tylko bez broni i tarczy. Pancerz jest dozwolony.'});}
    for(const ability of abilities.filter(a=>a.attackProfile)){
        const p=ability.attackProfile,a=best(p.attributeIds);if(!a)continue;
        rows.push({name:ability.name,attackBonus:a.modifier+proficiency,damage:`${p.dice}${p.addDamageModifier?' '+signed(a.modifier):''} ${p.damageType}`,
            attributeId:a.id,range:p.range,notes:p.notes??'Zastępuje 1 atak. Koszt: 1 punkt energii, również przy pudle. Bez premii stylów broni.'});
    }
    const casting=spellcastingDetails(character,catalogs);
    if(casting?.mark&&casting.concentration?.spellId===casting.mark.spellId){
        for(const row of rows)row.notes+=` Znak łowcy: +${casting.markDice} od mocy wyłącznie przy Twoim trafieniu oznaczonego celu (${casting.concentration.target}) rzutem ataku. Premia warunkowa, nie wliczona w bazowe obrażenia.`;
    }
    return rows;
}
