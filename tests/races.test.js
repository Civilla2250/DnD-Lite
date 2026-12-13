import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {casterFixture,fillCasterChoices} from './casterFixtures.js';
import {calculateCharacterStats} from '../js/statCalculator.js';
import {reconcileCharacter} from '../js/catalogState.js';
import {validateCompletion} from '../js/completion.js';
import {buildPdfDefinition} from '../js/pdfExport.js';
import {serializeCharacter,parseCharacterFile} from '../js/storage.js';
import {castRacialSpell} from '../js/classPlay.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n,import.meta.url)));
const m=read('manifest.json'),d=Object.fromEntries(Object.entries(m.catalogs).map(([k,v])=>[k,read(v)]));
d.config=read(m.config);
const stats=c=>calculateCharacterStats(c,d);
export function raceFixture(id,cls='fighter',override={}) {
 let c=casterFixture(d,cls);
 c.race=d.races.find(r=>r.id===id);
 c=reconcileCharacter(c,d);
 for(const [suffix,selection] of Object.entries(override)){
  const choice=c.pendingChoices.find(p=>p.id.endsWith(':'+suffix));
  assert.ok(choice,suffix);
  choice.selection=[selection];
  c=reconcileCharacter(c,d);
 }
 return fillCasterChoices(c,d);
}
for(const race of d.races)for(const cls of ['fighter','wizard']){
 test(race.id+' / '+cls+' — choices, save and full PDF',()=>{
  const c=raceFixture(race.id,cls);
  assert.deepEqual(validateCompletion(c,d).issues,[]);
  assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d),c);
  const pdf=JSON.stringify(buildPdfDefinition(c,d));
  assert.ok(pdf.includes(race.name));
  for(const s of stats(c).ancestry.spells)assert.ok(pdf.includes(s.name));
 });
}
for(const r of d.races)for(const pool of r.pendingChoices.filter(p=>p.optionsSource==='abilities'))
 for(const id of pool.optionIds)test('Race option '+id,()=>{
  const c=raceFixture(r.id,'fighter',{[pool.id]:id});
  assert.deepEqual(validateCompletion(c,d).issues,[]);
  assert.ok(Object.values(c.abilities).flat().some(a=>a.id===id));
 });
test('Racial magic shares concentration but preserves class preparations',()=>{
 for(const cls of ['fighter','wizard']){
  const c=raceFixture('elf',cls,{lineage:'elf-drow'});
  assert.equal(stats(c).ancestry.range,36);
  assert.ok(castRacialSpell(c,d,'faerie-fire'));
  assert.equal(castRacialSpell(c,d,'faerie-fire'),false);
  assert.equal(reconcileCharacter(c,d).playState.concentration.spellId,'faerie-fire');
  assert.equal(castRacialSpell(c,d,'faerie-fire',1),cls==='wizard');
  c.race=d.races.find(r=>r.id==='halfling');
  const next=reconcileCharacter(c,d);
  assert.equal(next.playState.concentration,null);
  assert.equal(stats(next).ancestry.spells.length,0);
  assert.deepEqual(next.spells.map(s=>s.id),casterFixture(d,cls).spells.map(s=>s.id));
 }
});
test('Size, speed and HP apply once, including after a race change',()=>{
 const base=stats(raceFixture('halfling')).stats;
 assert.equal(stats(raceFixture('dwarf')).stats.maxHp,base.maxHp+3);
 assert.equal(stats(raceFixture('human','fighter',{'origin-feat':'human-tough'})).stats.maxHp,base.maxHp+6);
 assert.equal(stats(raceFixture('goliath')).stats.speed,10.5);
 assert.equal(stats(raceFixture('elf','fighter',{lineage:'elf-wood'})).stats.speed,10.5);
 assert.equal(stats(raceFixture('gnome')).ancestry.size,'mały');
});

for(const cls of d.classes.filter(c=>!['fighter','wizard'].includes(c.id)))for(const race of d.races){
 test('Cross-class race compatibility: '+race.id+' / '+cls.id,()=>{
  const c=raceFixture(race.id,cls.id);
  assert.deepEqual(validateCompletion(c,d).issues,[]);
  assert.equal(stats(c).ancestry.size.includes('lub'),false);
 });
}
test('High Elf and human Magic Initiate retain spells on a noncaster',()=>{
 const elf=raceFixture('elf','fighter',{lineage:'elf-high'});
 assert.equal(stats(elf).ancestry.spells.length,2);
 const human=raceFixture('human','fighter',{'origin-feat':'human-initiate'});
 assert.equal(stats(human).ancestry.spells.length,3);
 const spell=stats(human).ancestry.spells.find(s=>s.level===1);
 assert.ok(castRacialSpell(human,d,spell.id));
 assert.equal(castRacialSpell(human,d,spell.id),false);
 assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(human)),d).playState,human.playState);
});
