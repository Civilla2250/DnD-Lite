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
function reconcile(c){return reconcileCharacter(c,d);}
for(const cls of d.classes)for(const id of cls.equipmentSetIds){
 test('Adventure kit: '+id,()=>{
  const kit=d['equipment-sets'].find(k=>k.id===id);
  assert.ok(cls.equipmentSetIds.length<=3 && kit.adventureKit);
  const c=casterFixture(d,cls.id,0,id);
  assert.deepEqual(validateCompletion(c,d).issues,[]);
  assert.deepEqual(c.equipment.items.map(i=>i.id).sort(),[...kit.itemIds].sort());
  assert.ok(kit.itemIds.includes('standard-clothes'));
  assert.equal(c.loadout.armorId,null);
  assert.equal(c.loadout.shieldId,kit.itemIds.includes('shield')?'shield':null);
  assert.ok(calculateCharacterStats(c,d).attacks.length);
  assert.deepEqual(reconcile(parseCharacterFile(serializeCharacter(c))),c);
 });
}
for(const bg of d.backgrounds.filter(b=>b.originPerkId)){
 test('Keep saved equipment until explicit change: '+bg.id,()=>{
  let c=casterFixture(d,'fighter',0,'fighter-kit');
  c.background=bg;
  c.backgroundBonuses={[bg.id]:bonusOptions(bg)[0]};
  c=fillCasterChoices(reconcile(c),d);
  const restored=reconcile(parseCharacterFile(serializeCharacter(c)));
  assert.deepEqual(restored,c);
  assert.ok(c.equipment.items.some(i=>i.id==='bg-kit-'+bg.id));
  const kit=d['equipment-sets'].find(k=>k.id===c.class.equipmentSetIds[0]);
  c.equipment.setId=kit.id;
  c.loadout=structuredClone(kit.defaultLoadout);
  c=reconcile(c);
  assert.deepEqual(c.equipment.items.map(i=>i.id).sort(),[...kit.itemIds].sort());
  assert.ok(!c.pendingChoices.some(p=>p.step==='equipment'));
  assert.equal(c.perks[0].id,bg.originPerkId);
  assert.deepEqual(validateCompletion(c,d).issues,[]);
 });
}

