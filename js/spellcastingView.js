import {castPreparedSpell,endConcentration,transferHuntersMark,remainingResource} from './classPlay.js';

export function renderSpellcasting(parent,character,catalogs,computed,onChange,redraw){
 const casting=computed.spellcasting;if(!casting)return;
 const node=(tag,text,host=parent)=>{const e=document.createElement(tag);e.textContent=text;host.append(e);return e;};
 const act=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=()=>{if(fn()){onChange();redraw();}};return b;};
 const available=id=>{const r=computed.resources.find(r=>r.id===id);return r?remainingResource(character,r):0;};
 node('h3',character.class?.id==='ranger'?'Magia natury':'Magia — rzucanie zaklęć');
 node('p',`Atak zaklęciem: ${casting.attackBonus===null?'uzupełnij cechy':(casting.attackBonus>=0?'+':'')+casting.attackBonus}; trudność obrony: ${casting.saveDc??'uzupełnij cechy'}. Cecha magii: ${catalogs.attributes.find(a=>a.id===casting.attributeId)?.name??casting.attributeId}.`);
 node('p','Komórka to jedno rzucenie zaklęcia. Jedna tura pozwala zużyć najwyżej jedną komórkę na zaklęcia. Przyciski rozliczają koszt po ukończeniu rzucania; sprawdź opis, wymagane składniki, cel i dostępność akcji. Rzuty i skutki rozlicz z MG.');
 if(casting.armorBlocked)node('p','Ciężki pancerz: Łowca nie ma wymaganego wyszkolenia, więc nie może rzucać zaklęć. Zdejmij go przed rzucaniem.');
 const current=casting.concentration,spell=catalogs.spells.find(s=>s.id===current?.spellId);
 node('p',current?`Koncentracja: ${spell.name}${current.target?' — '+current.target:''}. Czas: ${spell.duration}, od pierwotnego rzucenia. Czas, obrażenia i utratę koncentracji kontroluj przy stole.`:'Koncentracja: brak. Możesz utrzymywać tylko jedno zaklęcie wymagające koncentracji.');
 if(current)act('Zakończ koncentrację',()=>{endConcentration(character);return true;});
 const label=node('label',casting.mark?'Cel zaklęcia / nowy cel Znaku łowcy':'Cel zaklęcia'),target=document.createElement('input');target.type='text';target.value=current?.target??'';target.maxLength=160;label.append(target);
 const confirmConcentration=(s,mode)=>!current||!(s.concentration||mode==='ritual'||s.castingTime==='1 minuta')||confirm('Rzucanie tego zaklęcia wymaga zakończenia obecnej koncentracji. Kontynuować?');
 const cast=(s,mode)=>{
  if(s.castingTime.includes('natychmiast po trafieniu')&&!confirm('Potwierdź trafienie wymaganym atakiem oraz dostępną akcję dodatkową. Rozliczyć koszt zaklęcia?'))return false;
  if(!confirmConcentration(s,mode))return false;
  const ok=castPreparedSpell(character,catalogs,s.id,mode,target.value);
  if(!ok)alert('Nie można rzucić: sprawdź cel, dostępne użycia/komórki i noszony pancerz.');
  return ok;
 };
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
 if(!known.length){node('p','Wybierz cztery zaklęcia na etapie Zdolności.');return;}
 const sl=node('label','Wybierz zaklęcie do rzucenia'),select=document.createElement('select');select.setAttribute('aria-label','Wybierz zaklęcie do rzucenia');sl.append(select);
 for(const s of known){const o=node('option',s.name,select);o.value=s.id;}
 const details=node('p','');
 const selected=()=>known.find(s=>s.id===select.value);
 const slot=act('Rzuć wybrane zaklęcie — zużyj 1 komórkę',()=>cast(selected(),'slot'));
 const ritual=act('Ukończ rytuał — bez komórki',()=>cast(selected(),'ritual'));
 const free=casting.freeCasts.length?act('Rzuć wybrane zaklęcie — zużyj darmowe użycie',()=>cast(selected(),'free')):null;
 const update=()=>{const s=selected();details.textContent=`${s.name}: ${s.castingTime}; zasięg ${s.range}; czas ${s.duration}${s.concentration?' (koncentracja)':''}. Składniki: ${s.components}. ${s.description}`;slot.disabled=casting.armorBlocked||available('spell-slots-'+s.level)<1;ritual.disabled=casting.armorBlocked||!s.ritual;if(free){const rule=casting.freeCasts.find(r=>r.spellId===s.id);free.disabled=casting.armorBlocked||!rule||available(rule.freeResourceId)<1;}};
 select.onchange=update;update();node('p','Rytuał: dodatkowe 10 minut rzucania bez komórki. Rzucanie dłuższe niż akcja wymaga koncentracji już w trakcie przygotowania i przerywa poprzednią. Przed rozpoczęciem zakończ poprzednią koncentrację; przycisk zapisuje ukończony rytuał.');
}
