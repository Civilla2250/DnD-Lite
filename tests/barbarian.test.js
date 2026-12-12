import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {barbarianFixture,barbarianSpecs,barbarianKits} from './barbarianFixtures.js';
import {fighterFixture,chooseFighter} from './fighterFixtures.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {calculateCharacterStats} from '../js/statCalculator.js';
import {startRage,endRage,recordRageAttack,grantTemporaryHp,setResource} from '../js/classPlay.js';
import {validateCompletion} from '../js/completion.js';import {buildPdfDefinition} from '../js/pdfExport.js';
import {parseCharacterFile,serializeCharacter,validateCharacterData} from '../js/storage.js';
import {validateStudio} from '../js/studioValidation.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n,import.meta.url)));
const m=read('manifest.json'),d=Object.fromEntries(Object.entries(m.catalogs).map(([k,v])=>[k,read(v)]));d.config=read(m.config);
for(const spec of barbarianSpecs)for(const kit of barbarianKits)test(`barbarian complete: ${spec}/${kit}`,()=>{
 let c=barbarianFixture(d,spec,kit);assert.deepEqual(validateCompletion(c,d).issues,[]);assert.equal(c.stats.armorClass,kit==='shield'?15:13);assert.equal(c.stats.maxHp,34);
 const normal=calculateCharacterStats(c,d);assert.equal(normal.attacks[0].damage,kit==='heavy'?'2k6 +2':kit==='dual'?'1k6 +2':'1k8 +2');
 assert.equal(startRage(c,d),true);assert.equal(startRage(c,d),false);const active=calculateCharacterStats(c,d);assert.equal(active.attacks[0].damage,kit==='heavy'?'2k6 +4':kit==='dual'?'1k6 +4':'1k8 +4');assert.equal(active.attacks[0].notes.includes('dodatkowo 1k4'),spec==='berserker');
 if(kit==='dual'){assert.equal(active.attacks[1].damage,'1k6 +2');assert.ok(active.attacks[1].notes.includes('Nick:'));}
 assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d),c);
 const pdf=JSON.stringify(buildPdfDefinition(c,d).content);assert.ok(pdf.includes('AKTYWNY'));assert.ok(!pdf.includes('KARTA ROBOCZA'));
 endRage(c);assert.equal(calculateCharacterStats(c,d).attacks[0].damage,normal.attacks[0].damage);
});
test('rage: free roam, exhausted resource, temporary HP source and specialization change',()=>{
 let c=barbarianFixture(d,'nieugiety');assert.ok(startRage(c,d));assert.ok(recordRageAttack(c,d));assert.equal(c.playState.temporaryHp,3);recordRageAttack(c,d);assert.equal(c.playState.temporaryHp,3);endRage(c);assert.equal(c.playState.temporaryHp,0);
 startRage(c,d);recordRageAttack(c,d);grantTemporaryHp(c,8);endRage(c);assert.equal(c.playState.temporaryHp,8);
 startRage(c,d);recordRageAttack(c,d);assert.equal(c.playState.temporaryHp,8);endRage(c);assert.equal(startRage(c,d),false);
 setResource(c,d,'rage',1);startRage(c,d);c.class=d.classes.find(x=>x.id==='fighter');c=reconcileCharacter(c,d);assert.equal(c.playState.rageActive,false);assert.equal(c.playState.temporaryHp,8);
});
test('rage: heavy armor ends Rage permanently, not reactivated when removed',()=>{
 let c=barbarianFixture(d,'nieugiety');startRage(c,d);recordRageAttack(c,d);c.equipment.items.push({id:'fighter-heavy-armor'});c.loadout.armorId='fighter-heavy-armor';
 assert.equal(calculateCharacterStats(c,d).rage.active,false);assert.equal(startRage(c,d),false);c=reconcileCharacter(c,d);assert.equal(c.playState.rageActive,false);assert.equal(c.playState.temporaryHp,0);c.loadout.armorId=null;assert.equal(calculateCharacterStats(c,d).rage.active,false);
});
test('rage: optional Strength for finesse and skills, no ranged Dexterity bonus',()=>{
 const c=barbarianFixture(d,'berserker','dual');c.attributes.dexterity=18;const before=calculateCharacterStats(c,d);startRage(c,d);assert.equal(calculateCharacterStats(c,d).attacks[0].damage,'1k6 +4');c.playState.rageUseStrength=true;const during=calculateCharacterStats(c,d);assert.equal(during.attacks[0].attributeId,'strength');assert.equal(during.skills.stealth,before.skills.stealth-2);endRage(c);assert.equal(calculateCharacterStats(c,d).skills.stealth,before.skills.stealth);
 c.equipment.items.push({id:'fighter-bow'});startRage(c,d);assert.equal(calculateCharacterStats(c,d).attacks.find(a=>a.name==='Łuk').damage,'1k8 +4');
});
test('fighter: mastery selection, matching weapon, Graze excludes bonuses and Nick moves offhand',()=>{
 let c=fighterFixture(d,'style-mistrz-dwoch-broni');c=chooseFighter(c,d,'weapon-mastery',['mastery-shortsword','mastery-scimitar','mastery-greatsword']);let a=calculateCharacterStats(c,d).attacks;assert.ok(a[1].notes.includes('Nick:'));assert.equal(a[1].damage,'1k6 +2');
 c.equipment.items.push({id:'fighter-greatsword'});a=calculateCharacterStats(c,d).attacks;assert.ok(a.find(x=>x.name==='Broń dwuręczna').notes.includes('Graze:'));
 c=chooseFighter(c,d,'weapon-mastery',['mastery-longsword','mastery-rapier','mastery-longbow']);assert.ok(!calculateCharacterStats(c,d).attacks[1].notes.includes('Nick:'));
});
test('new catalog fields validate, malformed Rage and saves rejected',()=>{
 assert.deepEqual(validateStudio(d).issues,[]);const bad=structuredClone(d);bad.abilities.find(a=>a.rageRule).rageRule.damageBonus='2';assert.equal(validateStudio(bad).valid,false);
 const c=barbarianFixture(d);c.playState={rageActive:'yes'};assert.equal(validateCharacterData(c).valid,false);
});
