import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {casterFixture,fillCasterChoices,casterChoose} from './casterFixtures.js';
import {calculateCharacterStats} from '../js/statCalculator.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {validateCompletion} from '../js/completion.js';
import {buildPdfDefinition} from '../js/pdfExport.js';
import {serializeCharacter,parseCharacterFile} from '../js/storage.js';
import {castRacialSpell} from '../js/classPlay.js';
import {bonusOptions} from '../js/background.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n,import.meta.url)));
const m=read('manifest.json'),d=Object.fromEntries(Object.entries(m.catalogs).map(([k,v])=>[k,read(v)]));
d.config=read(m.config);
const reconcile=c=>reconcileCharacter(c,d);
function make(bg,i=0,cls='fighter',race='halfling'){
 const c=casterFixture(d,cls,0,d['equipment-sets'].find(k=>!k.adventureKit&&k.classIds?.includes(cls)).id);
 c.race=d.races.find(r=>r.id===race);
 c.background=bg;
 c.backgroundBonuses={[bg.id]:bonusOptions(bg)[i]};
 return fillCasterChoices(reconcile(c),d);
}
for(const bg of d.backgrounds.filter(b=>b.originPerkId)){
 test('2024 '+bg.id+' — 7 boosts, talent, gear, save, PDF',()=>{
  const c=make(bg);
  assert.deepEqual(validateCompletion(c,d).issues,[]);
  assert.equal(c.perks[0].id,bg.originPerkId);
  assert.ok(c.equipment.items.some(i=>i.id==='bg-kit-'+bg.id));
  assert.ok(bg.skillIds.every(id=>c.skills.some(x=>x.id===id)));
  assert.ok(JSON.stringify(buildPdfDefinition(c,d)).includes(c.perks[0].name));
  assert.deepEqual(reconcile(parseCharacterFile(serializeCharacter(c))),c);
  const gold=casterChoose(c,d,'bundle',['bg-cash-'+bg.id]);
  assert.ok(gold.equipment.items.some(i=>i.id==='bg-gold'));
  assert.ok(!gold.equipment.items.some(i=>i.id==='bg-kit-'+bg.id));
  assert.deepEqual(validateCompletion(gold,d).issues,[]);
  assert.equal(bonusOptions(bg).length,7);
  for(const bonus of bonusOptions(bg)){
   c.backgroundBonuses[bg.id]=bonus;
   const rebuilt=reconcile(reconcile(c));
   for(const [key,n] of Object.entries(c.baseAttributes))assert.equal(rebuilt.attributes[key],n+(bonus[key]??0));
   assert.deepEqual(validateCompletion(rebuilt,d).issues,[]);
  }
  c.background=d.backgrounds.find(x=>x.id==='traveler');
  const old=reconcile(c);
  assert.equal(old.perks[0].id,'toughness');
  assert.deepEqual(old.attributes,c.baseAttributes);
 });
}
test('Independent origin and racial magic',()=>{
 const c=make(d.backgrounds.find(b=>b.id==='sage'),0,'fighter','elf');
 const stats=calculateCharacterStats(c,d);
 assert.equal(stats.originMagic.spells.length,3);
 assert.equal(stats.ancestry.spells.length,2);
 const id=stats.originMagic.spells.find(x=>x.level===1).id;
 assert.ok(castRacialSpell(c,d,id,0,true));
 assert.ok(!castRacialSpell(c,d,id,0,true));
 assert.ok(castRacialSpell(c,d,'faerie-fire'));
});

for(const bg of d.backgrounds.filter(b=>b.originPerkId)){
 for(const cls of d.classes)test('Background cross-check '+bg.id+' / '+cls.id,()=>{
  const hero=make(bg,3,cls.id);
  assert.deepEqual(validateCompletion(hero,d).issues,[]);
  assert.equal(hero.perks.length,1);
 });
 test('Human extra origin feat with '+bg.id,()=>{
  const hero=make(bg,4,'fighter','human');
  assert.deepEqual(validateCompletion(hero,d).issues,[]);
  const choice=hero.pendingChoices.find(p=>p.id==='race:human:origin-feat');
  assert.ok(choice.selection.length===1);
  assert.notEqual(choice.selection[0].replace('human-','origin-'),bg.originPerkId);
 });
}
test('A missing bonus blocks a final sheet and malformed arrays are rejected',()=>{
 const c=make(d.backgrounds[0]);
 c.backgroundBonuses={};
 assert.equal(validateCompletion(reconcile(c),d).valid,false);
 assert.throws(()=>buildPdfDefinition(reconcile(c),d));
 c.backgroundBonuses={[c.background.id]:{strength:3}};
 assert.throws(()=>parseCharacterFile(JSON.stringify(c)));
});
test('Skilled allows mixed tools and skills, invalid background data blocks Studio',async()=>{
 const {validateStudio}=await import('../js/studioValidation.js');
 const {validateCatalogs}=await import('../js/dataValidator.js');
 const c=make(d.backgrounds.find(x=>x.id==='scribe'));
 const hero=casterChoose(c,d,'training',['trained-tool-bg-navigator','trained-tool-bg-herbalism','trained-skill-medicine']);
 assert.ok(hero.skills.some(x=>x.id==='medicine'));
 assert.deepEqual(validateCompletion(hero,d).issues,[]);
 const broken=structuredClone(d);
 broken.backgrounds[0].boostAttributeIds=['strength','strength','dexterity'];
 broken.backgrounds[1].originPerkId='missing';
 assert.equal(validateStudio(broken).valid,false);
 assert.equal(validateCatalogs(broken).valid,false);
});
test('Background gear follows the chosen tool, gold grants no free tool',()=>{
 const c=make(d.backgrounds.find(x=>x.id==='artisan'));
 const tool=c.pendingChoices.find(p=>p.id.endsWith(':tool')).selection[0];
 const item=d.abilities.find(a=>a.id===tool).proficientToolId;
 assert.ok(c.equipment.items.some(i=>i.id===item));
 const gold=casterChoose(c,d,'bundle',['bg-cash-artisan']);
 assert.ok(!gold.equipment.items.some(i=>i.id===item));
 assert.ok(Object.values(gold.abilities).flat().some(a=>a.id===tool));
});
