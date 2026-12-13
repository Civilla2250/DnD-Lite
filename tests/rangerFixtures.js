import {createCharacter} from '../js/character.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {applyChoiceSelection,getChoiceOptions} from '../js/choiceEngine.js';
export const rangerKits=['ranger-kit','ranger-gold-kit'];
export const rangerStyles=['szermierz','mistrz-broni-ciezkiej','mistrz-dwoch-broni','strzelec','tarczownik','piesciarz'];
export const rangerSpells=['cure-wounds','detect-magic','ensnaring-strike','hail-of-thorns'];
export function chooseRanger(c,d,suffix,ids){const p=c.pendingChoices.find(p=>p.id.endsWith(':'+suffix));if(!p||!applyChoiceSelection(c,d.abilities,p,ids,d).applied)throw Error(suffix);return reconcileCharacter(c,d);}
export function rangerFixture(d,style='strzelec',kit='ranger-kit',spec='lowca-potworow',spells=rangerSpells){
 let c=createCharacter();Object.assign(c,{name:'Łowca — '+style,class:d.classes.find(x=>x.id==='ranger'),race:d.races.find(x=>x.id==='halfling'),background:d.backgrounds.find(x=>x.id==='traveler'),perks:[d.perks.find(x=>x.id==='toughness')],attributes:{strength:10,dexterity:15,constitution:13,intelligence:8,wisdom:14,charisma:12}});
 c.equipment.setId=kit;c.loadout=structuredClone(d['equipment-sets'].find(s=>s.id===kit).defaultLoadout);c=reconcileCharacter(c,d);
 for(const [suffix,ids] of [['specialization',['ranger-spec-'+spec]],['fighting-style',['style-'+style]],['weapon-mastery',['mastery-longbow','mastery-scimitar']],['languages',['language-giant','language-goblin']],['nature-spells',spells],['skills',['perception','stealth','nature']],['expertise',['stealth']]])c=chooseRanger(c,d,suffix,ids);
 for(const p of c.pendingChoices.filter(p=>p.status!=='selected')){if(!applyChoiceSelection(c,d.abilities,p,getChoiceOptions(p,d,c).slice(0,p.requiredCount).map(x=>x.id),d).applied)throw Error(p.id);c=reconcileCharacter(c,d);}
 return c;
}
