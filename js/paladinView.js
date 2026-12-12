import {useLayOnHands,useDivineSense} from './classPlay.js';
export function renderPaladinPlay(parent,character,catalogs,onChange,redraw){
 if(character.class?.id!=='paladin')return;
 const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
 const act=(text,fn)=>{const b=node('button',text);b.type='button';b.onclick=()=>{if(!fn())alert('Sprawdź dostępną pulę i dodatnią, całkowitą liczbę punktów.');else{onChange();redraw();}};};
 node('h3','Nałożenie rąk i Boski zmysł');
 node('p','Nałożenie rąk: akcja dodatkowa i dotyk. Leczenie innej osoby rozlicz na jej karcie; przycisk odejmuje pulę. Usunięcie Zatrucia kosztuje 5 punktów i nie leczy.');
 const label=node('label','Liczba punktów Nałożenia rąk'),amount=document.createElement('input');amount.type='number';amount.min='1';amount.max='15';amount.step='1';amount.value='1';label.append(amount);
 act('Nałożenie rąk — ulecz siebie',()=>useLayOnHands(character,catalogs,Number(amount.value),'self'));
 act('Nałożenie rąk — ulecz inne stworzenie',()=>useLayOnHands(character,catalogs,Number(amount.value),'other'));
 act('Nałożenie rąk — usuń Zatrucie za 5 punktów',()=>useLayOnHands(character,catalogs,5,'poison'));
 node('p','Boski zmysł: akcja dodatkowa; po użyciu przez 10 minut lub do utraty zdolności działania wykrywasz do 18 m położenie i typ istot niebiańskich, czartów i nieumarłych oraz obecność poświęconych/zbezczeszczonych miejsc lub przedmiotów. Czas odmierz z MG; nie wymaga koncentracji.');
 act('Boski zmysł — zużyj 1 Kanalizowanie',()=>useDivineSense(character,catalogs));
}
