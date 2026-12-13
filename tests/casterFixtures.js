import {createCharacter} from '../js/character.js';
import {reconcileCharacter,contentStatus} from '../js/catalogState.js';
import {applyChoiceSelection,getChoiceOptions} from '../js/choiceEngine.js';
export const remainingClasses=['bard','cleric','warlock','druid','wizard','sorcerer','artificer','gunslinger'];
export function casterChoose(c,d,suffix,ids){const p=c.pendingChoices.find(p=>p.id.endsWith(':'+suffix));if(!p)throw Error('Missing pool '+suffix);const r=applyChoiceSelection(c,d.abilities,p,ids,d);if(!r.applied)throw Error(suffix+': '+r.message);return reconcileCharacter(c,d);}
export function fillCasterChoices(c,d){
 for(let pass=0;pass<15;pass++){
  let changed=false;
  for(const old of [...c.pendingChoices]){const p=c.pendingChoices.find(p=>p.id===old.id);if(!p||p.status==='selected')continue;
   const options=getChoiceOptions(p,d,c).filter(i=>contentStatus(i)!=='preview');
   if(options.length<p.requiredCount)continue;
   const ids=options.slice(0,p.requiredCount).map(x=>x.id);
   if(applyChoiceSelection(c,d.abilities,p,ids,d).applied){c=reconcileCharacter(c,d);changed=true;}
  }
  if(!changed)break;
 }
 return c;
}
export function casterFixture(d,id='wizard',specIndex=0,kitIndex=0,overrides={}){
 let c=createCharacter();const cls=d.classes.find(x=>x.id===id);
 const scores=[15,14,13,12,10,8],order=[...(cls.suggestedAttributes??[]),...d.attributes.map(a=>a.id)].filter((x,i,a)=>a.indexOf(x)===i);
 Object.assign(c,{name:cls.name+' — profil regresji',class:cls,race:d.races.find(x=>x.id==='halfling'),background:d.backgrounds.find(x=>x.id==='traveler'),perks:[d.perks.find(x=>x.id==='toughness')],attributes:Object.fromEntries(order.map((a,i)=>[a,scores[i]]))});
 const kit=d['equipment-sets'].find(s=>s.id===(typeof kitIndex==="string"?kitIndex:cls.equipmentSetIds[kitIndex]));if(kit){c.equipment.setId=kit.id;c.loadout=structuredClone(kit.defaultLoadout??{armorId:null,shieldId:null});}
 c=reconcileCharacter(c,d);c=casterChoose(c,d,'specialization',[cls.selectableAbilityPools.find(p=>p.id==='specialization').abilityIds[specIndex]]);
 for(const [suffix,ids] of Object.entries(overrides))c=casterChoose(c,d,suffix,ids);
 return fillCasterChoices(c,d);
}
