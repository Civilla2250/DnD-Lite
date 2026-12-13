import {createCharacter} from '../js/character.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {applyChoiceSelection,getChoiceOptions} from '../js/choiceEngine.js';
export const barbarianSpecs=['berserker','nieugiety','zelota'];
export const barbarianKits=['heavy','shield','dual'];
export function barbarianFixture(data,spec='berserker',kit='heavy'){
 let c=createCharacter();Object.assign(c,{name:'Żaneta — '+spec,class:data.classes.find(x=>x.id==='barbarian'),race:data.races.find(x=>x.id==='halfling'),background:data.backgrounds.find(x=>x.id==='traveler'),perks:[data.perks.find(x=>x.id==='toughness')],attributes:{strength:15,dexterity:13,constitution:14,intelligence:8,wisdom:12,charisma:10}});
 const set=data['equipment-sets'].find(s=>s.id===`barbarian-${kit}-kit`);c.equipment.setId=set.id;c.loadout=structuredClone(set.defaultLoadout);c=reconcileCharacter(c,data);
 for(const [suffix,ids] of [['specialization',['barbarian-spec-'+spec]],['skills',['athletics','intimidation','nature']],['weapon-mastery',kit==='dual'?['mastery-shortsword','mastery-scimitar']:['mastery-greatsword','mastery-longsword']]]){
  const p=c.pendingChoices.find(p=>p.id.endsWith(':'+suffix));if(!applyChoiceSelection(c,data.abilities,p,ids,data).applied)throw Error(suffix);c=reconcileCharacter(c,data);
 }
 for(const p of c.pendingChoices.filter(p=>p.status!=='selected')){if(!applyChoiceSelection(c,data.abilities,p,getChoiceOptions(p,data,c).slice(0,p.requiredCount).map(x=>x.id),data).applied)throw Error(p.id);c=reconcileCharacter(c,data);}
 return c;
}
