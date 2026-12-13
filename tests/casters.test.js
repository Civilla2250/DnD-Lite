import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {casterFixture,casterChoose,fillCasterChoices,remainingClasses} from './casterFixtures.js';
import {calculateCharacterStats} from '../js/statCalculator.js';import {reconcileCharacter} from '../js/catalogState.js';
import {getChoiceOptions,applyChoiceSelection} from '../js/choiceEngine.js';
import {castPreparedSpell,setResource,takeRest,activateInnateMagic,recoverMagic,activateConcentrationAbility,activateForm,convertSorcery,spendAbilityResource} from '../js/classPlay.js';
import {validateCompletion} from '../js/completion.js';import {buildPdfDefinition} from '../js/pdfExport.js';
import {serializeCharacter,parseCharacterFile} from '../js/storage.js';import {validateStudio} from '../js/studioValidation.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n,import.meta.url)));const m=read('manifest.json'),d=Object.fromEntries(Object.entries(m.catalogs).map(([k,v])=>[k,read(v)]));d.config=read(m.config);
const count=(c,id)=>{const r=calculateCharacterStats(c,d).resources.find(r=>r.id===id);return c.playState?.resources?.[c.class.id+':'+id]??r.maximum;};
for(const id of remainingClasses)for(let spec=0;spec<3;spec++)for(let kit=0;kit<(d.classes.find(c=>c.id===id).equipmentSetIds.length||1);kit++)test(`remaining class ${id}/${spec}/${kit}: choices, save and PDF readiness`,()=>{
 const c=casterFixture(d,id,spec,kit),s=calculateCharacterStats(c,d),v=validateCompletion(c,d);
 assert.deepEqual(c.pendingChoices.filter(p=>p.status!=='selected'),[]);assert.ok(Number.isFinite(s.stats.maxHp));assert.ok(Number.isFinite(s.stats.armorClass));
 assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d),c);
 assert.equal(v.valid,true,JSON.stringify(v.issues));
 const pdf=JSON.stringify(buildPdfDefinition(c,d,{draft:!v.valid}));assert.ok(pdf.includes(c.name));assert.equal(pdf.includes('KARTA ROBOCZA'),!v.valid);
 if(!v.valid)assert.throws(()=>buildPdfDefinition(c,d));
 if(s.spellcasting)assert.ok(Number.isFinite(s.spellcasting.saveDc));
 for(const p of c.pendingChoices.filter(p=>p.uniqueSpells))assert.ok(p.selection.every(x=>getChoiceOptions(p,d,c).some(o=>o.id===x)));
});
test('complete PHB cantrip lists, metadata, no preview spells offered in the six standard lists',()=>{
 assert.equal(d.spells.filter(s=>s.creationStatus==='ready'&&s.level===0).length,34);
 for(const id of ['bard','cleric','warlock','druid','wizard','sorcerer']){
  const cls=d.classes.find(c=>c.id===id);assert.deepEqual(cls.spellcasting.allowedLevels,[0,1,2]);
  for(const sid of cls.availableSpellIds){const s=d.spells.find(s=>s.id===sid);assert.equal(s.creationStatus,'ready');for(const key of ['description','components','duration','castingTime','range','sourceUrl'])assert.ok(s[key],sid+' '+key);assert.ok(s.classIds.includes(id));assert.ok(!s.description.includes('Roboczy opis'));}
 }
 assert.equal(d.spells.find(s=>s.id==='spiritual-weapon').concentration,true);assert.equal(d.spells.find(s=>s.id==='barkskin').concentration,false);assert.equal(d.spells.find(s=>s.id==='lesser-restoration').castingTime,'akcja dodatkowa');
});
test('cleric and druid callings grant exactly one extra cantrip and preserve regular choices',()=>{
 for(const [id,calling,n] of [['cleric','cleric-calling-taumaturg',4],['druid','druid-calling-mistyk-natury',3]]){
  let c=casterFixture(d,id),old=c.pendingChoices.find(p=>p.id.endsWith(':cantrips')).selection;
  c=casterChoose(c,d,'calling',[calling]);const p=c.pendingChoices.find(p=>p.id.endsWith(':cantrips'));assert.equal(p.requiredCount,n);assert.deepEqual(p.selection,old);assert.equal(p.status,'pending');
  c=fillCasterChoices(c,d);assert.equal(c.spells.filter(x=>d.spells.find(s=>s.id===x.id).level===0).length,n);
 }
});
test('bonus spells are separate, unique and invalid duplicates remain visible for repair',()=>{
 let c=casterFixture(d,'wizard',1);assert.equal(c.spells.length,15);
 const main=c.pendingChoices.find(p=>p.id==='class:wizard:spells'),extra=c.pendingChoices.find(p=>p.id.endsWith(':bonus-spells'));
 assert.equal(extra.selection.length,4);assert.ok(extra.selection.every(id=>!main.selection.includes(id)));
 assert.equal(applyChoiceSelection(c,d.abilities,extra,[main.selection[0],...extra.selection.slice(1)],d).applied,false);
 extra.selection=[main.selection[0],...extra.selection.slice(1)];c=reconcileCharacter(c,d);
 assert.equal(c.pendingChoices.find(p=>p.id===extra.id).status,'pending');assert.ok(c.catalogNotices.length);assert.equal(validateCompletion(c,d).valid,false);assert.ok(c.spells.some(s=>s.id===main.selection[0]));
 let cleric=casterFixture(d,'cleric');const pool=cleric.pendingChoices.find(p=>p.id==='class:cleric:spells');assert.ok(!getChoiceOptions(pool,d,cleric).some(s=>s.id==='bless'));assert.equal(cleric.spells.length,13);
});
for(let patron=0;patron<3;patron++)for(const pact of ['ostrza','lancucha','zakazanej-wiedzy'])test(`warlock patron ${patron}, pact ${pact}`,()=>{
 const c=casterFixture(d,'warlock',patron,0,{pact:['warlock-pact-'+pact]});
 assert.equal(c.spells.filter(x=>d.spells.find(s=>s.id===x.id).level===0).length,pact==='zakazanej-wiedzy'?5:2);
 assert.equal(validateCompletion(c,d).valid,true);
 assert.ok(castPreparedSpell(c,d,'eldritch-blast','cantrip'));assert.equal(count(c,'spell-slots-2'),2);
 const s=d.spells.find(s=>s.id===c.spells.find(x=>d.spells.find(s=>s.id===x.id).level===1).id);
 assert.ok(castPreparedSpell(c,d,s.id));assert.equal(count(c,'spell-slots-2'),1);assert.equal(c.playState.resources['warlock:spell-slots-1'],undefined);
 assert.ok(recoverMagic(c,d,2));assert.equal(count(c,'spell-slots-2'),2);assert.equal(recoverMagic(c,d,2),false);takeRest(c,d,'short');assert.equal(count(c,'magical-cunning'),0);
});
test('all 28 pact melee profiles use valid attack attributes and never the fighter energy cost',()=>{
 let c=casterFixture(d,'warlock');const p=c.pendingChoices.find(p=>p.id.endsWith(':pact-weapon'));assert.equal(p.optionIds.length,28);
 for(const id of p.optionIds){c=casterChoose(c,d,'pact-weapon',[id]);const a=calculateCharacterStats(c,d).attacks.find(a=>a.name.startsWith('Broń paktu'));assert.equal(a.attributeId,'charisma');assert.equal(a.attackBonus,4);assert.ok(!a.notes.includes('punkt energii'));assert.equal(validateCompletion(c,d).valid,true);}
});
test('at-will invocations grant their spells; removing an invocation preserves independent spell sources',()=>{
 for(const [suffix,spell] of [['pancerz-cieni','mage-armor'],['maska-wielu-twarzy','disguise-self'],['mistyczne-wizje','silent-image'],['nadnaturalny-skok','jump'],['diabelska-wytrzymalosc','false-life']]){
  let c=casterFixture(d,'warlock',0,0,{invocation:['warlock-invocation-'+suffix,'warlock-invocation-nadnaturalny-umysl']});
  assert.ok(c.spells.some(s=>s.id===spell));for(let i=0;i<5;i++)assert.ok(castPreparedSpell(c,d,spell,'at-will'));assert.equal(count(c,'spell-slots-2'),2);
  c=casterChoose(c,d,'invocation',['warlock-invocation-bolesny-pocisk','warlock-invocation-nadnaturalny-umysl']);assert.equal(castPreparedSpell(c,d,spell,'at-will'),false);
 }
});
test('casting modes and upcasting reject invalid costs atomically, keep correct concentration',()=>{
 const c=casterFixture(d,'wizard');c.spells.push({id:'hex',sources:[{type:'legacy',id:'hex'}]});
 assert.ok(castPreparedSpell(c,d,'hex','slot','Wróg',2));assert.equal(count(c,'spell-slots-2'),1);assert.equal(c.playState.concentration.castLevel,2);
 const before=JSON.stringify(c.playState);for(const [id,mode,rank] of [['hex','slot',0],['hex','slot',1.5],['hex','slot',3],['hex','free',null],['hex','cantrip',null],['hex','at-will',null],['hex','ritual',null],['missing','slot',1]])assert.equal(castPreparedSpell(c,d,id,mode,'',rank),false);
 assert.equal(JSON.stringify(c.playState),before);
 c.spells.push({id:'mending',sources:[{type:'legacy',id:'mending'}]});assert.ok(castPreparedSpell(c,d,'mending','cantrip'));assert.equal(c.playState.concentration,null);assert.equal(count(c,'spell-slots-1'),4);
});
test('innate magic, catalog changes and sorcery extra slots survive saves and expire only on long rest',()=>{
 let c=casterFixture(d,'sorcerer');const dc=calculateCharacterStats(c,d).spellcasting.saveDc;
 assert.ok(activateInnateMagic(c,d));assert.equal(activateInnateMagic(c,d),false);assert.equal(count(c,'innate-magic'),1);assert.equal(calculateCharacterStats(c,d).spellcasting.saveDc,dc+1);assert.equal(calculateCharacterStats(c,d).spellcasting.attackAdvantage,true);
 assert.ok(convertSorcery(c,d,2,'to-slot'));assert.equal(count(c,'spell-slots-2'),3);assert.equal(calculateCharacterStats(c,d).resources.find(r=>r.id==='spell-slots-2').maximum,3);assert.equal(count(c,'sorcery-points'),0);
 c=reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d);assert.equal(count(c,'spell-slots-2'),3);takeRest(c,d,'short');assert.equal(count(c,'spell-slots-2'),3);takeRest(c,d,'long');assert.equal(count(c,'spell-slots-2'),2);
 c.class=d.classes.find(c=>c.id==='wizard');c=reconcileCharacter(c,d);assert.equal(c.playState.innateMagicActive,false);assert.equal(activateInnateMagic(c,d),false);
});
test('improvisation spends two independent resources atomically and never learns the spell',()=>{
 let c=casterFixture(d,'wizard',1);const s=d.spells.find(s=>s.classIds?.includes('wizard')&&s.level===2&&s.concentration&&!c.spells.some(x=>x.id===s.id));
 setResource(c,d,'spell-slots-2',0);const before=JSON.stringify(c.playState);assert.equal(castPreparedSpell(c,d,s.id,'improvised','Cel',2),false);assert.equal(JSON.stringify(c.playState),before);
 setResource(c,d,'spell-slots-2',2);assert.ok(castPreparedSpell(c,d,s.id,'improvised','Cel',2));assert.equal(count(c,'magic-improvisation'),1);assert.equal(count(c,'spell-slots-2'),1);assert.ok(!c.spells.some(x=>x.id===s.id));
 c=reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d);assert.equal(c.playState.concentration.spellId,s.id);assert.equal(c.playState.concentration.improvised,true);
 const reduced=structuredClone(d);reduced.spells=reduced.spells.filter(x=>x.id!==s.id);c=reconcileCharacter(c,reduced);assert.equal(c.playState.concentration,null);
});
test('recovery cannot overfill, charges once, and does not automate rest or healing',()=>{
 const c=casterFixture(d,'wizard');c.playState.currentHp=5;assert.equal(recoverMagic(c,d,1),false);assert.equal(count(c,'arcane-recovery'),1);setResource(c,d,'spell-slots-1',3);assert.ok(recoverMagic(c,d,1));assert.equal(count(c,'spell-slots-1'),4);assert.equal(count(c,'arcane-recovery'),0);assert.equal(c.playState.currentHp,5);assert.equal(recoverMagic(c,d,2),false);
});
test('spell and ability concentration share one slot; losing the specialization ends its effect',()=>{
 let c=casterFixture(d,'warlock',2);assert.ok(activateConcentrationAbility(c,d,'warlock-spec-wielki-przedwieczny','Wróg: klątwa cierpienia'));assert.equal(count(c,'ancient-mark'),2);
 assert.ok(castPreparedSpell(c,d,'detect-thoughts'));assert.equal(c.playState.concentration.abilityId,undefined);assert.equal(c.playState.concentration.spellId,'detect-thoughts');
 assert.ok(activateConcentrationAbility(c,d,'warlock-spec-wielki-przedwieczny','Wróg'));assert.equal(c.playState.concentration.spellId,'');
 c=casterChoose(c,d,'specialization',['warlock-spec-piekielny-patron']);assert.equal(c.playState.concentration,null);assert.equal(activateConcentrationAbility(c,d,'warlock-spec-wielki-przedwieczny','Wróg'),false);
});
test('druid animal form blocks new casting without breaking concentration; astral form permits magic',()=>{
 let c=casterFixture(d,'druid',1);assert.ok(castPreparedSpell(c,d,'faerie-fire'));assert.ok(activateForm(c,d,'druid-form-drapieznik'));assert.equal(castPreparedSpell(c,d,'guiding-bolt'),false);assert.equal(c.playState.concentration.spellId,'faerie-fire');
 assert.ok(activateForm(c,d,'druid-form-forma-astralna'));assert.ok(castPreparedSpell(c,d,'guiding-bolt'));assert.equal(c.playState.concentration.spellId,'faerie-fire');
});
test('armor training and shield bonuses follow current class and calling',()=>{
 let c=casterFixture(d,'wizard');c.equipment.items.push({id:'leather-armor'},{id:'shield'});c.loadout={armorId:'leather-armor',shieldId:'shield'};c=reconcileCharacter(c,d);const s=calculateCharacterStats(c,d);assert.equal(s.spellcasting.armorBlocked,true);assert.equal(s.stats.armorClass,11+Math.floor((c.attributes.dexterity-10)/2));
 const known=c.spells[0].id;assert.equal(castPreparedSpell(c,d,known,'cantrip'),false);
 c=casterFixture(d,'cleric',0,0,{calling:['cleric-calling-obronca']});c.equipment.items.push({id:'fighter-heavy-armor'});c.loadout.armorId='fighter-heavy-armor';c=reconcileCharacter(c,d);assert.equal(calculateCharacterStats(c,d).spellcasting.armorBlocked,false);
 c=casterChoose(c,d,'calling',['cleric-calling-taumaturg']);assert.equal(calculateCharacterStats(c,d).spellcasting.armorBlocked,true);
});
test('bard instrument item is granted once and is removed when the kit changes',()=>{
 let c=casterFixture(d,'bard',0,'bard-kit');const instrument=c.pendingChoices.find(p=>p.id==='equipment:bard-kit:instrument').selection[0],tool=d.abilities.find(a=>a.id===instrument).itemIds[0];assert.equal(c.equipment.items.filter(i=>i.id===tool).length,1);
 c.equipment.setId='bard-gold-kit';c=reconcileCharacter(c,d);assert.ok(!c.equipment.items.some(i=>i.id===tool));assert.equal(c.pendingChoices.find(p=>p.id==='class:bard:instruments').selection.length,3);
});
test('approved Bard, Cleric, Artificer and Gunslinger costs use their own pool and cannot go negative',()=>{
 for(const [id,aid,resource] of [['bard','bard-bardowska-inspiracja','inspiration'],['cleric','cleric-boska-iskra','divine-power'],['artificer','artificer-geniusz-wynalazcy','inventor-genius'],['gunslinger','gunslinger-zimna-krew','cool-head']]){const c=casterFixture(d,id);const n=count(c,resource);for(let i=0;i<n;i++)assert.ok(spendAbilityResource(c,d,aid));assert.equal(count(c,resource),0);assert.equal(spendAbilityResource(c,d,aid),false);assert.equal(spendAbilityResource(c,d,'sorcerer-metamagic-dalekie'),false);}
});
test('Studio and save validation reject malformed new fields',()=>{
 assert.deepEqual(validateStudio(d).issues,[]);const bad=structuredClone(d);bad.classes.find(c=>c.id==='warlock').spellcasting.pactSlotLevel=0;bad.abilities.find(a=>a.atWillSpellIds).atWillSpellIds=['missing'];assert.equal(validateStudio(bad).valid,false);
 for(const state of [{innateMagicActive:'yes'},{createdSpellSlots:{'spell-slots-2':-1}},{createdSpellSlots:{'spell-slots-9':1}},{concentration:{spellId:'hex',target:'',ownerClassId:'warlock',castLevel:1.5}}]){const c=casterFixture(d);Object.assign(c.playState,state);assert.throws(()=>parseCharacterFile(JSON.stringify(c)));}
});
for(const cls of d.classes){
 const specs=cls.selectableAbilityPools.find(p=>p.id==='specialization').abilityIds;
 for(const [index,spec] of specs.entries())test('Final character sheet: '+spec,()=>{
  const character=casterFixture(d,cls.id,index);
  const validation=validateCompletion(character,d);
  assert.deepEqual(validation.issues,[]);
  assert.equal(validation.valid,true);
  assert.ok(Object.values(character.abilities).flat().some(a=>a.id===spec));
  const card=JSON.stringify(buildPdfDefinition(character,d));
  assert.ok(!card.includes('KARTA ROBOCZA'));
  assert.ok(card.includes(d.abilities.find(a=>a.id===spec).name));
  assert.equal(new Set(character.spells.map(s=>s.id)).size,character.spells.length);
  if(cls.id==='gunslinger')assert.ok(calculateCharacterStats(character,d).attacks.some(a=>a.name==='Rewolwer'));
 });
}
test('Artificer bonuses follow active schemes and combat mode',()=>{
 let c=casterFixture(d,'artificer',2);
 const stats=()=>calculateCharacterStats(c,d);
 const initial=stats();
 const spell=initial.spellcasting;
 assert.equal(spell.attackBonus,spell.modifier+3);
 assert.equal(c.spells.length,9);
 c=casterChoose(c,d,'active-schemes',['stabilizator','optyka-magiczna','rekawica-telekinetyczna'].map(s=>'artificer-scheme-'+s+'-active'));
 assert.equal(stats().spellcasting.attackBonus,spell.attackBonus-1);
 assert.equal(stats().stats.armorClass,initial.stats.armorClass);
 c=casterChoose(c,d,'armor-model',['artificer-armor-model-infiltrator']);
 assert.equal(stats().stats.armorClass,initial.stats.armorClass-1);
 assert.equal(stats().stats.speed,initial.stats.speed+3);
 c.playState={...c.playState,armorMode:'representative'};
 assert.equal(stats().stats.speed,initial.stats.speed);
});
test('Shadow spells use regular slots and require concentration only when indicated',()=>{
 const c=casterFixture(d,'cleric',2);
 const ids=['slowo-cienia-bol','eksplozja-umyslu','wampiryczne-objecie','psychiczny-horror'];
 for(const [i,id] of ids.entries()){
  const hero=structuredClone(c),slot=i<2?'spell-slots-1':'spell-slots-2',before=count(hero,slot);
  assert.ok(castPreparedSpell(hero,d,id));
  assert.equal(count(hero,slot),before-1);
  assert.equal(hero.playState.concentration?.spellId,i===0||i===3?id:undefined);
 }
});
test('Every specialization still blocks final PDF if equipment is missing',()=>{
 for(const cls of d.classes){
  const c=casterFixture(d,cls.id);
  c.equipment.setId=null;
  const incomplete=reconcileCharacter(c,d);
  assert.equal(validateCompletion(incomplete,d).valid,false,cls.id);
  assert.throws(()=>buildPdfDefinition(incomplete,d));
 }
});
