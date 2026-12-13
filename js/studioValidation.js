import {validateCatalogs} from './dataValidator.js';
import {refs,sourceRefs,actions,numeric} from './studioSchema.js';
export function validateStudio(catalogs) {
 try{return validate(catalogs);}catch{return {valid:false,issues:[{path:'catalogs',message:'Nieprawidłowa struktura danych. Sprawdź typy obiektów i tablic przed eksportem.'}]};}
}
function validate(catalogs) {
 const issues=[];const add=(path,message)=>issues.push({path,message});
 const ref=(catalog,id,path)=>{if(typeof id!=='string'||!catalogs[catalog]?.some(x=>x?.id===id))add(path,`Brak odwołania: ${catalog} / ${id}.`);};
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const arrays=new Set([...Object.keys(refs).filter(k=>k.endsWith('Ids')||k==='suggestedAttributes'),'requirements','statModifiers','source','resources','resourceGrants','selectableAbilityPools','spellChoicePools','pendingChoices','properties','examples','optionIds']);
 function walk(v,path,key='',parent={}) {
  if(arrays.has(key)&&!Array.isArray(v)){add(path,'Wymagana tablica.');return;}
  if(numeric.has(key)&&v!==null&&!(key==='resourceCost'&&object(v))&&!Number.isFinite(v))add(path,'Wymagana liczba lub null.');
  if(['name','description','shortDescription','storyDescription','beginnerDescription','title','text','intro','help','playStyle','difficulty','mechanicsStatus','school','label'].includes(key)&&!(key==='school'&&v===null)&&typeof v!=='string')add(path,'Wymagany tekst.');
  if(['image','male','female','recharge'].includes(key)&&v!==null&&typeof v!=='string')add(path,'Wymagany tekst lub null.');
  if(['images','pendingChoice','damage'].includes(key)&&v!==null&&!object(v)&&!(key==='damage'&&typeof v==='string'&&/\.(companionStats|formStats)\./.test(path)))add(path,'Wymagany obiekt lub null.');
  if(key==='resourceCost'&&object(v)&&(!Number.isFinite(v.amount)||typeof v.resourceId!=='string'||!v.resourceId))add(path,'Koszt wymaga amount (liczba) oraz resourceId.');
  if(['requiredCount','maximumCount','count','skillChoiceCount','level','maximum'].includes(key)&&!(key==='maximum'&&v===null&&parent.maximumAttribute)&&(!Number.isInteger(v)||v<0))add(path,'Wymagana nieujemna liczba całkowita.');
  if(refs[key])for(const id of Array.isArray(v)?v:[v])ref(refs[key],id,path);
  if(key==='resourceId'&&![...(catalogs.classes??[]).flatMap(x=>Array.isArray(x.resources)?x.resources:[]),...(catalogs.abilities??[]).flatMap(x=>Array.isArray(x.resourceGrants)?x.resourceGrants:[]),...(catalogs.perks??[]).flatMap(x=>Array.isArray(x.resourceGrants)?x.resourceGrants:[])].some(x=>x.id===v))add(path,'Brak zasobu o tym identyfikatorze.');
  if(key==='optionIds')for(const id of v??[])ref(parent.optionsSource,id,path);
  if(Array.isArray(v)){if(['requirements','statModifiers','source','resources','resourceGrants','selectableAbilityPools','spellChoicePools','pendingChoices'].includes(key)&&v.some(x=>!object(x)))add(path,'Elementy listy muszą być obiektami.');v.forEach((x,i)=>walk(x,`${path}[${i}]`,'',v));return;}
  if(!object(v))return;
  if(v.huntersMark!==undefined){const p=v.huntersMark;if(!object(p)||!/^1k[1-9]\d*$/.test(p.dice??'')||typeof p.freeResourceId!=='string')add(path+'.huntersMark','Znak wymaga kości, zaklęcia i zasobu darmowych rzuceń.');else{ref('spells',p.spellId,path+'.huntersMark.spellId');if(!(catalogs.classes??[]).some(c=>c.resources?.some(r=>r.id===p.freeResourceId)))add(path+'.huntersMark.freeResourceId','Brak zasobu darmowych rzuceń.');}}
  if(v.freeSpellCast!==undefined){const p=v.freeSpellCast;if(!object(p)||typeof p.freeResourceId!=='string')add(path+'.freeSpellCast','Wymagane zaklęcie i zasób darmowych rzuceń.');else{ref('spells',p.spellId,path+'.freeSpellCast.spellId');if(!(catalogs.classes??[]).some(c=>c.resources?.some(r=>r.id===p.freeResourceId)))add(path+'.freeSpellCast.freeResourceId','Brak zasobu darmowych rzuceń.');}}
  if(v.huntersMarkDice!==undefined&&!/^1k[1-9]\d*$/.test(v.huntersMarkDice))add(path+'.huntersMarkDice','Podaj kość obrażeń Znaku.');
  for(const key of ['concentration','ritual','adventureKit','uniqueSpells','blocksSpellcasting','requiresTarget','createExtraSlots','manualUse'])if(v[key]!==undefined&&typeof v[key]!=='boolean')add(path+'.'+key,'Wymagana wartość logiczna.');
  for(const key of ['innateResourceId','improvisationResourceId'])if(v[key]!==undefined&&!(catalogs.classes??[]).some(c=>c.resources?.some(r=>r.id===v[key])))add(path+'.'+key,'Brak zasobu klasy.');
  if(v.armorTraining!==undefined&&(!Array.isArray(v.armorTraining)||v.armorTraining.some(x=>!['light','medium','heavy','shield'].includes(x))))add(path+'.armorTraining','Dozwolone kategorie: light, medium, heavy, shield.');
  for(const key of ['combatSpeedBonus','combatArmorBonus','spellAttackBonus'])if(v[key]!==undefined&&(!Number.isInteger(v[key])||v[key]<0))add(path+'.'+key,'Premia musi być nieujemną liczbą całkowitą.');
  if(v.visionRange!==undefined&&(!Number.isFinite(v.visionRange)||v.visionRange<0))add(path+'.visionRange','Podaj zasięg widzenia w metrach.');
  if(v.type==='innate_spell'&&v.optionsSource!=='spells')add(path+'.optionsSource','Magia rasowa wymaga katalogu zaklęć.');
  if(v.innateAttribute!==undefined&&!['intelligence','wisdom','charisma'].includes(v.innateAttribute))add(path+'.innateAttribute','Wybierz Inteligencję, Mądrość lub Charyzmę.');
  if(v.pactSlotLevel!==undefined&&(!Number.isInteger(v.pactSlotLevel)||v.pactSlotLevel<1||v.pactSlotLevel>9))add(path+'.pactSlotLevel','Krąg komórki musi być liczbą 1–9.');
  if(v.concentrationEffect!==undefined&&(!object(v.concentrationEffect)||typeof v.concentrationEffect.resourceId!=='string'||typeof v.concentrationEffect.duration!=='string'))add(path+'.concentrationEffect','Efekt wymaga zasobu i czasu trwania.');
  if(v.recovery!==undefined&&path.endsWith('.spellcasting')&&(!object(v.recovery)||!Array.isArray(v.recovery.slotLevels)||v.recovery.slotLevels.some(n=>!Number.isInteger(n)||n<1||n>9)||!Number.isInteger(v.recovery.levelBudget)||v.recovery.levelBudget<1))add(path+'.recovery','Odnowienie wymaga listy kręgów i dodatniego budżetu.');
  for(const key of ['castingTime','components','englishName','sourceUrl'])if(v[key]!==undefined&&typeof v[key]!=='string')add(path+'.'+key,'Wymagany tekst.');
  if(v.spellcasting?.enabled!==undefined&&typeof v.spellcasting.enabled!=='boolean')add(path+'.spellcasting.enabled','Wymagana wartość logiczna.');
  if(v.martialArts!==undefined&&(!object(v.martialArts)||!/^1k[1-9]\d*$/.test(v.martialArts.dice??'')||!catalogs.attributes.some(a=>a.id===v.martialArts.attributeId)))add(path+'.martialArts','Sztuki walki wymagają kości i istniejącego atrybutu.');
  if(v.elementEmpowerment!==undefined){const p=v.elementEmpowerment;if(!object(p)||typeof p.damageType!=='string'||!p.damageType||['armorBonus','speedBonus','reach'].some(k=>!Number.isFinite(p[k])||p[k]<0))add(path+'.elementEmpowerment','Wzmocnienie wymaga typu obrażeń i nieujemnych wartości obrony, ruchu i zasięgu.');}
  if(v.deflectAttack!==undefined&&(!object(v.deflectAttack)||!Number.isFinite(v.deflectAttack.levelBonus)||!/^\d+k\d+$/.test(v.deflectAttack.dice??'')))add(path+'.deflectAttack','Odparcie wymaga premii profilu i kości obrażeń.');
  if(v.monkCombinationDice!==undefined&&!/^\d+k\d+$/.test(v.monkCombinationDice))add(path+'.monkCombinationDice','Podaj kości kombinacji.');
  if(v.includeProficientTool!==undefined&&typeof v.includeProficientTool!=='boolean')add(path+'.includeProficientTool','Wymagana wartość logiczna.');
  if(v.rageRule!==undefined&&(!object(v.rageRule)||typeof v.rageRule.resourceId!=='string'||!Number.isFinite(v.rageRule.damageBonus)||v.rageRule.damageBonus<0))add(path+'.rageRule','Szał wymaga zasobu i nieujemnej premii obrażeń.');
  if(v.rageHitDice!==undefined&&!/^\d+k\d+$/.test(v.rageHitDice))add(path+'.rageHitDice','Podaj kości, np. 1k4.');
  if(v.rageTemporaryHp!==undefined&&(!Number.isInteger(v.rageTemporaryHp)||v.rageTemporaryHp<1))add(path+'.rageTemporaryHp','Wymagana dodatnia liczba HP.');
  if(v.rageSkillIds!==undefined){if(!Array.isArray(v.rageSkillIds))add(path+'.rageSkillIds','Wymagana lista umiejętności.');else for(const id of v.rageSkillIds)ref('skills',id,path+'.rageSkillIds');}
  if(v.mastery!==undefined&&(!object(v.mastery)||typeof v.mastery.weaponKind!=='string'||!v.mastery.weaponKind||!['nick','vex','slow','push','sap','topple','cleave','graze'].includes(v.mastery.effect)))add(path+'.mastery','Mistrzostwo wymaga rodzaju broni i obsługiwanego efektu.');
  if(v.conditionalDamage!==undefined){const p=v.conditionalDamage;if(!object(p)||p.kind!=='precision'||!Number.isInteger(p.count)||p.count<1||p.dice!==`${p.count}k6`)add(path+'.conditionalDamage','Premia precyzji wymaga rodzaju precision, dodatniej liczby kości count i zgodnego dice (np. 2k6).');}
  if(v.difficultyClass!==undefined){const p=v.difficultyClass;if(!object(p)||!Number.isFinite(p.base)||typeof p.proficiency!=='boolean')add(path+'.difficultyClass','Trudność wymaga liczbowej bazy i pola proficiency.');}
  if(v.initiativeAdvantage!==undefined&&typeof v.initiativeAdvantage!=='boolean')add(path+'.initiativeAdvantage','Przewaga inicjatywy wymaga wartości logicznej.');
  if(v.weaponProfile!==undefined){const p=v.weaponProfile;
   if(p.category!==undefined&&!['simple','martial'].includes(p.category))add(path+'.weaponProfile.category','Wymagana kategoria simple lub martial.');
   if(p.light!==undefined&&typeof p.light!=='boolean')add(path+'.weaponProfile.light','Wymagana wartość logiczna.');
   if(p.versatileDice!==undefined&&!/^\d+k\d+$/.test(p.versatileDice))add(path+'.weaponProfile.versatileDice','Podaj kości obrażeń.');
   for(const k of ['thrownRange','longRange'])if(p[k]!==undefined&&(!Number.isFinite(p[k])||p[k]<=0))add(path+'.weaponProfile.'+k,'Wymagany dodatni zasięg.');
   if(!object(p)||!['melee','ranged'].includes(p.kind)||![1,2].includes(p.hands)||!Array.isArray(p.attributeIds)||!p.attributeIds.length)add(path+'.weaponProfile','Broń wymaga rodzaju, 1 lub 2 rąk i listy cech.');
   if(!object(v.damage)||!/^\d+k\d+$/.test(v.damage.dice??''))add(path+'.damage','Broń wymaga kości obrażeń, np. 1k8.');
  }
  if(v.armorDexterityCap!==undefined&&(!Number.isFinite(v.armorDexterityCap)||v.armorDexterityCap<0))add(path+'.armorDexterityCap','Limit musi być nieujemną liczbą.');
  if(v.defaultLoadout!==undefined){if(!object(v.defaultLoadout))add(path+'.defaultLoadout','Wymagany obiekt.');else for(const [key,id] of Object.entries(v.defaultLoadout)){
   if(!['armorId','shieldId'].includes(key))add(path+'.defaultLoadout','Nieobsługiwane miejsce wyposażenia.');
   if(id!==null){ref('equipment',id,path+'.defaultLoadout.'+key);if(!v.itemIds?.includes(id))add(path+'.defaultLoadout.'+key,'Noszony przedmiot musi należeć do zestawu.');}
  }}
  if(v.combatRule!==undefined&&(!object(v.combatRule)||!['one-handed-damage','heavy-dice-minimum','offhand-modifier','ranged-attack','unarmed'].includes(v.combatRule.kind)))add(path+'.combatRule','Nieobsługiwana reguła stylu.');
  if(v.attackProfile!==undefined){const p=v.attackProfile;if(!object(p)||!/^\d+k\d+$/.test(p.dice??'')||!Array.isArray(p.attributeIds)||!p.attributeIds.length||!Number.isFinite(p.range)||p.range<=0||typeof p.addDamageModifier!=='boolean')add(path+'.attackProfile','Nieprawidłowe parametry ataku.');}
  if(v.healthAttributeMultiplier!==undefined&&(!Number.isInteger(v.healthAttributeMultiplier)||v.healthAttributeMultiplier<1))add(path+'.healthAttributeMultiplier','Mnożnik zdrowia musi być dodatnią liczbą całkowitą.');
  if(v.shortRestRecovery!==undefined&&v.shortRestRecovery!=='all'&&(!Number.isInteger(v.shortRestRecovery)||v.shortRestRecovery<0))add(path+'.shortRestRecovery','Odnowienie musi być nieujemną liczbą całkowitą albo all.');
  if(v.maximumAttribute)ref('attributes',v.maximumAttribute,path+'.maximumAttribute');
  for(const id of v.savingThrowProficiencies??[])ref('attributes',id,path+'.savingThrowProficiencies');
  for(const [id,count] of Object.entries(v.countOverrides??{})){ref('abilities',id,path+'.countOverrides');if(!Number.isInteger(count)||count<0)add(path+'.countOverrides','Liczba wyborów musi być nieujemną liczbą całkowitą.');}
  if('requiredCount' in v||'maximumCount' in v||'count' in v){const min=v.requiredCount??v.count??0,max=v.maximumCount??min;const options=v.abilityIds??v.spellIds??v.optionIds;if(max<min)add(path,'Maksimum jest mniejsze od wymaganej liczby.');if(options&&min>new Set(options).size)add(path,'Pula ma za mało opcji.');}
  for(const [k,x] of Object.entries(v))walk(x,`${path}.${k}`,k,v);
  for(const [i,r] of (Array.isArray(v.requirements)?v.requirements:[]).entries()){
   const p=`${path}.requirements[${i}]`;
   if(!object(r)){add(p,'Wymaganie musi być obiektem.');continue;}
   if(['class','race','ability'].includes(r.type))ref(sourceRefs[r.type],r.id,p);
   else if(r.type==='attribute_min'){ref('attributes',r.attributeId,p);if(!Number.isFinite(r.value))add(p,'Brak liczbowego progu.');}
   else if(r.type==='level_min'){if(!Number.isInteger(r.value)||r.value<1)add(p,'Nieprawidłowy poziom.');}
   else if(r.type==='skill_proficiency')ref('skills',r.skillId,p);
   else add(p,'Nieobsługiwany rodzaj wymagania.');
  }
  for(const [i,m] of (Array.isArray(v.statModifiers)?v.statModifiers:[]).entries()){
   const p=`${path}.statModifiers[${i}]`;
   if(!object(m)){add(p,'Modyfikator musi być obiektem.');continue;}
   if(!['add','multiply','setBase'].includes(m.operation)||!Number.isFinite(m.value))add(p,'Nieobsługiwane działanie lub wartość modyfikatora.');
   if(typeof m.target!=='string')add(p,'Brak celu modyfikatora.');
   else if(m.target.startsWith('skills.'))ref('skills',m.target.slice(7),p);
   else if(m.target.startsWith('resources.')){if(![...(catalogs.classes??[]).flatMap(x=>Array.isArray(x.resources)?x.resources:[]),...(catalogs.abilities??[]).flatMap(x=>Array.isArray(x.resourceGrants)?x.resourceGrants:[]),...(catalogs.perks??[]).flatMap(x=>Array.isArray(x.resourceGrants)?x.resourceGrants:[])].some(x=>x.id===m.target.slice(10)))add(p,'Nieznany zasób.');}
   else if(!['stats.maxHp','stats.armorClass','stats.maxMana','stats.initiative','stats.speed'].includes(m.target))add(p,'Nieobsługiwany cel modyfikatora.');
  }
  for(const k of ['selectableAbilityPools','spellChoicePools','resources','resourceGrants'])if(Array.isArray(v[k])){const ids=new Set();v[k].forEach((x,i)=>{if(!object(x)||!x.id||ids.has(x.id))add(`${path}.${k}[${i}]`,'Brak lub powielony identyfikator.');ids.add(x?.id);});}
  for(const [key,idsKey] of [['selectableAbilityPools','abilityIds'],['spellChoicePools','spellIds']])for(const pool of Array.isArray(v[key])?v[key]:[]){
   if(!object(pool)||!Array.isArray(pool[idsKey])||typeof pool.label!=='string'||!pool.label.trim()){add(path+'.'+key,'Pula wymaga etykiety i tablicy opcji.');continue;}
   if(key==='spellChoicePools'){
    const kind=pool.kind??'spell';if(!['spell','cantrip'].includes(kind))add(path+'.'+key,'Nieobsługiwany rodzaj puli zaklęć.');
    if(pool[idsKey].filter(id=>catalogs.spells?.some(s=>s.id===id&&s.kind===kind)).length<(pool.requiredCount??0))add(path+'.'+key,'Za mało zaklęć pasujących do rodzaju puli.');
   }
  }
  for(const choice of [v.pendingChoice,...(Array.isArray(v.pendingChoices)?v.pendingChoices:[])].filter(Boolean))if(!object(choice)||!['skills','abilities','spells'].includes(choice.optionsSource)||!['skill_proficiency','skill_expertise','ability','cantrip','spell','innate_spell'].includes(choice.type))add(path,'Nieprawidłowa definicja dodatkowego wyboru.');
 }
 for(const [name,items] of Object.entries(catalogs)){
  if(name==='config'){if(!object(items))add(name,'Konfiguracja musi być obiektem.');else {
   for(const k of ['steps','attributeMethods'])if(!Array.isArray(items[k])||!items[k].length)add('config.'+k,'Wymagana niepusta tablica.');
   for(const k of ['choiceCounts','proficiencyBonus','formulas'])if(!object(items[k]))add('config.'+k,'Wymagany obiekt.');
   if(typeof items.storageKey!=='string'||!items.storageKey)add('config.storageKey','Wymagany klucz zapisu postaci.');
   if(items.storageKey==='dnd-lite-studio-v08')add('config.storageKey','Klucz jest zarezerwowany dla Studio.');
   if(!Number.isInteger(items.level)||items.level<1)add('config.level','Wymagany dodatni poziom.');
   if(items.schemaVersion!==1)add('config.schemaVersion','Obsługiwana wersja konfiguracji to 1.');
   for(const step of Array.isArray(items.steps)?items.steps:[])if(!object(step)||!['catalog','choices','skills','attributes','perks','equipment','identity','summary'].includes(step.renderer))add('config.steps','Nieobsługiwany renderer etapu.');
   walk(items,name);
  }continue;}
  if(!Array.isArray(items)){add(name,'Katalog musi być tablicą.');continue;}
  items.forEach((item,i)=>{const p=`${name}[${i}]`;if(!object(item)){add(p,'Wpis musi być obiektem.');return;}
   if(typeof item.id!=='string'||!item.id.trim())add(p+'.id','Identyfikator jest wymagany.');
   const title=['tutorials','rules'].includes(name)?'title':'name';if(typeof item[title]!=='string'||!item[title].trim())add(p+'.'+title,'Nazwa lub tytuł jest wymagany.');
   if(name==='classes'&&item.creationStatus!=='preview'&&(!Number.isFinite(item.baseHealth)||item.baseHealth<=0))add(p+'.baseHealth','Klasa gotowa lub testowa wymaga dodatniego zdrowia.');
   if(name==='backgrounds' && (item.originPerkId || item.boostAttributeIds)){
    if(!Array.isArray(item.boostAttributeIds)||item.boostAttributeIds.length!==3||new Set(item.boostAttributeIds).size!==3)add(p,'Wybierz trzy różne cechy pochodzenia.');
    if(!catalogs.perks?.some(t=>t.id===item.originPerkId && t.originOnly))add(p,'Wybierz talent pochodzenia.');
    if(!Array.isArray(item.skillIds)||new Set(item.skillIds).size!==2||item.skillIds.length!==2)add(p,'Wybierz dwie różne umiejętności.');
   }
   if(name==='classes'){
    if(!item.skillsPending&&(item.skillChoiceCount??0)>new Set(Array.isArray(item.availableSkillIds)?item.availableSkillIds:[]).size)add(p+'.skillChoiceCount','Za mało dostępnych umiejętności.');
    const pools=[...(Array.isArray(item.selectableAbilityPools)?item.selectableAbilityPools:[]),...(Array.isArray(item.spellChoicePools)?item.spellChoicePools:[])];
    if(new Set(pools.map(x=>x?.id)).size!==pools.length)add(p,'Identyfikatory pul zdolności i zaklęć muszą być różne.');
   }
   if(['abilities','spells'].includes(name)&&typeof item.description!=='string')add(p+'.description','Opis jest wymagany (może być pusty w szkicu).');
   if(name==='spells'&&(!Number.isInteger(item.level)||item.level<0))add(p+'.level','Wymagany nieujemny poziom zaklęcia.');
   if(name==='spells'&&(!['cantrip','spell'].includes(item.kind)||(!actions.includes(item.abilityType)&&!(item.creationStatus==='preview'&&item.abilityType===null))))add(p,'Nieprawidłowy rodzaj zaklęcia lub akcji.');
   walk(item,p);
  });
 }
 try{issues.push(...validateCatalogs(catalogs).issues);}catch{add('catalogs','Nieprawidłowa struktura zagnieżdżona uniemożliwia pełną kontrolę odwołań.');}
 return {valid:issues.length===0,issues:issues.filter((x,i,a)=>a.findIndex(y=>y.path===x.path&&y.message===x.message)===i)};
}

