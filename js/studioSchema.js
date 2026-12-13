// Formularze zapisują dokładnie format katalogów używany przez kreator.
export const labels = {races:'Rasy',classes:'Klasy',abilities:'Zdolności',spells:'Zaklęcia',skills:'Umiejętności',backgrounds:'Pochodzenia',perks:'Talenty',equipment:'Przedmioty','equipment-sets':'Zestawy wyposażenia',config:'Konfiguracja mechanik',tutorials:'Samouczki',rules:'Instrukcja gry',attributes:'Atrybuty'};
export const fieldLabels = {adventureKit:'Zestaw przygodowy bez dodatkowego ekwipunku pochodzenia',boostAttributeIds:'Trzy cechy pochodzenia',originPerkId:'Talent pochodzenia',originOnly:'Tylko z pochodzenia',originAttribute:'Cecha magii pochodzenia',originMagic:'Magia pochodzenia',backgroundTool:'Biegłość z pochodzenia',includeBackgroundTool:'Dołącz wybrane narzędzie pochodzenia',size:'Rozmiar',bodySize:'Wybrany rozmiar',visionRange:'Widzenie w ciemności (m)',innateSpellIds:'Czary rasowe',innateAttribute:'Cecha magii rasowej',id:'Identyfikator',name:'Nazwa',description:'Opis',storyDescription:'Opis fabularny',beginnerDescription:'Wskazówki dla początkujących',shortDescription:'Krótki opis',creationStatus:'Gotowość',mechanicsStatus:'Stan opracowania zasad',baseHealth:'Bazowe zdrowie',baseMana:'Bazowa mana',baseSpeed:'Bazowy ruch',suggestedAttributes:'Sugerowane atrybuty (kolejność ma znaczenie)',automaticAbilityIds:'Zdolności automatyczne',selectableAbilityPools:'Pule zdolności',spellChoicePools:'Pule zaklęć',availableSpellIds:'Dostępne zaklęcia',availableSkillIds:'Dostępne umiejętności',skillChoiceCount:'Liczba biegłości do wyboru',equipmentSetIds:'Zestawy wyposażenia',resources:'Zasoby klasowe',resourceGrants:'Przyznane zasoby',requirements:'Wymagania',statModifiers:'Modyfikatory statystyk',source:'Źródła',resourceCost:'Koszt zasobu',uses:'Limit użyć',recharge:'Odnawianie',images:'Ilustracje 2:3',male:'Wariant męski',female:'Wariant żeński',image:'Starsza ilustracja',requiredCount:'Wymagana liczba',maximumCount:'Maksymalna liczba',optionIds:'Dozwolone opcje',abilityIds:'Zdolności',spellIds:'Zaklęcia',skillIds:'Biegłości',itemIds:'Przedmioty',classIds:'Klasy',attributeId:'Atrybut',skillId:'Umiejętność',pendingChoice:'Dodatkowy wybór',pendingChoices:'Dodatkowe wybory',type:'Typ',kind:'Rodzaj',level:'Poziom',label:'Etykieta',title:'Tytuł',text:'Treść',intro:'Wprowadzenie',help:'Pomoc',playStyle:'Styl gry',difficulty:'Trudność',operation:'Działanie',target:'Cel modyfikatora',value:'Wartość',maximum:'Maksimum',status:'Status',optionsSource:'Katalog opcji',step:'Etap',count:'Liczba',school:'Szkoła',abilityType:'Rodzaj akcji',armorValue:'Wartość pancerza',damage:'Obrażenia',properties:'Właściwości'};
Object.assign(fieldLabels,{freeSpellCast:'Zaklęcie z oddzielną pulą darmowych rzuceń'});
export const refs = {excludedOriginPerkId:'perks',conflictingAbilityId:'abilities',boostAttributeIds:'attributes',originPerkId:'perks',originAttribute:'attributes',innateSpellIds:'spells',innateAttribute:'attributes',automaticAbilityIds:'abilities',abilityIds:'abilities',availableSpellIds:'spells',spellIds:'spells',availableSkillIds:'skills',skillIds:'skills',skillId:'skills',suggestedAttributes:'attributes',attributeId:'attributes',equipmentSetIds:'equipment-sets',itemIds:'equipment',classIds:'classes'};
export const sourceRefs = {race:'races',class:'classes',ability:'abilities',background:'backgrounds',perk:'perks',equipment:'equipment',spell:'spells'};
Object.assign(refs,{spellId:'spells'});
Object.assign(refs,{atWillSpellIds:'spells'});
Object.assign(fieldLabels,{createExtraSlots:'Tworzenie dodatkowych komórek przez Zaklinacza',manualUse:'Przycisk rozliczenia kosztu po potwierdzeniu warunków przy stole'});
Object.assign(fieldLabels,{combatSpeedBonus:'Premia do ruchu w trybie bojowym',combatArmorBonus:'Premia do KP w trybie bojowym',spellAttackBonus:'Premia do ataku zaklęciem',uniqueSpells:'Nie powtarzaj zaklęć z automatycznych darów i wcześniejszych pul',atWillSpellIds:'Zaklęcia bez komórek dzięki inwokacji',armorTraining:'Wyszkolenie w pancerzach',blocksSpellcasting:'Forma blokuje rzucanie nowych zaklęć',pactSlotLevel:'Krąg komórki magii paktu',innateResourceId:'Zasób Wrodzonej magii',improvisationResourceId:'Zasób Improwizacji',concentrationEffect:'Zdolność wymagająca koncentracji',levelBudget:'Suma kręgów odnawianych komórek',slotLevels:'Dozwolone kręgi komórek',requiresTarget:'Wymaga wpisania celu',sourceName:'Nazwa w źródle'});
Object.assign(fieldLabels,{huntersMark:'Parametry Znaku łowcy',huntersMarkDice:'Kość Znaku ze specjalizacji',spellId:'Zaklęcie',freeResourceId:'Zasób darmowych rzuceń',castingTime:'Czas rzucania',components:'Składniki',concentration:'Wymaga koncentracji',ritual:'Można rzucić jako rytuał',englishName:'Nazwa angielska',sourceUrl:'Źródło zasad',spellcasting:'Magia klasy',enabled:'Obsługa rzucania na karcie'});
Object.assign(fieldLabels,{weaponMasteryStatus:'Mistrzostwo broni',duplicateSkillPolicy:'Powtarzające się biegłości',weaponProfile:'Parametry broni',attributeIds:'Dozwolone cechy ataku',hands:'Wymagane ręce',paired:'Para lekkich broni',range:'Zasięg (m)',armorCategory:'Rodzaj pancerza',armorDexterityCap:'Limit premii ze Zręczności (0: pomiń cechę)',recommendedStyleIds:'Polecane style walki',defaultLoadout:'Domyślnie noszony sprzęt',armorId:'Noszony pancerz',shieldId:'Noszona tarcza',combatRule:'Reguła stylu walki',attackProfile:'Parametry ataku zdolności',addDamageModifier:'Dodawaj modyfikator do obrażeń'});
Object.assign(refs,{attributeIds:'attributes',recommendedStyleIds:'abilities',rageSkillIds:'skills'});
Object.assign(refs,{proficientToolId:'equipment'});
Object.assign(fieldLabels,{martialArts:'Sztuki walki',elementEmpowerment:'Wzmocnienie żywiołem',armorBonus:'Premia obrony',speedBonus:'Premia ruchu',reach:'Zasięg wręcz',proficientToolId:'Narzędzia biegłości',includeProficientTool:'Przyznaj wybrane narzędzia',monkCombinationDice:'Kości kombinacji Mnicha',deflectAttack:'Odparcie ataku',levelBonus:'Stała premia profilu',category:'Kategoria broni',light:'Lekka broń',versatileDice:'Kości oburącz',thrownRange:'Zasięg rzutu',longRange:'Dalszy zasięg'});
Object.assign(fieldLabels,{rageRule:'Zasady aktywnego Szału',damageBonus:'Premia obrażeń',rageHitDice:'Kości trafienia podczas Szału',rageTemporaryHp:'Tymczasowe HP po ataku w Szale',rageSkillIds:'Umiejętności Pierwotnej siły'});
Object.assign(fieldLabels,{conditionalDamage:'Warunkowe obrażenia',initiativeAdvantage:'Przewaga inicjatywy',difficultyClass:'Trudność iluzji',base:'Baza',proficiency:'Dodaj premię z biegłości',mastery:'Mistrzostwo',weaponKind:'Rodzaj broni',offhandWeaponKind:'Rodzaj drugiej broni',offhandName:'Nazwa drugiej broni',effect:'Efekt mistrzostwa',finesse:'Finezyjna'});
export const actions = ['main_action','bonus_action','reaction','passive'];
export const optionLabels={ready:'Gotowe',playtest:'Zasady testowe',preview:'Tylko podgląd',main_action:'Akcja główna',bonus_action:'Akcja dodatkowa',reaction:'Reakcja',passive:'Pasywna',add:'Dodaj',multiply:'Pomnóż',setBase:'Ustaw wartość bazową',cantrip:'Sztuczka',spell:'Zaklęcie',class:'Klasa',race:'Rasa',ability:'Zdolność',background:'Pochodzenie',perk:'Talent',equipment:'Przedmiot',level_min:'Minimalny poziom',attribute_min:'Minimalna cecha',skill_proficiency:'Biegłość w umiejętności','stats.maxHp':'Maksymalne zdrowie','stats.maxMana':'Maksymalna mana','stats.armorClass':'Klasa pancerza','stats.initiative':'Inicjatywa','stats.speed':'Ruch'};
export const help={creationStatus:'Gotowe i testowe wpisy można wybierać w kreatorze. „Tylko podgląd” blokuje wybór, ale zachowuje opis.',baseHealth:'Bazowe zdrowie klasy przed premiami. Wymagane dla klasy gotowej lub testowej.',baseMana:'Pozostaw puste, jeśli zasady many nie są ustalone. Studio nie dopisuje mechaniki.',automaticAbilityIds:'Przyznawane automatycznie po wyborze klasy.',source:'Informacja, skąd pochodzi zdolność. Sam wpis źródła nie przyznaje zdolności — dodaj jej ID także do klasy, rasy lub odpowiedniej puli.',requirements:'Wszystkie wymagania muszą być spełnione jednocześnie. Po zmianie rodzaju dodaj odpowiednie pole: ID, atrybut i wartość albo umiejętność.',selectableAbilityPools:'Każda pula ma własny, unikalny identyfikator oraz minimalną i maksymalną liczbę wyborów.',spellChoicePools:'Opcje muszą pasować do rodzaju puli: sztuczki albo zaklęcia.',statModifiers:'Działają na istniejących statystykach silnika. Studio nie obsługuje dowolnych wzorów JavaScript.',images:'Ścieżki względem strony gry, np. assets/images/classes/fighter-male.webp. Pełna sylwetka 2:3.',resourceCost:'Koszt opisowy liczbowy lub koszt nazwanego zasobu. Nie tworzy automatycznie nowego rodzaju mechaniki.',storageKey:'Klucz zapisu postaci w kreatorze. Jego zmiana odłączy wcześniejsze zapisy graczy; Studio używa osobnego, stałego klucza.'};
export const templates = {
 images:{male:null,female:null}, requirements:{type:'class',id:''}, source:{type:'class',id:''},
 statModifiers:{target:'stats.maxHp',operation:'add',value:0},
 selectableAbilityPools:{id:'nowa-pula',label:'Nowa pula',abilityIds:[],requiredCount:1,maximumCount:1,requirements:[]},
 spellChoicePools:{id:'nowa-pula',label:'Nowa pula',spellIds:[],kind:'spell',requiredCount:1,maximumCount:1,requirements:[]},
 resources:{id:'nowy-zasob',name:'Nowy zasób',maximum:1,recharge:'long_rest',status:'roboczy'},
 resourceGrants:{id:'nowy-zasob',name:'Nowy zasób',maximum:1,recharge:'long_rest',status:'roboczy'},
 pendingChoice:{type:'skill_proficiency',count:1,step:'skills',optionsSource:'skills',label:'Wybierz umiejętność'},
 pendingChoices:{id:'nowy-wybor',type:'skill_proficiency',count:1,step:'skills',optionsSource:'skills',label:'Wybierz umiejętność'},
 damage:{dice:'',type:'',status:'roboczy'}
};
export const optional = {
 classes:{creationStatus:'preview',images:templates.images,baseSpeed:null,requirements:[]},
 races:{creationStatus:'preview',images:templates.images},
 abilities:{creationStatus:'preview',requirements:[],pendingChoice:templates.pendingChoice},
 spells:{creationStatus:'preview',uses:null,recharge:null,parameters:{}},
 perks:{requirements:[],pendingChoices:[],resourceGrants:[]}, backgrounds:{pendingChoices:[]}
};
export const numeric = new Set(['baseHealth','baseMana','baseSpeed','resourceCost','uses','maximum','value','requiredCount','maximumCount','count','level','skillChoiceCount','armorValue','amount']);
export function referenceFor(key,parent,ancestors=[]) {
 if(['armorId','shieldId'].includes(key)&&ancestors.includes('defaultLoadout'))return 'equipment';
 if(['maximumAttribute','savingThrowProficiencies'].includes(key))return 'attributes';
 if(key==='attributes'&&ancestors.includes('unarmoredDefense'))return 'attributes';
 if(refs[key]) return refs[key];
 if(key==='optionIds') return parent.optionsSource;
 if(key==='id' && (ancestors.includes('source') || ancestors.includes('requirements'))) return sourceRefs[parent.type];
 return null;
}
export function enumFor(key,parent,ancestors,catalogs) {
 if(key==='category'&&ancestors.includes('weaponProfile'))return ['simple','martial'];
 if(key==='effect'&&ancestors.includes('mastery'))return ['nick','vex','slow','push','sap','topple','cleave','graze'];
 if(key==='kind'&&ancestors.includes('conditionalDamage'))return ['precision'];
 if(key==='kind'&&ancestors.includes('weaponProfile'))return ['melee','ranged'];
 if(key==='kind'&&ancestors.includes('combatRule'))return ['one-handed-damage','heavy-dice-minimum','offhand-modifier','ranged-attack','unarmed'];
 if(key==='armorCategory')return ['light','medium','heavy','shield'];
 if(key==='weaponMasteryStatus')return ['deferred','enabled'];
 if(key==='duplicateSkillPolicy')return ['replacement'];
 const list=value=>Array.isArray(value)?value:[];
 const resources=[...list(catalogs.classes).flatMap(x=>list(x.resources)),...list(catalogs.abilities).flatMap(x=>list(x.resourceGrants)),...list(catalogs.perks).flatMap(x=>list(x.resourceGrants))].filter(x=>x&&typeof x.id==='string');
 if(key==='resourceId')return [...new Set(resources.map(x=>x.id))];
 if(key==='catalog')return Object.keys(catalogs).filter(k=>k!=='config');
 if(key==='step')return list(catalogs.config?.steps).map(x=>x?.id).filter(Boolean);
 if(key==='creationStatus') return ['ready','playtest','preview'];
 if(key==='operation') return ['add','multiply','setBase'];
 if(key==='kind'||key==='spellKind') return ['cantrip','spell'];
 if(key==='optionsSource') return ['skills','abilities','spells'];
 if(key==='abilityType') return actions;
 if(key==='target') return ['stats.maxHp','stats.armorClass','stats.maxMana','stats.initiative','stats.speed',...list(catalogs.skills).map(x=>'skills.'+x.id),...new Set(resources.map(x=>'resources.'+x.id))];
 if(key==='type') {
  if(ancestors.includes('requirements')) return ['class','race','ability','level_min','attribute_min','skill_proficiency'];
  if(ancestors.includes('source')) return ['race','class','background','perk','equipment','spell'];
  if(ancestors.some(x=>x==='pendingChoice'||x==='pendingChoices')) return ['skill_proficiency','skill_expertise','ability','cantrip','spell'];
  if(ancestors[0]==='abilities') return actions;
 }
 return null;
}
export function newEntry(catalog,catalogs) {
 // Nowe wpisy korzystają z kształtu istniejącego katalogu.
 const first=catalogs[catalog]?.[0]??{id:'',name:''};
 const blank=v=>Array.isArray(v)?[]:v===null?null:typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,blank(x)])):typeof v==='number'?0:typeof v==='boolean'?false:'';
 const result=blank(first);result.id='nowy-wpis';if('name' in result)result.name='Nowy wpis';
 if(catalog==='classes'){Object.assign(result,{creationStatus:'preview',baseHealth:null,baseMana:null});if('healthAttributeMultiplier' in result)result.healthAttributeMultiplier=3;}
 if(catalog==='abilities'){Object.assign(result,{type:'passive',resourceCost:null,uses:null,recharge:null});delete result.pendingChoice;}
 if(catalog==='spells')Object.assign(result,{kind:'spell',level:1,abilityType:'main_action',resourceCost:null});
 if(catalog==='equipment')result.type='gear';
 return result;
}

