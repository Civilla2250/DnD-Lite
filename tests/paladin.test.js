import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {paladinFixture,paladinSpecs,paladinStyles,paladinKits,choosePaladin} from './paladinFixtures.js';
import {calculateCharacterStats} from '../js/statCalculator.js';import {reconcileCharacter} from '../js/catalogState.js';
import {castPreparedSpell,setResource,takeRest,useLayOnHands,useDivineSense} from '../js/classPlay.js';
import {validateCompletion} from '../js/completion.js';import {buildPdfDefinition} from '../js/pdfExport.js';
import {serializeCharacter,parseCharacterFile} from '../js/storage.js';import {validateStudio} from '../js/studioValidation.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n,import.meta.url)));const m=read('manifest.json'),d=Object.fromEntries(Object.entries(m.catalogs).map(([k,v])=>[k,read(v)]));d.config=read(m.config);
for(const spec of paladinSpecs)for(const style of paladinStyles)for(const kit of paladinKits)test(`paladin base + complete oath: ${spec}/${style}/${kit}`,()=>{
 const c=paladinFixture(d,style,kit,spec),s=calculateCharacterStats(c,d),v=validateCompletion(c,d);
 assert.deepEqual(v.issues,[]);assert.equal(v.valid,true);
 assert.equal(s.stats.maxHp,27);assert.equal(s.stats.armorClass,kit==='paladin-kit'?(style==='tarczownik'?19:18):10);
 assert.equal(s.spellcasting.saveDc,12);assert.equal(s.spellcasting.attackBonus,4);assert.equal(s.spellcasting.attributeId,'charisma');assert.equal(s.spellcasting.armorBlocked,false);assert.equal(c.spells.length,7);
 assert.deepEqual(reconcileCharacter(parseCharacterFile(serializeCharacter(c)),d),c);
 const pdf=JSON.stringify(buildPdfDefinition(c,d));assert.ok(!pdf.includes('KARTA ROBOCZA'));for(const text of ['Boskie uderzenie','Nałożenie rąk','trudność obrony: 12','Składniki'])assert.ok(pdf.includes(text),text);
 if(kit==='paladin-kit'){assert.match(s.attacks.find(a=>a.name==='Miecz jednoręczny').notes,/utrudnienie na następny atak/);assert.match(s.attacks.find(a=>a.name==='6 oszczepów').notes,/3 m/);assert.match(s.attacks.find(a=>a.name==='6 oszczepów').notes,/9\/36 m/);}
});
test('paladin: all 15 choices cast and automatic Smite does not consume a preparation',()=>{
 const cls=d.classes.find(c=>c.id==='paladin'),ids=cls.spellChoicePools[0].spellIds;assert.equal(ids.length,15);assert.ok(!ids.includes('divine-smite'));
 for(const id of ids){const c=paladinFixture(d,'szermierz','paladin-kit','msciciel',['compelled-duel','thunderous-smite'].includes(id)?['bless','cure-wounds','detect-magic','searing-smite']:[id,...ids.filter(x=>x!==id&&!['compelled-duel','thunderous-smite'].includes(x)).slice(0,3)]),s=d.spells.find(s=>s.id===id);assert.equal(c.spells.length,7);assert.equal(s.creationStatus,'ready');for(const key of ['description','components','duration','castingTime','range','sourceUrl'])assert.ok(s[key]);assert.ok(castPreparedSpell(c,d,id));assert.equal(c.playState.resources['paladin:spell-slots-1'],2);if(s.concentration)assert.equal(c.playState.concentration.spellId,id);}
});
test('paladin: Smite free and slot are exclusive; no slot cost or loss of concentration for free casting',()=>{
 const c=paladinFixture(d);assert.ok(castPreparedSpell(c,d,'bless'));assert.ok(castPreparedSpell(c,d,'divine-smite','free'));assert.equal(c.playState.resources['paladin:smite-free'],0);assert.equal(c.playState.resources['paladin:spell-slots-1'],2);assert.equal(c.playState.concentration.spellId,'bless');
 assert.equal(castPreparedSpell(c,d,'divine-smite','free'),false);assert.equal(castPreparedSpell(c,d,'divine-smite','ritual'),false);assert.equal(castPreparedSpell(c,d,'cure-wounds','free'),false);assert.ok(castPreparedSpell(c,d,'divine-smite'));assert.equal(c.playState.resources['paladin:spell-slots-1'],1);assert.equal(c.playState.resources['paladin:smite-free'],0);
 const before=calculateCharacterStats(c,d).attacks;castPreparedSpell(c,d,'searing-smite');assert.deepEqual(calculateCharacterStats(c,d).attacks,before);assert.equal(c.playState.concentration.spellId,'bless');assert.equal(castPreparedSpell(c,d,'divine-smite'),false);
});
test('paladin: healing self, other and poison charge only the healing pool, reject invalid values',()=>{
 const c=paladinFixture(d);c.playState.currentHp=10;assert.ok(useLayOnHands(c,d,4,'self'));assert.equal(c.playState.currentHp,14);assert.equal(c.playState.resources['paladin:lay-on-hands'],11);assert.ok(useLayOnHands(c,d,3,'other'));assert.equal(c.playState.currentHp,14);assert.ok(useLayOnHands(c,d,5,'poison'));assert.equal(c.playState.currentHp,14);assert.equal(c.playState.resources['paladin:lay-on-hands'],3);
 for(const n of [0,-1,1.5,NaN,Infinity,'2',4])assert.equal(useLayOnHands(c,d,n),false);assert.equal(useLayOnHands(c,d,1,'bad'),false);assert.equal(useLayOnHands(c,d,1,'poison'),false);assert.equal(c.playState.resources['paladin:spell-slots-1'],undefined);assert.equal(c.playState.resources['paladin:channel-divinity'],undefined);
 c.playState.currentHp=26;assert.ok(useLayOnHands(c,d,3,'self'));assert.equal(c.playState.currentHp,27);assert.equal(useLayOnHands(c,d,1),false);
});
test('paladin: Divine Sense independent costs and standard rest baseline',()=>{
 const c=paladinFixture(d);castPreparedSpell(c,d,'bless');castPreparedSpell(c,d,'divine-smite','free');useLayOnHands(c,d,10);assert.ok(useDivineSense(c,d));assert.ok(useDivineSense(c,d));assert.equal(useDivineSense(c,d),false);assert.equal(c.playState.concentration.spellId,'bless');takeRest(c,d,'short');assert.equal(c.playState.resources['paladin:channel-divinity'],1);assert.equal(c.playState.resources['paladin:lay-on-hands'],5);assert.equal(c.playState.resources['paladin:spell-slots-1'],2);assert.equal(c.playState.resources['paladin:smite-free'],0);
 takeRest(c,d,'long');for(const [id,n] of [['lay-on-hands',15],['channel-divinity',2],['smite-free',1],['spell-slots-1',3]])assert.equal(c.playState.resources['paladin:'+id],n);
 c.class=d.classes.find(c=>c.id==='fighter');const changed=reconcileCharacter(c,d);assert.equal(useDivineSense(changed,d),false);assert.equal(useLayOnHands(changed,d,1),false);assert.equal(castPreparedSpell(changed,d,'divine-smite','free'),false);
});
test('paladin: current CHA, current catalog and old saves revalidate without losing identity',()=>{
 let c=paladinFixture(d);castPreparedSpell(c,d,'bless');c.attributes.charisma=18;c=reconcileCharacter(c,d);assert.equal(calculateCharacterStats(c,d).spellcasting.saveDc,14);
 c=choosePaladin(c,d,'divine-spells',['heroism','command','detect-magic','searing-smite']);assert.equal(c.playState.concentration,null);assert.ok(c.catalogNotices.some(n=>n.includes('koncentracj')));
 const old=structuredClone(c);old.choiceSelections=old.choiceSelections.filter(p=>!p.id.endsWith(':weapon-mastery'));old.pendingChoices=old.pendingChoices.filter(p=>!p.id.endsWith(':weapon-mastery'));const restored=reconcileCharacter(old,d);assert.equal(restored.name,c.name);assert.ok(validateCompletion(restored,d).issues.some(i=>/mistrz/i.test(i.message)));
 const altered=structuredClone(d);altered.spells=altered.spells.filter(s=>s.id!=='divine-smite');assert.equal(castPreparedSpell(reconcileCharacter(c,altered),altered,'divine-smite','free'),false);
});
test('paladin: all mastery choices and Studio reference validation',()=>{
 const ids=d.classes.find(c=>c.id==='paladin').selectableAbilityPools.find(p=>p.id==='weapon-mastery').abilityIds;
 for(const id of ids){const c=choosePaladin(paladinFixture(d),d,'weapon-mastery',[id,ids.find(x=>x!==id)]);assert.equal(validateCompletion(c,d).issues.length,0);}
 assert.deepEqual(validateStudio(d).issues,[]);const bad=structuredClone(d);bad.abilities.find(a=>a.freeSpellCast).freeSpellCast={spellId:'missing',freeResourceId:'missing'};assert.equal(validateStudio(bad).valid,false);
});
