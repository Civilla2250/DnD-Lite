import {calculateCharacterStats} from './statCalculator.js';
import {playState,remainingResource,setResource,takeRest,grantTemporaryHp,activateForm,convertSorcery} from './classPlay.js';

export function renderClassPlay(parent,character,catalogs,onChange){
 const section=document.createElement('section');section.className='class-play';parent.append(section);
 const node=(tag,text,host=section)=>{const e=document.createElement(tag);e.textContent=text;host.append(e);return e;};
 const action=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=()=>{fn();onChange();draw();};return b;};
 const field=(label,value,fn,type='number')=>{const l=node('label',label);const input=document.createElement('input');input.type=type;input.value=value??'';if(type==='number')input.min='0';l.append(input);input.onchange=()=>{fn(type==='number'?Number(input.value):input.value);onChange();draw();};return input;};
 function draw(){
  section.replaceChildren();const state=playState(character),computed=calculateCharacterStats(character,catalogs);
  node('h2','Karta podczas gry');node('p','Liczniki zapisują się z postacią. Koszty działań, koncentrację, czas i decyzje Mistrza Gry rozstrzygacie przy stole.');
  node('p','Rzuty obronne: '+catalogs.attributes.map(a=>`${a.name}: ${computed.savingThrows[a.id]??'—'}`).join('; '));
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
   node('h3','Konwersja wspólnej puli magii');node('p','Maksymalnie 3 punkty. Tworzenie dodatkowych komórek ponad pulę pozostaje otwarte; tutaj można odzyskać zużytą komórkę.');
   for(const rank of [1,2]){
    action(`Komórka ${rank}. kręgu → ${rank} pkt (bez akcji)`,()=>{if(!convertSorcery(character,catalogs,rank,'to-points'))alert('Brak komórki lub przekroczenie limitu 3 punktów.');});
    action(`${rank===1?2:3} pkt → komórka ${rank}. kręgu (akcja dodatkowa)`,()=>{if(!convertSorcery(character,catalogs,rank,'to-slot'))alert('Brak punktów lub komórki są już pełne.');});
   }
  }
  const ids=new Set(Object.values(character.abilities).flat().map(a=>a.id));
  const owned=catalogs.abilities.filter(a=>ids.has(a.id));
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
   for(const item of catalogs.equipment.filter(i=>inventory.has(i.id)&&i.type==='armor'&&(key==='shieldId'?i.id==='shield':i.id!=='shield'))){const o=document.createElement('option');o.value=item.id;o.textContent=item.name;s.append(o);}s.value=character.loadout[key]??'';
   s.onchange=()=>{character.loadout[key]=s.value||null;onChange();draw();};
  }
  field('Wygląd form, towarzysza, instrumenty, narzędzia i notatki z gry',state.notes??'',v=>state.notes=v,'text');
 }
 draw();
}
