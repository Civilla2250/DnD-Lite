export function monkDetails(character,catalogs){
 const ids=new Set(Object.values(character.abilities??{}).flat().map(x=>typeof x==='string'?x:x.id));
 const owned=(catalogs.abilities??[]).filter(a=>ids.has(a.id));
 const martial=owned.find(a=>a.martialArts)?.martialArts;
 const element=owned.find(a=>a.elementEmpowerment);
 return {martial,enabled:Boolean(martial&&!character.loadout?.armorId&&!character.loadout?.shieldId&&!character.playState?.monkNonMonkWeapon),
  element,elementActive:Boolean(martial&&element&&character.playState?.activeMonkElementId===element.id),
  combinationDice:owned.find(a=>a.monkCombinationDice)?.monkCombinationDice,
  deflect:owned.find(a=>a.deflectAttack)?.deflectAttack};
}
export const isMonkWeapon=p=>p?.kind==='melee'&&(p.category==='simple'||p.category==='martial'&&p.light===true);
export function reconcileMonk(character,catalogs){
 const m=monkDetails(character,catalogs),s=character.playState;
 if(s?.activeMonkElementId&&!m.elementActive)s.activeMonkElementId=null;
}
