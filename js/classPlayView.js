import {calculateCharacterStats} from './statCalculator.js';
import {reconcileRage} from './rage.js';
import {spendMonkKi,activateMonkElement,recoverMonk,spendAbilityResource} from './classPlay.js';
import {renderSpellcasting} from './spellcastingView.js';
import {renderPaladinPlay} from './paladinView.js';
import {castRacialSpell,playState,remainingResource,setResource,takeRest,grantTemporaryHp,activateForm,convertSorcery,startRage,endRage,recordRageAttack} from './classPlay.js';

export function renderClassPlay(parent,character,catalogs,onChange){
 let recoveryRoll=1;
 const section=document.createElement('section');section.className='class-play';parent.append(section);
 const node=(tag,text,host=section)=>{const e=document.createElement(tag);e.textContent=text;host.append(e);return e;};
 const action=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=()=>{fn();onChange();draw();};return b;};
 const field=(label,value,fn,type='number')=>{const l=node('label',label);const input=document.createElement('input');input.type=type;input.value=value??'';if(type==='number')input.min='0';l.append(input);input.onchange=()=>{fn(type==='number'?Number(input.value):input.value);onChange();draw();};return input;};
 function draw(){
  section.replaceChildren();const state=playState(character),computed=calculateCharacterStats(character,catalogs);
  node('h2','Karta podczas gry');node('p','Liczniki zapisują się z postacią. Koszty działań, koncentrację, czas i decyzje Mistrza Gry rozstrzygacie przy stole.');
  for(const magic of [computed.ancestry,computed.originMagic]){
   if(!magic.spells.length)continue;
   const origin=magic===computed.originMagic;
   node('h3',origin?'Magia pochodzenia':'Magia rasowa');
   node('p',magic.lines.at(-2));
   for(const spell of magic.spells){
    const details=node('details','');
    node('summary',spell.name,details);
    node('p',[spell.castingTime,spell.range,spell.duration,spell.components].join(' • '),details);
    node('p',spell.description,details);
    const cast=(level)=>{if(!castRacialSpell(character,catalogs,spell.id,level,origin))alert('Nie możesz teraz rzucić tego czaru. Sprawdź zasoby, cechy i aktywne efekty.');};
    const add=(label,level)=>{const b=action(label,()=>cast(level));details.append(b);};
    add(origin?(spell.level?'Rzuć bez komórki — użycie talentu':'Rzuć sztuczkę talentu'):spell.level?'Rzuć bez komórki — zużyj użycie rasowe':'Rzuć sztuczkę rasową',0);
    if(spell.level)for(const r of computed.resources.filter(r=>r.id.startsWith('spell-slots-'))){
     const n=Number(r.id.split('-').at(-1));
     if(n>=spell.level)add('Rzuć za komórkę — krąg '+n,n);
    }
   }
   if(state.concentration?.racial && Boolean(state.concentration.originMagic)===origin){
    node('p','Koncentracja: '+catalogs.spells.find(s=>s.id===state.concentration.spellId)?.name);
    action(origin?'Zakończ koncentrację talentu':'Zakończ koncentrację rasową',()=>state.concentration=null);
   }
  }
  if(computed.rage.rule){
   node('h3',computed.rage.active?'Szał — aktywny':'Szał — nieaktywny');
   node('p','Możesz rozpocząć Szał również podczas eksploracji (free roam). Koszt: 1 użycie, akcja dodatkowa; maksymalnie 10 minut czasu w grze, odmierzanego z MG. W kolejności tur kończy się, gdy do końca własnej tury nie wykonasz ataku.');
   if(computed.rage.active){
    node('p','Odporność na obrażenia obuchowe, kłute i cięte; przewaga testów i rzutów obronnych na Siłę. Premia +2 uwzględniona tylko w atakach wykorzystujących Siłę.');
    action('Zakończ Szał (brak ataku / 10 minut / utrata działania)',()=>endRage(character));
    const toggle=action(state.rageUseStrength?'Używaj zwykłych cech':'Używaj Siły w atakach finezyjnych i Pierwotnej sile',()=>state.rageUseStrength=!state.rageUseStrength);toggle.setAttribute('aria-pressed',String(Boolean(state.rageUseStrength)));
    node('p',state.rageUseStrength?'Pierwotna siła: Akrobatyka, Zastraszanie, Percepcja, Skradanie i Sztuka przetrwania używają Siły. Przełącz przed testem, jeśli chcesz użyć zwykłej cechy.':'Pierwotna siła: możesz przełączyć wskazane umiejętności na Siłę.');
    if(computed.rage.temporaryHp)action('Wykonano atak w rzeczywistym starciu — przyznaj 3 tymczasowe HP',()=>recordRageAttack(character,catalogs));
    if(Object.values(character.abilities).flat().some(a=>a.id==='barbarian-spec-zelota'))node('p','Po wykonanym ataku w rzeczywistym starciu, także pudle: ulecz innego sojusznika do 3 m o 1k4. Rzut i zdrowie sojusznika rozlicz przy stole. Bez dodatkowej akcji i samoleczenia.');
   }else{
    const start=action('Rozpocznij Szał — zużyj 1 użycie',()=>{if(!startRage(character,catalogs))alert('Nie można rozpocząć Szału: brak użyć lub ciężki pancerz.');});
    start.disabled=computed.rage.heavy||!(remainingResource(character,computed.resources.find(r=>r.id===computed.rage.rule.resourceId)??{})>0);
    if(computed.rage.heavy)node('p','Ciężki pancerz uniemożliwia Szał.');
   }
  }
  node('p','Rzuty obronne: '+catalogs.attributes.map(a=>`${a.name}: ${computed.savingThrows[a.id]??'—'}`).join('; '));
  if(computed.initiativeAdvantage)node('p','Inicjatywa z przewagą: rzuć 2k20, wybierz wyższy wynik i dodaj premię inicjatywy (gdy nie znosi jej utrudnienie).');
  for(const dc of computed.difficultyClasses)node('p',`${dc.name} — ${dc.label}: ${dc.value??'uzupełnij cechy'}.`);
  if(computed.monk.martial){
   node('h3','Sztuki walki i Ki');node('p',computed.monk.enabled?'Sztuki walki aktywne. W turze wybierz jedną akcję dodatkową: cios, Grad ciosów, Cierpliwą obronę, Krok wiatru lub Wzmocnienie żywiołem.':'Sztuki walki wyłączone: zdejmij pancerz i tarczę oraz odłóż broń spoza broni mnicha.');
   const toggle=action(state.monkNonMonkWeapon?'Odłożono broń spoza broni mnicha':'Używam broni spoza broni mnicha',()=>state.monkNonMonkWeapon=!state.monkNonMonkWeapon);toggle.setAttribute('aria-pressed',String(Boolean(state.monkNonMonkWeapon)));
   const dex=computed.attributes.dexterity?.modifier, wis=computed.attributes.wisdom?.modifier,sign=n=>`${n>=0?'+':''}${n}`;
   if(Number.isFinite(dex)&&computed.monk.deflect)node('p',`Odparcie: redukcja 1k10 ${sign(dex+computed.monk.deflect.levelBonus)}. Przekierowanie po redukcji do zera: ${computed.monk.deflect.dice} ${sign(dex)}, obrona na Zręczność. Cel widoczny: do 1,5 m po ataku wręcz albo 18 m po dystansowym (bez całkowitej osłony).`);
   node('p','Przyciski poniżej odejmują koszt. Rzuty, trafienia, warunki reakcji i liczbę akcji rozliczacie przy stole. Cierpliwa obrona i Krok wiatru mają też warianty bez Ki opisane w zdolnościach.');
   for(const name of ['Grad ciosów — 2 ciosy','Cierpliwa obrona — Wycofanie i Unik','Krok wiatru — Sprint i Wycofanie','Przekierowanie po odparciu do zera'])action(name+' — zużyj 1 Ki',()=>{if(!spendMonkKi(character,catalogs))alert('Brak Ki.');});
   if(Object.values(character.abilities).flat().some(a=>a.id==='monk-przeplyw-energii')){
    node('p',`Przepływ energii: 1k6 ${Number.isFinite(wis)?sign(wis):'+ Mądrość'} leczenia, dotyk. Zamiast jednego ciosu opłaconego Gradu bez kolejnego kosztu; osobna akcja kosztuje 1 Ki.`);
    action('Przepływ energii jako osobna akcja — zużyj 1 Ki',()=>{if(!spendMonkKi(character,catalogs))alert('Brak Ki.');});
    action('Harmonia — zużyj 1 użycie',()=>{const r=computed.resources.find(r=>r.id==='harmony');if(!r||remainingResource(character,r)<1)alert('Brak użyć Harmonii.');else setResource(character,catalogs,'harmony',remainingResource(character,r)-1);});
   }
   if(computed.monk.element){
    node('p',`Wzmocnienie żywiołem: ${computed.monk.element.name} — ${computed.monk.elementActive?'AKTYWNE, wyłącz po minucie czasu w grze':'nieaktywne'}.`);
    if(computed.monk.elementActive){node('p',computed.monk.element.description);action('Zakończ Wzmocnienie żywiołem',()=>state.activeMonkElementId=null);}
    else action('Wzmocnienie żywiołem — zużyj 1 Ki',()=>{if(!activateMonkElement(character,catalogs))alert('Brak Ki lub wybranego żywiołu.');});
   }
   node('p','Wewnętrzna regeneracja: tylko przy rzucie na inicjatywę, 1 użycie. Odnawia Ki i leczy 1k6 + 3. Wpisz wynik własnego rzutu k6.');
   const die=field('Wynik k6 Wewnętrznej regeneracji',recoveryRoll,v=>recoveryRoll=v);die.min='1';die.max='6';die.step='1';
   action('Użyj Wewnętrznej regeneracji przy inicjatywie',()=>{if(!recoverMonk(character,catalogs,recoveryRoll))alert('Brak użycia lub nieprawidłowy wynik k6 (1–6).');});
  }
  renderPaladinPlay(section,character,catalogs,onChange,draw);
  renderSpellcasting(section,character,catalogs,computed,onChange,draw);
  if(computed.attacks.length){
   node('h3','Ataki — wybierz broń używaną w danej chwili');
   node('p','Rzut ataku: 1k20 + podana premia. Domyślnie używamy korzystniejszej dozwolonej cechy; w Szale możesz wybrać Siłę. To dostępne opcje, nie dodatkowe ataki w turze.');
   for(const a of computed.attacks)node('p',`${a.name}: atak ${a.attackBonus>=0?'+':''}${a.attackBonus}; obrażenia ${a.damage}${a.range?`; zasięg ${a.range} m`:''}. ${a.notes}`);
  }
  field('Aktualne zdrowie (własne, także w formie)',state.currentHp??computed.stats.maxHp,v=>state.currentHp=Math.max(0,Math.min(computed.stats.maxHp??v,v)));
  field('Tymczasowe zdrowie — aktualne',state.temporaryHp??0,v=>state.temporaryHp=Math.max(0,v));
  const temp=field('Przyznaj tymczasowe zdrowie (nie sumuje się)',0,v=>grantTemporaryHp(character,v));temp.dataset.tempHp='true';
  node('h3','Oddzielne zasoby');
  for(const r of computed.resources){const control=field(`${r.name} — maksimum ${r.maximum??'nieustalone'}`,remainingResource(character,r),v=>setResource(character,catalogs,r.id,v));control.max=r.maximum??'';control.disabled=!Number.isFinite(r.maximum);
   node('small',r.shortRestRecovery==='all'||r.recharge==='short_rest'?'Krótki lub długi odpoczynek: pełna pula.':`Długi odpoczynek: pełna pula.${r.shortRestRecovery?` Krótki: +${r.shortRestRecovery}.`:''}`);
  }
  action('Krótki odpoczynek — odnów zasoby',()=>{if(confirm('Odnowić zasoby zgodnie z krótkim odpoczynkiem? Zdrowie i inne efekty rozstrzyga MG.'))takeRest(character,catalogs,'short');});
  action('Długi odpoczynek — odnów zasoby',()=>{if(confirm('Odnowić wszystkie zasoby? Zdrowie i pozostałe skutki odpoczynku ustalcie z MG.'))takeRest(character,catalogs,'long');});
  if(character.class?.id==='sorcerer'){
   node('h3','Konwersja wspólnej puli magii');node('p','Maksymalnie 3 punkty magii. Według D&D 2024 możesz tworzyć dodatkowe komórki ponad zwykłą pulę; znikają po długim odpoczynku. Odpoczynek wykonujesz tylko własnym przyciskiem.');
   for(const rank of [1,2]){
    action(`Komórka ${rank}. kręgu → ${rank} pkt (bez akcji)`,()=>{if(!convertSorcery(character,catalogs,rank,'to-points'))alert('Brak komórki lub przekroczenie limitu 3 punktów.');});
    action(`${rank===1?2:3} pkt → komórka ${rank}. kręgu (akcja dodatkowa)`,()=>{if(!convertSorcery(character,catalogs,rank,'to-slot'))alert('Brak punktów magii.');});
   }
  }
  const ids=new Set(Object.values(character.abilities).flat().map(a=>a.id));
  const owned=catalogs.abilities.filter(a=>ids.has(a.id));
  const manual=owned.filter(a=>a.manualUse&&a.resourceCost?.amount>0);
  if(manual.length){
   node('h3','Rozlicz koszt zdolności');node('p','Najpierw potwierdź przy stole warunki, cel i dostępność akcji. Przycisk odejmuje koszt; rzuty i skutki rozliczasz według opisu.');
   const label=node('label','Zdolność do rozliczenia'),select=document.createElement('select');label.append(select);
   for(const a of manual){const o=node('option',a.name,select);o.value=a.id;}
   const details=node('p','');const use=action('Warunki spełnione — zużyj zasób zdolności',()=>{if(!spendAbilityResource(character,catalogs,select.value))alert('Nie ma wystarczającej liczby użyć.');});
   const update=()=>{const a=manual.find(a=>a.id===select.value),r=computed.resources.find(r=>r.id===a.resourceCost.resourceId);details.textContent=`${a.description} Koszt: ${a.resourceCost.amount} — ${r?.name??a.resourceCost.resourceId}.`;use.disabled=!r||remainingResource(character,r)<a.resourceCost.amount;};select.onchange=update;update();
  }
  if(owned.some(a=>a.armorModel)){
   node('h3','Tryb pancerza technomaga');node('p',state.armorMode==='representative'?'Tryb reprezentacyjny: KP 10 + Zręczność; bez bojowych cech modelu.':'Tryb bojowy: używaj cech wybranego modelu. Pełne zasady pancerzy pozostają do ustalenia.');
   action('Przełącz tryb pancerza (akcja dodatkowa, bez kosztu)',()=>state.armorMode=state.armorMode==='representative'?'combat':'representative');
  }
  for(const a of owned.filter(a=>a.recipes)){
   node('h3','Mikstury Alchemika');node('p','Na start i po długim odpoczynku wybierz łącznie 3 mikstury; mogą być zapisywane w dowolnych ilościach według ustaleń przy stole. Szybka synteza kosztuje akcję i 1 punkt inżynierii. Liczniki zmieniaj po przygotowaniu lub użyciu; odpoczynek nie wybiera receptur za Ciebie.');
   state.mixtures??={};
   node('p',`Łącznie zapisano: ${Object.values(state.mixtures).reduce((n,x)=>n+x,0)}. Początkowa pula: 3.`);
   for(const recipe of a.recipes){field(recipe.name,state.mixtures[recipe.id]??0,v=>state.mixtures[recipe.id]=Math.max(0,Math.floor(v)));node('small',recipe.description);}
  }
  if(computed.forms.length){
   node('h3','Aktualna forma');const l=node('label','Wybierz poznaną formę (zużywa 1 przemianę)');const select=document.createElement('select');l.append(select);
   const base=document.createElement('option');base.value='';base.textContent='Własna postać';select.append(base);
   for(const form of computed.forms){const o=document.createElement('option');o.value=form.id;o.textContent=form.name;select.append(o);}select.value=state.activeFormId??'';
   action('Zmień / zakończ formę',()=>{if(!activateForm(character,catalogs,select.value))alert('Nie można przyjąć tej formy: brakuje użycia przemiany.');});
   node('p',`KP: ${computed.stats.armorClass??'—'}, ruch: ${computed.stats.speed??'—'} m. Zmiana formy nie zmienia własnego zdrowia. Obrona formy Obrońcy i dodatkowe tymczasowe HP wymagają rozstrzygnięcia zgodnie z otwartymi ustaleniami.`);
  }
  for(const pet of computed.companions){
   node('h3',pet.name);const petState=state.companions[pet.id]??={hp:pet.maxHp,compact:false};
   field(`Zdrowie towarzysza (maks. ${pet.maxHp})`,petState.hp,v=>petState.hp=Math.max(0,Math.min(pet.maxHp,v)));
   if(pet.compactMode)action(petState.compact?'Przełącz automat w tryb aktywny':'Przełącz automat w tryb kompaktowy',()=>petState.compact=!petState.compact);
   node('p',petState.compact?'Tryb kompaktowy: automat nie atakuje; zachowuje te same HP.':`KP ${pet.armorClass}; ruch ${pet.speed} m; atak ${pet.attack}; obrażenia ${pet.damage}.`);
  }
  node('h3','Noszony pancerz i tarcza');character.loadout??={armorId:null,shieldId:null};
  for(const [key,label] of [['armorId','Pancerz'],['shieldId','Tarcza']]){
   const l=node('label',label),s=document.createElement('select');l.append(s);const empty=document.createElement('option');empty.value='';empty.textContent='Nie używam';s.append(empty);
   const inventory=new Set(character.equipment.items.map(i=>typeof i==='string'?i:i.id));
   for(const item of catalogs.equipment.filter(i=>inventory.has(i.id)&&i.type==='armor'&&(key==='shieldId'?(i.armorCategory==='shield'||i.id==='shield'):!(i.armorCategory==='shield'||i.id==='shield')))){const o=document.createElement('option');o.value=item.id;o.textContent=item.name;s.append(o);}s.value=character.loadout[key]??'';
   s.onchange=()=>{character.loadout[key]=s.value||null;reconcileRage(character,catalogs);onChange();draw();};
  }
  field('Wygląd form, towarzysza, instrumenty, narzędzia i notatki z gry',state.notes??'',v=>state.notes=v,'text');
 }
 draw();
}
