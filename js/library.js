import {DEFAULT_STORAGE_KEY as base,parseCharacterFile,saveCharacter} from './storage.js';

const prefix=base+':';
const last=base+'-last';
export const slotKey=id=>id==='original'?base:/^[0-9a-f-]{36}$/.test(id)?prefix+id:null;
export const slotUrl=id=>'creator.html?slot='+id;
export function openSlot(id){
    if(id==='new') id=crypto.randomUUID();
    const key=slotKey(id);
    if(!key) throw Error('Niepoprawny odnośnik do postaci.');
    history.replaceState(null,'',slotUrl(id));
    return key;
}
export function remember(key){
    try { localStorage.setItem(last,key); } catch {}
}
export function entries(){
    const items=[];
    const recent=localStorage.getItem(last);
    for(const key of Object.keys(localStorage)){
        const id=key===base?'original':key.slice(prefix.length);
        if(slotKey(id)!==key) continue;
        const raw=localStorage.getItem(key);
        let hero;
        try { hero=parseCharacterFile(raw); } catch {}
        items.push({key,id,raw,hero,recent:key===recent});
    }
    return items.sort((a,b)=>Number(b.recent)-Number(a.recent));
}
export function copyToLibrary(hero){
    const id=crypto.randomUUID();
    const key=slotKey(id);
    const result=saveCharacter(hero,key);
    if(!result.saved) throw Error(result.error);
    remember(key);
    return slotUrl(id);
}
export function removeEntry(entry){
    if(localStorage.getItem(entry.key)!==entry.raw) throw Error('Zapis zmienił się. Odśwież stronę.');
    localStorage.removeItem(entry.key+'-backup');
    localStorage.removeItem(entry.key);
    if(entry.recent) localStorage.removeItem(last);
}
