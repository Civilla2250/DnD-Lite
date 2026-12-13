import {createCharacter} from '../js/character.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {applyChoiceSelection,getChoiceOptions} from '../js/choiceEngine.js';

export const fighterStyles=['style-szermierz','style-mistrz-broni-ciezkiej','style-mistrz-dwoch-broni','style-strzelec','style-tarczownik','style-piesciarz'];
export const fighterSpecs=['fighter-spec-taktyk','fighter-spec-obronca','fighter-spec-magiczny-rycerz'];
export function chooseFighter(c,data,suffix,ids){
 const choice=c.pendingChoices.find(p=>p.id.endsWith(':'+suffix));
 if(!choice)throw Error('Missing pool '+suffix);
 const result=applyChoiceSelection(c,data.abilities,choice,ids,data);if(!result.applied)throw Error(result.message);
 return reconcileCharacter(c,data);
}
export function fighterFixture(data,style=fighterStyles[0],spec=fighterSpecs[0]){
 let c=createCharacter();
 Object.assign(c,{name:'Żaneta — '+data.abilities.find(a=>a.id===spec).name+' / '+data.abilities.find(a=>a.id===style).name,
  race:data.races.find(r=>r.id==='halfling'),class:data.classes.find(r=>r.id==='fighter'),background:data.backgrounds.find(r=>r.id==='traveler'),
  attributes:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},perks:[data.perks.find(r=>r.id==='toughness')]});
 const kit=data['equipment-sets'].find(k=>k.classIds?.includes('fighter')&&k.recommendedStyleIds?.includes(style));
 c.equipment.setId=kit.id;c.loadout=structuredClone(kit.defaultLoadout);
 c=reconcileCharacter(c,data);c=chooseFighter(c,data,'specialization',[spec]);c=chooseFighter(c,data,'fighting-style',[style]);
 c=chooseFighter(c,data,'skills',['athletics','perception']);
 const weaponKinds=[...new Set(kit.itemIds.flatMap(id=>{const p=data.equipment.find(i=>i.id===id)?.weaponProfile;return [p?.weaponKind,p?.offhandWeaponKind].filter(Boolean);})), 'longsword','greatsword','longbow'];
 c=chooseFighter(c,data,'weapon-mastery',[...new Set(weaponKinds)].slice(0,3).map(k=>'mastery-'+k));
 for(const p of c.pendingChoices.filter(p=>p.status!=='selected')){
  const options=getChoiceOptions(p,data,c).slice(0,p.requiredCount).map(x=>x.id);
  c=chooseFighter(c,data,p.id.split(':').at(-1),options);
 }
 return c;
}
