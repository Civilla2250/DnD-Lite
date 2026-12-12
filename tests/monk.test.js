import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {monkFixture,monkProfiles,monkKits,chooseMonk} from './monkFixtures.js';
import {calculateCharacterStats} from '../js/statCalculator.js';import {reconcileCharacter} from '../js/catalogState.js';
import {spendMonkKi,activateMonkElement,recoverMonk,setResource,remainingResource} from '../js/classPlay.js';
import {validateCompletion} from '../js/completion.js';import {buildPdfDefinition} from '../js/pdfExport.js';
import {serializeCharacter,parseCharacterFile,validateCharacterData} from '../js/storage.js';import {validateStudio} from '../js/studioValidation.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n,import.meta.url)));const m=read('manifest.json'),d=Object.fromEntries(Object.entries(m.catalogs).map(([k,v])=>[k,read(v)]));d.config=read(m.config);
for(const profile of monkProfiles)for(const kit of monkKits)test(`monk complete: ${profile}/${kit}`,()=>{
 const c=monkFixture(d,profile,kit);assert.deepEqual(validateCompletion(c,d).issues,[]);const s=calculateCharacterStats(c,d);assert.equal(s.stats.armorClass,14);assert.equal(s.stats.speed,12);assert.equal(s.stats.maxHp,23);assert.equal(s.difficultyClasses[0].value,12);assert.equal(s.attacks.find(a=>a.name==='Cios bez broni').damage,'1k6 +2');
 if(kit==='monk-kit'){assert.equal(s.attacks.find(a=>a.name==='Włócznia').attackBonus,4);assert.equal(s.attacks.find(a=>a.name==='Włócznia — oburącz').damage,'1k8 +2');assert.equal(s.attacks.find(a=>a.name==='Sztylety (5 sztuk)').damage,'1k6 +2');assert.ok(c.equipment.items.some(i=>i.id==='monk-tool-flute'));}else assert.ok(!c.equipment.items.some(i=>i.id==='monk-tool-flute'));
 assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d),c);const pdf=JSON.stringify(buildPdfDefinition(c,d).content);assert.ok(!pdf.includes('KARTA ROBOCZA'));assert.ok(pdf.includes('trudność obrony: 12'));assert.ok(pdf.includes('Biegłość: Flet'));
 if(!profile.startsWith('mistrz-')){assert.equal(activateMonkElement(c,d),true);assert.equal(activateMonkElement(c,d),false);const active=calculateCharacterStats(c,d);assert.equal(active.stats.armorClass,profile==='ziemia'?15:14);assert.equal(active.stats.speed,profile==='powietrze'?15:12);assert.equal(active.attacks.find(a=>a.name==='Cios bez broni').range,4.5);assert.ok(JSON.stringify(buildPdfDefinition(c,d).content).includes('AKTYWNE'));assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d),c);}
});
test('monk: armor, shield and held non-Monk weapon disable correct benefits',()=>{
 const c=monkFixture(d);c.equipment.items.push({id:'leather-armor'},{id:'shield'},{id:'fighter-greatsword'});
 c.loadout.armorId='leather-armor';let rebuilt=reconcileCharacter(c,d),s=calculateCharacterStats(rebuilt,d);assert.equal(s.monk.enabled,false);assert.equal(s.stats.armorClass,13);assert.equal(s.stats.speed,9);assert.equal(s.attacks.find(a=>a.name==='Cios bez broni').damage,'1');assert.equal(s.attacks.find(a=>a.name==='Sztylety (5 sztuk)').damage,'1k4 +2');assert.equal(s.attacks.find(a=>a.name==='Broń dwuręczna').attackBonus,0);
 rebuilt.loadout.armorId=null;rebuilt.loadout.shieldId='shield';assert.equal(calculateCharacterStats(rebuilt,d).monk.enabled,false);rebuilt.loadout.shieldId=null;rebuilt.playState.monkNonMonkWeapon=true;s=calculateCharacterStats(rebuilt,d);assert.equal(s.monk.enabled,false);assert.equal(s.stats.speed,12);assert.equal(s.stats.armorClass,14);
});
test('monk: costs, exhaustion, initiative recovery validates dice and caps health',()=>{
 const c=monkFixture(d,'ziemia');assert.ok(spendMonkKi(c,d));assert.ok(spendMonkKi(c,d));assert.ok(spendMonkKi(c,d));assert.equal(spendMonkKi(c,d),false);assert.equal(activateMonkElement(c,d),false);c.playState.currentHp=20;
 for(const bad of [0,7,1.5,NaN])assert.equal(recoverMonk(c,d,bad),false);assert.equal(recoverMonk(c,d,6),true);assert.equal(c.playState.currentHp,23);assert.equal(c.playState.resources['monk:ki'],3);assert.equal(recoverMonk(c,d,1),false);
});
test('monk: element and specialization changes invalidate active empowerment without refund',()=>{
 let c=monkFixture(d,'ziemia');activateMonkElement(c,d);c=chooseMonk(c,d,'element',['monk-element-powietrze']);assert.equal(c.playState.activeMonkElementId,null);assert.equal(calculateCharacterStats(c,d).stats.speed,12);assert.equal(c.playState.resources['monk:ki'],2);activateMonkElement(c,d);c=chooseMonk(c,d,'specialization',['monk-spec-mistrz-rownowagi']);assert.equal(c.playState.activeMonkElementId,null);assert.ok(c.resources.some(r=>r.id==='harmony'));assert.equal(calculateCharacterStats(c,d).stats.speed,12);
});
test('monk: all 27 tool choices grant only chosen item with equipment option, retain other inventory',()=>{
 const pool=d.classes.find(c=>c.id==='monk').selectableAbilityPools.find(p=>p.id==='tool-proficiency');assert.equal(pool.abilityIds.length,27);
 for(const id of pool.abilityIds){let c=monkFixture(d,'mistrz-piesci','monk-kit',id),tool=d.abilities.find(a=>a.id===id).proficientToolId;assert.ok(c.equipment.items.some(i=>i.id===tool));c.equipment.items.push({id:'fighter-sword'});c.equipment.setId='monk-gold-kit';c=reconcileCharacter(c,d);assert.ok(!c.equipment.items.some(i=>i.id===tool));assert.ok(c.equipment.items.some(i=>i.id==='fighter-sword'));assert.ok(c.equipment.items.some(i=>i.id==='monk-gold-50'));}
});
test('monk: updated catalog definitions and incomplete old saves require new choices',()=>{
 let c=monkFixture(d);c.pendingChoices=c.pendingChoices.filter(p=>!p.id.endsWith(':tool-proficiency'));c.choiceSelections=c.choiceSelections.filter(p=>!p.id.endsWith(':tool-proficiency'));c=reconcileCharacter(c,d);assert.equal(validateCompletion(c,d).valid,false);assert.throws(()=>buildPdfDefinition(c,d));assert.equal(c.name,'Łucja — Mnich mistrz-piesci');const changed=structuredClone(d);changed.abilities.find(a=>a.id==='monk-sztuki-walki').martialArts.dice='1k8';assert.equal(calculateCharacterStats(reconcileCharacter(c,changed),changed).attacks.find(a=>a.name==='Cios bez broni').damage,'1k8 +2');
});
test('monk: Studio and save validators handle new fields',()=>{
 assert.deepEqual(validateStudio(d).issues,[]);const bad=structuredClone(d);bad.abilities.find(a=>a.elementEmpowerment).elementEmpowerment.reach=-1;assert.equal(validateStudio(bad).valid,false);const c=monkFixture(d);c.playState.activeMonkElementId=42;assert.equal(validateCharacterData(c).valid,false);
});
