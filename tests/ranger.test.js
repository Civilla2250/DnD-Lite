import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {rangerFixture,rangerKits,rangerStyles,chooseRanger} from './rangerFixtures.js';
import {calculateCharacterStats} from '../js/statCalculator.js';import {reconcileCharacter} from '../js/catalogState.js';
import {castPreparedSpell,endConcentration,transferHuntersMark,setResource,takeRest} from '../js/classPlay.js';
import {validateCompletion} from '../js/completion.js';import {buildPdfDefinition} from '../js/pdfExport.js';
import {serializeCharacter,parseCharacterFile,validateCharacterData} from '../js/storage.js';import {validateStudio} from '../js/studioValidation.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n,import.meta.url)));const m=read('manifest.json'),d=Object.fromEntries(Object.entries(m.catalogs).map(([k,v])=>[k,read(v)]));d.config=read(m.config);
for(const style of rangerStyles)for(const kit of rangerKits)test(`ranger complete: ${style}/${kit}`,()=>{
 const c=rangerFixture(d,style,kit),s=calculateCharacterStats(c,d);assert.deepEqual(validateCompletion(c,d).issues,[]);assert.equal(s.stats.maxHp,27);assert.equal(s.stats.armorClass,kit==='ranger-kit'?14:12);assert.equal(s.skills.stealth,6);assert.equal(s.spellcasting.saveDc,12);assert.equal(s.spellcasting.attackBonus,4);assert.equal(c.spells.length,5);
 if(kit==='ranger-kit'){assert.equal(s.attacks.find(a=>a.name==='Łuk').attackBonus,style==='strzelec'?6:4);assert.equal(s.attacks.find(a=>a.name==='Sejmitar').damage,style==='mistrz-dwoch-broni'?'1k6 +2':'1k6 +0');assert.match(s.attacks.find(a=>a.name==='Sejmitar').notes,/Nick/);}
 assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d),c);const pdf=JSON.stringify(buildPdfDefinition(c,d).content);for(const text of ['trudność obrony: 12','Leczenie ran','Składniki','Znak łowcy: 1k8','Rytuał'])assert.ok(pdf.includes(text),text);assert.ok(!pdf.includes('KARTA ROBOCZA'));
});
test('ranger: mark free uses, slots, transfer and save do not double-charge or add unconditional damage',()=>{
 let c=rangerFixture(d);assert.equal(castPreparedSpell(c,d,'hunters-mark','free',''),false);assert.equal(castPreparedSpell(c,d,'hunters-mark','ritual','Wilk'),false);assert.ok(castPreparedSpell(c,d,'hunters-mark','free','Wilk'));assert.equal(c.playState.resources['ranger:hunters-mark-free'],1);assert.equal(c.playState.resources['ranger:spell-slots-1'],undefined);assert.equal(castPreparedSpell(c,d,'hunters-mark','slot','Wilk'),false);
 assert.ok(transferHuntersMark(c,d,'Ogr'));const s=calculateCharacterStats(c,d);assert.equal(s.attacks.find(a=>a.name==='Łuk').damage,'1k8 +2');assert.match(s.attacks[0].notes,/\+1k8 od mocy/);assert.match(s.attacks[0].notes,/Ogr/);assert.ok(JSON.stringify(buildPdfDefinition(c,d)).includes('Koncentracja: Znak łowcy — Ogr'));
 c=reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d);assert.equal(c.playState.concentration.target,'Ogr');endConcentration(c);assert.ok(castPreparedSpell(c,d,'hunters-mark','free','Smok'));endConcentration(c);assert.equal(castPreparedSpell(c,d,'hunters-mark','free','Smok'),false);assert.ok(castPreparedSpell(c,d,'hunters-mark','slot','Smok'));assert.equal(c.playState.resources['ranger:spell-slots-1'],2);
});
test('ranger: one concentration, rituals and instant spells, no spending on failure',()=>{
 const c=rangerFixture(d);castPreparedSpell(c,d,'hunters-mark','free','Ogr');assert.ok(castPreparedSpell(c,d,'cure-wounds'));assert.equal(c.playState.concentration.spellId,'hunters-mark');assert.equal(c.playState.resources['ranger:spell-slots-1'],2);
 assert.equal(castPreparedSpell(c,d,'cure-wounds','free'),false);assert.equal(castPreparedSpell(c,d,'cure-wounds','ritual'),false);assert.equal(castPreparedSpell(c,d,'fog-cloud'),false);assert.equal(castPreparedSpell(c,d,'detect-magic','invalid'),false);
 assert.ok(castPreparedSpell(c,d,'detect-magic','ritual'));assert.equal(c.playState.resources['ranger:spell-slots-1'],2);assert.equal(c.playState.concentration.spellId,'detect-magic');assert.equal(transferHuntersMark(c,d,'Ogr'),false);
 setResource(c,d,'spell-slots-1',0);assert.equal(castPreparedSpell(c,d,'ensnaring-strike'),false);assert.equal(c.playState.concentration.spellId,'detect-magic');assert.ok(castPreparedSpell(c,d,'detect-magic','ritual'));takeRest(c,d,'short');assert.equal(c.playState.resources['ranger:spell-slots-1'],0);takeRest(c,d,'long');assert.equal(c.playState.resources['ranger:spell-slots-1'],3);
});
test('ranger: all 13 selectable spells + mark use current 2024 metadata, every spell can be cast',()=>{
 const ids=d.classes.find(c=>c.id==='ranger').spellChoicePools[0].spellIds;assert.equal(ids.length,13);assert.ok(!ids.includes('hunters-mark'));
 for(const id of ids){const selected=[id,...ids.filter(x=>x!==id).slice(0,3)],c=rangerFixture(d,'strzelec','ranger-kit','lowca-potworow',selected),s=d.spells.find(s=>s.id===id);assert.deepEqual(validateCompletion(c,d).issues,[]);assert.equal(s.level,1);assert.equal(s.creationStatus,'ready');for(const key of ['description','components','duration','castingTime','range','sourceUrl'])assert.ok(s[key]);assert.ok(castPreparedSpell(c,d,id));assert.equal(c.playState.resources['ranger:spell-slots-1'],2);if(s.concentration)assert.equal(c.playState.concentration.spellId,id);}
 const ritual=rangerFixture(d,'strzelec','ranger-kit','lowca-potworow',['alarm','speak-with-animals','goodberry','jump']);castPreparedSpell(ritual,d,'hunters-mark','free','Wilk');castPreparedSpell(ritual,d,'speak-with-animals','ritual');assert.equal(ritual.playState.concentration,null);assert.equal(ritual.playState.resources['ranger:spell-slots-1'],undefined);
});
test('ranger: Trapper and all companion profiles support final PDF',()=>{
 for(const spec of ['traper','wladca-bestii']){let c=rangerFixture(d,'strzelec','ranger-kit',spec);assert.deepEqual(validateCompletion(c,d).issues,[]);assert.ok(!JSON.stringify(buildPdfDefinition(c,d)).includes('KARTA ROBOCZA'));assert.equal(calculateCharacterStats(c,d).spellcasting.markDice,'1k6');
 if(spec==='wladca-bestii')for(const pet of ['drapieznik','obronca','zwiadowca','spryciarz']){c=chooseRanger(c,d,'companion',['ranger-companion-'+pet]);assert.equal(calculateCharacterStats(c,d).companions.length,1);assert.deepEqual(validateCompletion(c,d).issues,[]);}}
});
test('ranger: mastery, expertise and language choices validate independently',()=>{
 const cls=d.classes.find(c=>c.id==='ranger'),masteries=cls.selectableAbilityPools.find(p=>p.id==='weapon-mastery').abilityIds;assert.equal(masteries.length,38);for(const id of masteries){const c=chooseRanger(rangerFixture(d),d,'weapon-mastery',[id,masteries.find(x=>x!==id)]);assert.ok(validateCompletion(c,d).valid);}
 const langs=cls.selectableAbilityPools.find(p=>p.id==='languages').abilityIds;assert.ok(!langs.includes('language-druidic'));for(const id of langs)assert.ok(validateCompletion(chooseRanger(rangerFixture(d),d,'languages',[id,langs.find(x=>x!==id)]),d).valid);
 let c=rangerFixture(d);c=chooseRanger(c,d,'skills',['insight','investigation','nature']);assert.ok(validateCompletion(c,d).issues.some(i=>i.message.includes('ekspertyz')));
});
test('ranger: catalog changes and class changes clear invalid concentration, preserve identity and valid choices',()=>{
 let c=rangerFixture(d);castPreparedSpell(c,d,'detect-magic');c=chooseRanger(c,d,'nature-spells',['alarm','goodberry','jump','longstrider']);assert.equal(c.playState.concentration,null);assert.ok(c.catalogNotices.some(n=>n.includes('koncentracj')));assert.equal(c.playState.resources['ranger:spell-slots-1'],2);
 castPreparedSpell(c,d,'hunters-mark','free','Wilk');c=chooseRanger(c,d,'specialization',['ranger-spec-traper']);assert.equal(calculateCharacterStats(c,d).spellcasting.markDice,'1k6');assert.equal(c.playState.concentration.target,'Wilk');c.class=d.classes.find(x=>x.id==='fighter');c=reconcileCharacter(c,d);assert.equal(c.playState.concentration,null);assert.equal(c.name,'Łowca — strzelec');
 c=rangerFixture(d);castPreparedSpell(c,d,'hunters-mark','free','Wilk');const changed=structuredClone(d);changed.spells=changed.spells.filter(s=>s.id!=='hunters-mark');c=reconcileCharacter(c,changed);assert.equal(c.playState.concentration,null);assert.equal(calculateCharacterStats(c,changed).spellcasting.mark,null);
});
test('ranger: old saves request new choices, and Studio/save validation rejects malformed additions',()=>{
 let c=rangerFixture(d);c.pendingChoices=c.pendingChoices.filter(p=>!p.id.endsWith(':nature-spells'));c.choiceSelections=c.choiceSelections.filter(p=>!p.id.endsWith(':nature-spells'));c=reconcileCharacter(c,d);assert.equal(validateCompletion(c,d).valid,false);assert.equal(c.name,'Łowca — strzelec');assert.deepEqual(validateStudio(d).issues,[]);
 const bad=structuredClone(d);bad.spells.find(s=>s.id==='hunters-mark').concentration='yes';bad.abilities.find(a=>a.huntersMark).huntersMark.freeResourceId='missing';assert.equal(validateStudio(bad).valid,false);c.playState.concentration={spellId:'hunters-mark',target:42,ownerClassId:'ranger'};assert.equal(validateCharacterData(c).valid,false);
});
test('ranger: heavy armor blocks casting without spending resources or losing concentration',()=>{
 let c=rangerFixture(d);castPreparedSpell(c,d,'hunters-mark','free','Wilk');const armor=d.equipment.find(i=>i.armorCategory==='heavy');c.equipment.items.push({id:armor.id});c.loadout.armorId=armor.id;c=reconcileCharacter(c,d);assert.equal(calculateCharacterStats(c,d).spellcasting.armorBlocked,true);assert.equal(castPreparedSpell(c,d,'cure-wounds'),false);assert.equal(castPreparedSpell(c,d,'detect-magic','ritual'),false);assert.equal(c.playState.concentration.spellId,'hunters-mark');assert.equal(c.playState.resources['ranger:spell-slots-1'],undefined);
});
