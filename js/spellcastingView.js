import {castPreparedSpell,endConcentration,transferHuntersMark,remainingResource,activateInnateMagic,recoverMagic,activateConcentrationAbility,playState} from './classPlay.js';

export function renderSpellcasting(parent,character,catalogs,computed,onChange,redraw){
 const casting=computed.spellcasting;if(!casting)return;
 const node=(tag,text,host=parent)=>{const e=document.createElement(tag);e.textContent=text;host.append(e);return e;};
 const act=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=()=>{if(fn()){onChange();redraw();}};return b;};
 const available=id=>{const r=computed.resources.find(r=>r.id===id);return r?remainingResource(character,r):0;};
 node('h3',character.class?.id==='ranger'?'Magia natury':'Magia — rzucanie zaklęć');
 node('p',`Atak zaklęciem: ${casting.attackBonus===null?'uzupełnij cechy':(casting.attackBonus>=0?'+':'')+casting.attackBonus}; trudność obrony: ${casting.saveDc??'uzupełnij cechy'}. Cecha magii: ${catalogs.attributes.find(a=>a.id===casting.attributeId)?.name??casting.attributeId}.`);
 node('p','Komórka to jedno rzucenie zaklęcia. Jedna tura pozwala zużyć najwyżej jedną komórkę na zaklęcia. Przyciski rozliczają koszt po ukończeniu rzucania; sprawdź opis, wymagane składniki, cel i dostępność akcji. Rzuty i skutki rozlicz z MG.');
 if(casting.armorBlocked)node('p','Noszony pancerz wymaga wyszkolenia, którego nie masz. Zdejmij go przed rzucaniem zaklęć.');
 if(casting.formBlocked)node('p','Zwierzęca forma uniemożliwia rzucanie nowych zaklęć. Zachowujesz wcześniej rozpoczętą koncentrację.');
 if(casting.pactSlotLevel)node('p',`Magia paktu: zaklęcia rzucasz z komórki ${casting.pactSlotLevel}. kręgu, także zaklęcia 1. kręgu. Zastosuj opis wzmocnienia zaklęcia.`);
 const rule=character.class.spellcasting;
 if(rule.innateResourceId){
  node('p',casting.innateActive?'Wrodzona magia aktywna: +1 do trudności obrony, ułatwienie ataków zaklęciami. Czas: 1 minuta, kontroluj z MG.':'Wrodzona magia: akcja dodatkowa, 1 użycie, 1 minuta.');
  if(casting.innateActive)act('Zakończ Wrodzoną magię',()=>{playState(character).innateMagicActive=false;return true;});
  else act('Aktywuj Wrodzoną magię',()=>activateInnateMagic(character,catalogs)).disabled=available(rule.innateResourceId)<1;
 }
 if(rule.recovery){node('p',rule.recovery.description);for(const level of rule.recovery.slotLevels)act(`Odnów komórki ${level}. kręgu — zużyj użycie zdolności`,()=>recoverMagic(character,catalogs,level)).disabled=available(rule.recovery.resourceId)<1||available('spell-slots-'+level)>=computed.resources.find(r=>r.id==='spell-slots-'+level)?.maximum;}
 const current=casting.concentration,spell=catalogs.spells.find(s=>s.id===current?.spellId)??catalogs.abilities.find(a=>a.id===current?.abilityId);
 node('p',current?`Koncentracja: ${spell?.name??'efekt'}${current.target?' — '+current.target:''}.${current.castLevel?` Rzucono na ${current.castLevel}. kręgu — uwzględnij opis wyższej komórki.`:''} Czas bazowy: ${spell?.duration??spell?.concentrationEffect?.duration??'według opisu'}, od pierwotnego rzucenia. Czas, obrażenia i utratę koncentracji kontroluj przy stole.`:'Koncentracja: brak. Możesz utrzymywać tylko jedno zaklęcie lub zdolność wymagającą koncentracji.');
 if(current)act('Zakończ koncentrację',()=>{endConcentration(character);return true;});
 const label=node('label',casting.mark?'Cel zaklęcia / nowy cel Znaku łowcy':'Cel zaklęcia'),target=document.createElement('input');target.type='text';target.value=current?.target??'';target.maxLength=160;label.append(target);
 const confirmConcentration=(s,mode)=>!current||!(s.concentration||mode==='ritual'||/^\d+ (minut|godzin)/.test(s.castingTime))||confirm('Rzucanie tego zaklęcia wymaga zakończenia obecnej koncentracji. Kontynuować?');
 const cast=(s,mode,level=null)=>{
  if(s.castingTime.includes('natychmiast po trafieniu')&&!confirm('Potwierdź trafienie wymaganym atakiem oraz dostępną akcję dodatkową. Rozliczyć koszt zaklęcia?'))return false;
  if(!confirmConcentration(s,mode))return false;
  const ok=castPreparedSpell(character,catalogs,s.id,mode,target.value,level);
  if(!ok)alert('Nie można rzucić: sprawdź cel, dostępne użycia/komórki i noszony pancerz.');
  return ok;
 };
 for(const a of Object.values(character.abilities).flat().map(x=>catalogs.abilities.find(a=>a.id===x.id)).filter(a=>a?.concentrationEffect)){
  node('p',a.concentrationEffect.description);
  act(`Aktywuj: ${a.concentrationEffect.name??a.name}`,()=>{
   if(current&&!confirm('Zakończyć dotychczasową koncentrację i rozpocząć nowy efekt?'))return false;
   const ok=activateConcentrationAbility(character,catalogs,a.id,target.value);if(!ok)alert('Sprawdź cel i dostępne użycia.');return ok;
  }).disabled=available(a.concentrationEffect.resourceId)<1;
 }
 if(casting.mark){
  node('h4','Znak łowcy');node('p',`Trafienie oznaczonego celu rzutem ataku: dodatkowo ${casting.markDice} od mocy. Premia nie dotyczy innych celów ani samych obrażeń wymagających rzutu obronnego. Nie sumuj 1k6 z 1k8.`);
  if(current?.spellId===casting.mark.spellId){
   node('p','Po spadku poprzedniego celu do 0 HP możesz przenieść Znak w późniejszej turze, akcją dodatkową. Nowy cel musi być widoczny i znajdować się do 27 m. Nie odnawia to czasu zaklęcia.');
   act('Poprzedni cel ma 0 HP — przenieś Znak bez kosztu',()=>{const ok=transferHuntersMark(character,catalogs,target.value);if(!ok)alert('Wpisz nowy cel.');return ok;});
  }else{
   const mark=catalogs.spells.find(s=>s.id===casting.mark.spellId);
   act('Rzuć Znak łowcy — zużyj darmowe użycie',()=>cast(mark,'free')).disabled=casting.armorBlocked||available(casting.mark.freeResourceId)<1;
   act('Rzuć Znak łowcy — zużyj 1 komórkę',()=>cast(mark,'slot')).disabled=casting.armorBlocked||available('spell-slots-1')<1;
  }
 }
 const known=casting.spells.filter(s=>s.id!==casting.mark?.spellId);
 if(!known.length){node('p','Wybierz zaklęcia na etapie Zdolności.');return;}
 const sl=node('label','Wybierz zaklęcie do rzucenia'),select=document.createElement('select');select.setAttribute('aria-label','Wybierz zaklęcie do rzucenia');sl.append(select);
 for(const s of known){const o=node('option',s.name,select);o.value=s.id;}
 const details=node('p','');
 const selected=()=>known.find(s=>s.id===select.value);
 const levelLabel=node('label','Krąg zużywanej komórki'),levels=node('select','',levelLabel);levels.setAttribute('aria-label','Krąg zużywanej komórki');
 const slot=act('Rzuć wybrane zaklęcie — zużyj 1 komórkę',()=>cast(selected(),'slot',Number(levels.value)));
 const cantrip=act('Rzuć sztuczkę — bez komórki',()=>cast(selected(),'cantrip'));
 const atWill=casting.atWillSpells.length?act('Rzuć dzięki inwokacji — bez komórki',()=>cast(selected(),'at-will')):null;
 const ritual=act('Ukończ rytuał — bez komórki',()=>cast(selected(),'ritual'));
 const free=casting.freeCasts.length?act('Rzuć wybrane zaklęcie — zużyj darmowe użycie',()=>cast(selected(),'free')):null;
 const slotOptions=s=>computed.resources.filter(r=>/^spell-slots-\d+$/.test(r.id)).map(r=>Number(r.id.split('-').at(-1))).filter(n=>s.level>0&&n>=s.level&&(!casting.pactSlotLevel||n===casting.pactSlotLevel));
 const blocked=casting.armorBlocked||casting.formBlocked;
 const update=()=>{const s=selected();details.textContent=`${s.name}: ${s.castingTime}; zasięg ${s.range}; czas ${s.duration}${s.concentration?' (koncentracja)':''}. Składniki: ${s.components}. ${s.description}`;levels.replaceChildren();for(const n of slotOptions(s)){const o=node('option',`${n}. krąg — pozostało ${available('spell-slots-'+n)}`,levels);o.value=n;}levels.hidden=s.level===0;slot.disabled=blocked||!levels.value||available('spell-slots-'+levels.value)<1;cantrip.disabled=blocked||s.level!==0;ritual.disabled=blocked||!s.ritual;if(atWill)atWill.disabled=blocked||!casting.atWillSpells.includes(s.id);if(free){const rule=casting.freeCasts.find(r=>r.spellId===s.id);free.disabled=blocked||!rule||available(rule.freeResourceId)<1;}};
 levels.onchange=()=>{slot.disabled=blocked||available('spell-slots-'+levels.value)<1;};
 select.onchange=update;update();node('p','Rytuał: dodatkowe 10 minut rzucania bez komórki. Rzucanie dłuższe niż akcja wymaga koncentracji już w trakcie przygotowania i przerywa poprzednią. Przed rozpoczęciem zakończ poprzednią koncentrację; przycisk zapisuje ukończony rytuał.');
 if(casting.improvisationResourceId){
  node('h4','Improwizacja magiczna');node('p','Rzuć nieznane zaklęcie Maga z katalogu, zużywając komórkę oraz użycie Improwizacji. Nie poznajesz go na stałe.');
  const label=node('label','Nieznane zaklęcie Maga'),unknown=node('select','',label);unknown.setAttribute('aria-label','Nieznane zaklęcie Maga');
  const choices=catalogs.spells.filter(s=>s.creationStatus==='ready'&&s.classIds?.includes('wizard')&&[1,2].includes(s.level)&&!casting.spells.some(k=>k.id===s.id));
  for(const s of choices){const o=node('option',`${s.name} — ${s.level}. krąg`,unknown);o.value=s.id;}
  const detail=node('p',''),lvlLabel=node('label','Komórka Improwizacji'),lvl=node('select','',lvlLabel);
  const button=act('Rzuć Improwizacją — zużyj użycie i komórkę',()=>cast(choices.find(s=>s.id===unknown.value),'improvised',Number(lvl.value)));
  const refresh=()=>{const s=choices.find(s=>s.id===unknown.value);lvl.replaceChildren();if(!s){button.disabled=true;return;}detail.textContent=`${s.castingTime}; ${s.range}; ${s.components}. ${s.description}`;for(const n of slotOptions(s)){const o=node('option',`${n}. krąg`,lvl);o.value=n;}check();};
  const check=()=>{button.disabled=blocked||available(casting.improvisationResourceId)<1||available('spell-slots-'+lvl.value)<1;};unknown.onchange=refresh;lvl.onchange=check;refresh();
 }
}
