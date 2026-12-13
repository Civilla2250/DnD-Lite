import {entries,slotUrl,removeEntry,copyToLibrary} from './library.js';
import {parseCharacterFile} from './storage.js';

const list=document.querySelector('#entries');
const file=document.querySelector('#file');
const message=document.querySelector('#message');
function add(parent,tag,text){
    const node=document.createElement(tag);
    node.textContent=text;
    parent.append(node);
    return node;
}
function action(parent,label,fn){
    const button=add(parent,'button',label);
    button.className='quiet';
    button.onclick=()=>{try{fn()}catch(error){alert(error.message)}};
}
function card(hero,title){
    const article=add(list,'article','');
    add(article,'h3',title);
    if(hero)add(article,'p',[hero.race?.name,hero.class?.name,hero.background?.name].filter(Boolean).join(' · ')||'W trakcie tworzenia');
    return article;
}
function library(){
    const items=entries();
    list.replaceChildren();
    message.textContent=items.length?'':'Nie masz jeszcze zapisanych postaci. Rozpocznij tworzenie lub wczytaj plik JSON.';
    for(const entry of items){
        const {hero,id,raw}=entry;
        const name=hero?hero.name||'Bez imienia':'Nieczytelny zapis';
        const article=card(hero,name);
        const row=add(article,'div','');
        row.className='panel-links';
        if(hero){
            const link=add(row,'a','Otwórz');
            link.className='quiet';
            link.href=slotUrl(id);
        }
        action(row,'Pobierz JSON',()=>{
            const a=document.createElement('a');
            a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
            a.download=name+'.json';
            a.click();
            setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        });
        action(row,'Usuń',()=>{
            if(!confirm('Usunąć postać „'+name+'” z tego urządzenia? Tej czynności nie można cofnąć.'))return;
            removeEntry(entry);
            library();
        });
    }
}
async function guide(){
    const response=await fetch('./data/examples.json');
    if(!response.ok)throw Error('Nie udało się pobrać przykładów.');
    const examples=await response.json();
    for(const [i,example] of examples.entries()){
        if(!example){
            card(null,'Przykład '+(i+1)+' · w przygotowaniu');
            continue;
        }
        const hero=parseCharacterFile(JSON.stringify(example.character));
        const article=card(hero,hero.name);
        add(article,'p',example.description);
        for(const note of example.notes??[]){
            const details=add(article,'details','');
            add(details,'summary',note.title);
            add(details,'p',note.text);
        }
        action(article,'Otwórz własną kopię',()=>location.href=copyToLibrary(hero));
    }
}
try{
    if(file){
        document.querySelector('#import').onclick=()=>file.click();
        file.onchange=async()=>{
            if(!file.files.length)return;
            try{
                copyToLibrary(parseCharacterFile(await file.files[0].text()));
                library();
            }catch(error){message.textContent='Nie wczytano postaci. '+error.message}
            file.value='';
        };
        window.addEventListener('pageshow',library);
        window.addEventListener('storage',library);
        library();
    }else await guide();
}catch(error){message.textContent=error.message}
