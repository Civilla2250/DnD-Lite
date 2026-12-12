// Pure view of the current catalog: stale saves cannot retain Rage bonuses.
export function rageDetails(character,catalogs){
 const ids=new Set(Object.values(character.abilities??{}).flat().map(a=>typeof a==='string'?a:a.id));
 const owned=(catalogs.abilities??[]).filter(a=>ids.has(a.id));
 const rule=owned.find(a=>a.rageRule)?.rageRule;
 const heavy=catalogs.equipment?.find(i=>i.id===character.loadout?.armorId)?.armorCategory==='heavy';
 return {rule,active:Boolean(rule&&character.playState?.rageActive&&!heavy),heavy,
  hitDice:owned.find(a=>a.rageHitDice)?.rageHitDice,
  temporaryHp:owned.find(a=>a.rageTemporaryHp)?.rageTemporaryHp,
  skillIds:owned.flatMap(a=>a.rageSkillIds??[])};
}
export function endRage(character){
 const s=character.playState;if(!s)return;
 s.rageActive=false;
 if(s.temporaryHpSource==='rage'){s.temporaryHp=0;delete s.temporaryHpSource;}
}
export function reconcileRage(character,catalogs){
 if(character.playState?.rageActive&&!rageDetails(character,catalogs).active)endRage(character);
 if(character.playState?.temporaryHpSource==='rage'&&!rageDetails(character,catalogs).temporaryHp){character.playState.temporaryHp=0;delete character.playState.temporaryHpSource;}
}
