import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCharacter} from '../js/character.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {applyChoiceSelection} from '../js/choiceEngine.js';
import {calculateCharacterStats} from '../js/statCalculator.js';
import {buildPdfDefinition} from '../js/pdfExport.js';
import {setResource,takeRest,remainingResource} from '../js/classPlay.js';
import {serializeCharacter,parseCharacterFile} from '../js/storage.js';
import {validateCompletion} from '../js/completion.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n,import.meta.url)));
const m=read('manifest.json'),data=Object.fromEntries(Object.entries(m.catalogs).map(([k,v])=>[k,read(v)]));data.config=read(m.config);
function select(c,suffix,ids){const p=c.pendingChoices.find(p=>p.id.endsWith(':'+suffix));assert.ok(p);assert.equal(applyChoiceSelection(c,data.abilities,p,ids,data).applied,true);return reconcileCharacter(c,data);}
function model(spec){let c=createCharacter();Object.assign(c,{name:'Łucja',class:data.classes.find(x=>x.id==='rogue'),race:data.races.find(x=>x.id==='halfling'),background:data.backgrounds.find(x=>x.id==='traveler'),perks:[data.perks.find(x=>x.id==='toughness')],attributes:{strength:10,dexterity:15,constitution:14,intelligence:13,wisdom:12,charisma:8}});c=reconcileCharacter(c,data);c=select(c,'specialization',['rogue-spec-'+spec]);c=select(c,'skills',['acrobatics','stealth','sleight-of-hand','investigation']);return select(c,'expertise',['stealth','investigation']);}
for(const spec of ['skrytobojca','zlodziej','iluzjonista'])test('rogue: '+spec+' stats, expertise, save and printable rules',()=>{
 const c=model(spec),s=calculateCharacterStats(c,data);assert.equal(s.stats.maxHp,26);assert.equal(s.stats.speed,spec==='zlodziej'?12:9);assert.equal(s.skills.stealth,6);assert.equal(s.skills.investigation,5);
 assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(c)),data),c);
 const text=JSON.stringify(buildPdfDefinition(c,data,{draft:true}).content);assert.ok(text.includes('Ekspertyza'));
 if(spec==='iluzjonista'){assert.equal(s.difficultyClasses[0].value,11);assert.ok(text.includes('Iluzoryczny sobowtór'));assert.ok(c.abilities.reactions.some(a=>a.id==='rogue-illusory-double'));assert.ok(c.abilities.bonusActions.some(a=>a.id==='rogue-mage-hand'));}
 if(spec==='skrytobojca')assert.equal(s.initiativeAdvantage,true);
});
test('rogue: precision is conditional, only finesse/ranged, assassin replaces dice',()=>{
 let c=model('skrytobojca');c.equipment.items=['fighter-rapier','fighter-sword','fighter-bow','fighter-paired-blades'].map(id=>({id}));c=reconcileCharacter(c,data);
 let attacks=calculateCharacterStats(c,data).attacks;assert.ok(attacks.find(a=>a.name==='Broń szermiercza').notes.includes('+3k6'));assert.ok(!attacks.find(a=>a.name==='Miecz jednoręczny').notes.includes('Precyzyjny'));
 assert.equal(attacks.find(a=>a.name==='Druga lekka broń').damage,'1k6 +0');assert.equal(attacks.find(a=>a.name==='Łuk').damage,'1k8 +2');
 c=select(c,'specialization',['rogue-spec-zlodziej']);attacks=calculateCharacterStats(c,data).attacks;assert.ok(attacks.find(a=>a.name==='Łuk').notes.includes('+2k6'));assert.equal(calculateCharacterStats(c,data).initiativeAdvantage,false);
});
test('rogue: expertise in replacement skill survives rebuild and is removed with prerequisite',()=>{
 let c=model('zlodziej');c.background=data.backgrounds.find(x=>x.id==='apprentice');c=reconcileCharacter(c,data);const p=c.pendingChoices.find(p=>p.replacesDuplicateSkill);assert.ok(p);
 assert.equal(applyChoiceSelection(c,data.abilities,p,['arcana'],data).applied,true);c=reconcileCharacter(c,data);c=select(c,'expertise',['stealth','arcana']);
 assert.equal(calculateCharacterStats(c,data).skills.arcana,5);const restored=reconcileCharacter(c,data);assert.equal(calculateCharacterStats(restored,data).skills.arcana,5);assert.deepEqual(restored,c);
 c.background=data.backgrounds.find(x=>x.id==='traveler');c=reconcileCharacter(c,data);assert.ok(!c.expertise.some(x=>x.id==='arcana'));assert.equal(c.pendingChoices.find(p=>p.type==='skill_expertise').status,'pending');
});
test('rogue: double uses can be set manually; baseline rests and specialization changes',()=>{
 let c=model('iluzjonista');setResource(c,data,'illusory-double',1);takeRest(c,data,'short');assert.equal(remainingResource(c,calculateCharacterStats(c,data).resources[0]),1);takeRest(c,data,'long');assert.equal(remainingResource(c,calculateCharacterStats(c,data).resources[0]),3);
 c=select(c,'specialization',['rogue-spec-skrytobojca']);assert.equal(c.resources.length,0);assert.equal(calculateCharacterStats(c,data).difficultyClasses.length,0);assert.ok(!Object.values(c.abilities).flat().some(x=>x.id==='rogue-mage-hand'));
});
for(const spec of ['skrytobojca','zlodziej','iluzjonista'])for(const kit of ['rogue-finesse-kit','rogue-dual-kit','rogue-ranged-kit'])test(`rogue complete: ${spec}/${kit}`,()=>{
 let c=model(spec);c=select(c,'weapon-mastery',['mastery-shortsword','mastery-scimitar']);c=select(c,'language',['language-draconic']);
 c.equipment.setId=kit;c.loadout=structuredClone(data['equipment-sets'].find(s=>s.id===kit).defaultLoadout);c=reconcileCharacter(c,data);
 assert.deepEqual(validateCompletion(c,data).issues,[]);assert.equal(c.stats.armorClass,13);
 const text=JSON.stringify(buildPdfDefinition(c,data).content);assert.ok(text.includes('Żargon złodziejski'));assert.ok(text.includes('Język: Smoczy'));assert.ok(!text.includes('KARTA ROBOCZA'));
 if(kit==='rogue-dual-kit'){const offhand=calculateCharacterStats(c,data).attacks.find(a=>a.name==='Sejmitar');assert.equal(offhand.damage,'1k6 +0');assert.ok(offhand.notes.includes('Nick:'));assert.ok(!offhand.notes.includes('następny atak przeciw'));}
 assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(c)),data),c);
});
test('rogue mastery: two distinct proficient weapon kinds; no mastery effects without selection',()=>{
 let c=model('skrytobojca'),p=c.pendingChoices.find(p=>p.id.endsWith(':weapon-mastery'));assert.equal(p.optionIds.length,19);
 assert.equal(applyChoiceSelection(c,data.abilities,p,['mastery-rapier','mastery-rapier'],data).applied,false);
 assert.equal(applyChoiceSelection(c,data.abilities,p,['mastery-rapier','style-strzelec'],data).applied,false);
 c.equipment.setId='rogue-dual-kit';c=reconcileCharacter(c,data);let a=calculateCharacterStats(c,data).attacks.find(a=>a.name==='Sejmitar');assert.ok(a.notes.startsWith('Akcja dodatkowa.'));
 c=select(c,'weapon-mastery',['mastery-shortsword','mastery-scimitar']);a=calculateCharacterStats(c,data).attacks.find(a=>a.name==='Sejmitar');assert.ok(a.notes.startsWith('Nick:'));
 c=select(c,'weapon-mastery',['mastery-rapier','mastery-shortbow']);assert.ok(calculateCharacterStats(c,data).attacks.find(a=>a.name==='Sejmitar').notes.startsWith('Akcja dodatkowa.'));
});
