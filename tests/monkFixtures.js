import {createCharacter} from '../js/character.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {applyChoiceSelection,getChoiceOptions} from '../js/choiceEngine.js';
export const monkProfiles=['mistrz-piesci','mistrz-rownowagi','ogien','woda','ziemia','powietrze'];
export const monkKits=['monk-kit','monk-gold-kit'];
export function chooseMonk(c,d,suffix,ids){const p=c.pendingChoices.find(p=>p.id.endsWith(':'+suffix));if(!p||!applyChoiceSelection(c,d.abilities,p,ids,d).applied)throw Error(suffix);return reconcileCharacter(c,d);}
export function monkFixture(d,profile='mistrz-piesci',kit='monk-kit',tool='monk-proficiency-flute'){
 let c=createCharacter();Object.assign(c,{name:'Łucja — Mnich '+profile,class:d.classes.find(x=>x.id==='monk'),race:d.races.find(x=>x.id==='halfling'),background:d.backgrounds.find(x=>x.id==='traveler'),perks:[d.perks.find(x=>x.id==='toughness')],attributes:{strength:10,dexterity:15,constitution:13,intelligence:8,wisdom:14,charisma:12}});
 c.equipment.setId=kit;c.loadout=structuredClone(d['equipment-sets'].find(s=>s.id===kit).defaultLoadout);c=reconcileCharacter(c,d);
 const element=!profile.startsWith('mistrz-');
 c=chooseMonk(c,d,'specialization',['monk-spec-'+(element?'mistrz-zywiolow':profile)]);c=chooseMonk(c,d,'skills',['acrobatics','stealth']);c=chooseMonk(c,d,'tool-proficiency',[tool]);
 if(element)c=chooseMonk(c,d,'element',['monk-element-'+profile]);
 for(const p of c.pendingChoices.filter(p=>p.status!=='selected')){if(!applyChoiceSelection(c,d.abilities,p,getChoiceOptions(p,d,c).slice(0,p.requiredCount).map(x=>x.id),d).applied)throw Error(p.id);c=reconcileCharacter(c,d);}
 return c;
}
