import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fighterFixture,fighterStyles,fighterSpecs,chooseFighter} from './fighterFixtures.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {calculateCharacterStats} from '../js/statCalculator.js';
import {getChoiceOptions,applyChoiceSelection} from '../js/choiceEngine.js';
import {validateCompletion} from '../js/completion.js';
import {buildPdfDefinition} from '../js/pdfExport.js';
import {parseCharacterFile,serializeCharacter} from '../js/storage.js';
import {setResource,takeRest,remainingResource} from '../js/classPlay.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n,import.meta.url)));
const manifest=read('manifest.json'),data=Object.fromEntries(Object.entries(manifest.catalogs).map(([k,v])=>[k,read(v)]));data.config=read(manifest.config);
for(const spec of fighterSpecs)for(const style of fighterStyles)test(`fighter complete: ${spec} / ${style}`,()=>{
 const c=fighterFixture(data,style,spec),report=validateCompletion(c,data);assert.deepEqual(report.issues,[]);
 assert.equal(c.stats.maxHp,27);assert.equal(c.stats.speed,9);
 assert.equal(c.resources.some(r=>r.id==='knight-energy'),spec===fighterSpecs[2]);
 assert.equal(c.class.weaponMasteryStatus,'enabled');assert.equal(c.pendingChoices.find(p=>p.id.endsWith(':weapon-mastery')).selection.length,3);
 const pdf=JSON.stringify(buildPdfDefinition(c,data).content);assert.ok(!pdf.includes('KARTA ROBOCZA'));
 assert.ok(pdf.includes(data.abilities.find(a=>a.id===style).name));assert.ok(pdf.includes('Ataki'));
 assert.deepEqual(reconcileCharacter(c,data),c);
 const restored=reconcileCharacter(parseCharacterFile(serializeCharacter(c)),data);
 assert.deepEqual(validateCompletion(restored,data).issues,[]);assert.deepEqual(restored.stats,c.stats);
 const stats=calculateCharacterStats(c,data);assert.ok(stats.attacks.length);
 assert.equal(stats.attacks.some(a=>a.name==='Magiczna fala'),spec===fighterSpecs[2]);
});
test('fighter: heavy armor ignores positive and negative Dexterity; shield/style stack once',()=>{
 const c=fighterFixture(data,'style-tarczownik');assert.equal(c.stats.armorClass,19);
 for(const dexterity of [8,18]){c.attributes.dexterity=dexterity;assert.equal(calculateCharacterStats(c,data).stats.armorClass,19);}
 c.loadout.shieldId=null;assert.equal(calculateCharacterStats(c,data).stats.armorClass,16);
 c.loadout.armorId='leather-armor';c.equipment.items.push({id:'leather-armor'});c.attributes.dexterity=14;
 assert.equal(reconcileCharacter(c,data).stats.armorClass,13);
});
test('fighter: calculated attack bonuses, damage and wave independence',()=>{
 let c=fighterFixture(data,'style-strzelec',fighterSpecs[2]),a=calculateCharacterStats(c,data).attacks;
 assert.equal(a.find(x=>x.name==='Łuk').attackBonus,6);assert.equal(a.find(x=>x.name==='Łuk').damage,'1k8 +2');
 assert.equal(a.find(x=>x.name==='Magiczna fala').attackBonus,4);assert.equal(a.find(x=>x.name==='Magiczna fala').damage,'2k6 mocy');
 c=fighterFixture(data,'style-szermierz');assert.equal(calculateCharacterStats(c,data).attacks[0].damage,'1k8 +4');
 c=fighterFixture(data,'style-mistrz-dwoch-broni');assert.equal(calculateCharacterStats(c,data).attacks[1].damage,'1k6 +2');
 c=chooseFighter(c,data,'fighting-style',['style-strzelec']);assert.equal(calculateCharacterStats(c,data).attacks[1].damage,'1k6 +0');
});
test('fighter: duplicate proficiency offers replacement, survives reload and archives on source removal',()=>{
 let c=fighterFixture(data);c=chooseFighter(c,data,'skills',['athletics','survival']);
 let p=c.pendingChoices.find(p=>p.replacesDuplicateSkill);assert.ok(p);assert.ok(!getChoiceOptions(p,data,c).some(s=>s.id==='survival'));
 assert.equal(validateCompletion(c,data).valid,false);assert.equal(applyChoiceSelection(c,data.abilities,p,['arcana'],data).applied,true);
 c=reconcileCharacter(c,data);assert.equal(validateCompletion(c,data).valid,true);assert.ok(c.skills.some(s=>s.id==='arcana'));
 assert.equal(calculateCharacterStats(c,data).skills.survival,2);assert.deepEqual(reconcileCharacter(c,data),c);
 c.background=data.backgrounds.find(b=>b.id==='apprentice');c=reconcileCharacter(c,data);
 assert.ok(!c.skills.some(s=>s.id==='arcana'));assert.ok(c.recoveryChoices.some(p=>p.replacesDuplicateSkill));
 c.background=data.backgrounds.find(b=>b.id==='traveler');c=reconcileCharacter(c,data);assert.ok(c.skills.some(s=>s.id==='arcana'));
});
test('fighter: background and talent duplicates require a distinct replacement',()=>{
 let c=fighterFixture(data);c.background=data.backgrounds.find(b=>b.id==='apprentice');c.perks=[data.perks.find(p=>p.id==='keen-study')];c=reconcileCharacter(c,data);
 const p=c.pendingChoices.find(p=>p.replacesDuplicateSkill);assert.ok(p);
 assert.equal(applyChoiceSelection(c,data.abilities,p,['investigation'],data).applied,false);
 assert.equal(applyChoiceSelection(c,data.abilities,p,['arcana'],data).applied,true);
 c=reconcileCharacter(c,data);assert.equal(validateCompletion(c,data).valid,true);
});
test('fighter: short and long rests replenish separate pools and class changes remove magic attacks',()=>{
 let c=fighterFixture(data,'style-szermierz',fighterSpecs[2]);for(const r of c.resources)setResource(c,data,r.id,0);
 takeRest(c,data,'short');const amounts=()=>Object.fromEntries(calculateCharacterStats(c,data).resources.map(r=>[r.id,remainingResource(c,r)]));
 assert.deepEqual(amounts(),{'second-wind':1,'action-surge':1,'knight-energy':1});takeRest(c,data,'long');assert.deepEqual(amounts(),{'second-wind':2,'action-surge':1,'knight-energy':3});
 c=chooseFighter(c,data,'specialization',[fighterSpecs[0]]);assert.ok(!calculateCharacterStats(c,data).attacks.some(a=>a.name==='Magiczna fala'));
});
test('fighter: incomplete skills and invalid legacy gear cannot pass final PDF',()=>{
 let c=fighterFixture(data);c.choiceSelections=c.choiceSelections.filter(p=>!p.id.endsWith(':skills'));c.pendingChoices=c.pendingChoices.filter(p=>!p.id.endsWith(':skills'));c=reconcileCharacter(c,data);
 assert.throws(()=>buildPdfDefinition(c,data));c=fighterFixture(data);c.equipment.setId='removed';c=reconcileCharacter(c,data);assert.throws(()=>buildPdfDefinition(c,data));
 assert.equal(c.loadout.shieldId,null);
});
