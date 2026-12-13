import {createCharacter} from '../js/character.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {applyChoiceSelection,getChoiceOptions} from '../js/choiceEngine.js';
export const paladinSpecs=['swiety-straznik','msciciel','upadly-paladyn'];
export const paladinStyles=['szermierz','mistrz-broni-ciezkiej','mistrz-dwoch-broni','strzelec','tarczownik','piesciarz'];
export const paladinKits=['paladin-kit','paladin-gold-kit'];
export const paladinSpells=['bless','cure-wounds','detect-magic','searing-smite'];
export function choosePaladin(c,d,suffix,ids){const p=c.pendingChoices.find(p=>p.id.endsWith(':'+suffix));if(!p||!applyChoiceSelection(c,d.abilities,p,ids,d).applied)throw Error(suffix);return reconcileCharacter(c,d);}
export function paladinFixture(d,style='szermierz',kit='paladin-kit',spec='swiety-straznik',spells=paladinSpells){
 let c=createCharacter();Object.assign(c,{name:'Paladyn — '+style,class:d.classes.find(x=>x.id==='paladin'),race:d.races.find(x=>x.id==='halfling'),background:d.backgrounds.find(x=>x.id==='traveler'),perks:[d.perks.find(x=>x.id==='toughness')],attributes:{strength:15,dexterity:10,constitution:13,intelligence:8,wisdom:12,charisma:14}});
 c.equipment.setId=kit;c.loadout=structuredClone(d['equipment-sets'].find(s=>s.id===kit).defaultLoadout);c=reconcileCharacter(c,d);
 for(const [suffix,ids] of [['specialization',['paladin-spec-'+spec]],['fighting-style',['style-'+style]],['weapon-mastery',['mastery-longsword','mastery-javelin']],['divine-spells',spells],['skills',['athletics','religion']]])c=choosePaladin(c,d,suffix,ids);
 for(const p of c.pendingChoices.filter(p=>p.status!=='selected')){if(!applyChoiceSelection(c,d.abilities,p,getChoiceOptions(p,d,c).slice(0,p.requiredCount).map(x=>x.id),d).applied)throw Error(p.id);c=reconcileCharacter(c,d);}
 return c;
}
