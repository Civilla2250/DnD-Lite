import {readCatalogs} from './dataLoader.js';
import {contentStatus} from './catalogState.js';
import {labels,fieldLabels,optionLabels,help,templates,optional,numeric,referenceFor,enumFor,newEntry} from './studioSchema.js';
import {STUDIO_KEY,clone,createProject,restoreProject,parseCatalog,effectiveCatalogs,commitDraft,modifiedCatalogs,uniqueId,zipFiles} from './studioModel.js';
import {validateStudio} from './studioValidation.js';
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const button=(text,action)=>{const b=el('button',text);b.type='button';b.addEventListener('click',action);return b;};
let project,original,manifest,current='classes',storageBlocked=false,storageValue=null,sequence=0;
const message=text=>$('message').textContent=text;
function persist(){if(storageBlocked){message('Automatyczny zapis wstrzymany: zachowaj pracę przez eksport. Odśwież stronę, aby wczytać kopię z pamięci.');return;}try{if(localStorage.getItem(STUDIO_KEY)!==storageValue){storageBlocked=true;message('Inna karta zmieniła projekt Studio. Zapis wstrzymany. Eksportuj swoją pracę przed odświeżeniem.');return;}const serialized=JSON.stringify(project);localStorage.setItem(STUDIO_KEY,serialized);storageValue=serialized;message('Kopia robocza i formularz zapisane lokalnie. Eksport jest osobnym krokiem.');}catch{message('Brak miejsca lub dostępu do pamięci. Eksportuj pracę przed zamknięciem strony.');}}
function update(){persist();preview();list();}
function preview(){const c=effectiveCatalogs(project),v=validateStudio(c);$('json').textContent=JSON.stringify(project.draft?.item??c[current],null,2);$('validation-title').textContent=v.valid?'Zestaw poprawny — brak błędów':`Zestaw wymaga poprawek: ${v.issues.length}`;$('issues').replaceChildren(...v.issues.map(x=>el('li',`${x.path}: ${x.message}`)));}
function list(){const data=project.catalogs[current],q=$('search').value.toLocaleLowerCase('pl'),status=$('filter').value;$('entries').replaceChildren();$('new').disabled=current==='config';
 if(current==='config'){$('entries').append(button('Konfiguracja — jeden obiekt',()=>open(0)));return;}
 data.forEach((item,index)=>{if(q&&!JSON.stringify(item).toLocaleLowerCase('pl').includes(q)||status&&contentStatus(item)!==status)return;const b=button(`${item.name??item.title??item.id} · ${item.id}`,()=>open(index));b.setAttribute('aria-current',String(project.draft?.catalog===current&&project.draft.index===index));$('entries').append(b);});
}
function leave(){if(!project.draft)return true;if(!confirm('Zatwierdzić bieżący formularz w kopii roboczej i przejść dalej? Anuluj pozostawia formularz otwarty. Aby odrzucić zmiany, użyj „Cofnij zmiany formularza”.'))return false;commitDraft(project);return true;}
function open(index,item){if(!leave())return;project.draft={catalog:current,index,item:clone(item??(current==='config'?project.catalogs.config:project.catalogs[current][index]))};render();update();$('workspace').focus();$('workspace').scrollIntoView({block:'start'});}
function arrayTemplate(key,values){if(templates[key])return clone(templates[key]);if(values.length)return clone(values[0]);if(['steps','attributeMethods'].includes(key))return key==='steps'?{id:'nowy-etap',label:'Nowy etap',renderer:'catalog',required:false}:{id:'nowa-tablica',label:'Nowa tablica',values:[],status:'robocza'};return '';}
function render(){const expanded=new Set([...$('fields').querySelectorAll('details[open]')].map(x=>x.dataset.path));const d=project.draft;$('fields').replaceChildren();$('entry-title').textContent=d?(d.item.name??d.item.title??'Konfiguracja'):'Wybierz wpis';for(const id of ['save','undo','duplicate','delete'])$(id).disabled=!d||(current==='config'&&['duplicate','delete'].includes(id));if(!d)return;
 const observed=Object.assign({},...(Array.isArray(original[current])?original[current]:[]));
 const empty=value=>value===null?null:Array.isArray(value)?[]:typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,empty(v)])):typeof value==='number'?0:typeof value==='boolean'?false:'';
 const extras={...Object.fromEntries(Object.entries(observed).map(([k,v])=>[k,empty(v)])),...optional[current]};
 objectForm($('fields'),d.item,[current],extras);$('fields').querySelectorAll('details').forEach(x=>x.open=expanded.has(x.dataset.path));}
function changed(rebuild=false){const active=document.activeElement,fieldPath=active?.dataset.path,sectionPath=active?.closest('details')?.dataset.path;update();if(rebuild){render();const target=[...$('fields').querySelectorAll('[data-path]')].find(x=>fieldPath?x.dataset.path===fieldPath:x.dataset.path===sectionPath);(target?.tagName==='DETAILS'?target.querySelector('summary'):target)?.focus();}}
function objectForm(container,obj,ancestors,extra={}){
 const keys=Object.keys(obj);
 for(const key of keys)field(container,obj,key,ancestors);
 const available=Object.keys(extra).filter(k=>!Object.hasOwn(obj,k));
 if(ancestors.includes('requirements')){for(const k of ['id','attributeId','skillId','value'])if(!Object.hasOwn(obj,k))available.push(k);}
 if(ancestors.includes('source')&&!Object.hasOwn(obj,'choiceId'))available.push('choiceId');
 if(ancestors.at(-1)==='pendingChoice'||ancestors.includes('pendingChoices'))for(const k of ['optionIds','requiredCount','maximumCount','requirements','spellKind'])if(!Object.hasOwn(obj,k))available.push(k);
 if(available.length){const row=el('div');row.className='row';const label=el('label','Dodaj opcjonalne pole');const select=el('select');available.forEach(k=>{const o=el('option',fieldLabels[k]??k);o.value=k;select.append(o);});label.append(select);row.append(label,button('Dodaj pole',()=>{const k=select.value;obj[k]=clone(extra[k]??(['optionIds','requirements'].includes(k)?[]:numeric.has(k)?0:''));changed(true);}));container.append(row);}
}
function field(container,parent,key,ancestors){
 const value=parent[key],path=[...ancestors,key],title=fieldLabels[key]??key;
 if(Array.isArray(value)){
  const box=el('details');box.dataset.path=path.join('.');const sum=el('summary',`${title} (${value.length})`);box.append(sum);if(help[key])box.append(el('p',help[key]));container.append(box);
  value.forEach((item,index)=>{const row=el('fieldset');row.append(el('legend',`${title} ${index+1}`));box.append(row);
   if(item&&typeof item==='object'&&!Array.isArray(item))objectForm(row,item,[...path,String(index)]);
   else if(Array.isArray(item))field(row,value,index,path);
   else scalar(row,value,index,path,key,parent);
   const controls=el('div');controls.className='row';controls.append(button('Usuń element',()=>{if(confirm('Usunąć ten element listy?')){value.splice(index,1);changed(true);}}),button('Duplikuj element',()=>{value.splice(index+1,0,clone(item));changed(true);}));
   if(index>0)controls.append(button('Przesuń wyżej',()=>{[value[index-1],value[index]]=[value[index],value[index-1]];changed(true);}));row.append(controls);
  });box.append(button(`Dodaj: ${title}`,()=>{value.push(arrayTemplate(key,value));changed(true);}));
 }else if(value&&typeof value==='object'){
  const box=el('details');box.dataset.path=path.join('.');box.append(el('summary',title));objectForm(box,value,path);container.append(box);
 }else scalar(container,parent,key,ancestors);
 // Optional removal is explicit, never performed on opening a form.
 if(Object.hasOwn(optional[ancestors[0]]??{},key)&&ancestors.length===1)container.append(button(`Usuń opcjonalne pole: ${title}`,()=>{if(confirm('Usunąć pole wraz z wartością?')){delete parent[key];changed(true);}}));
 if(value===null&&templates[key])container.append(button(`Ustal: ${title}`,()=>{parent[key]=clone(templates[key]);changed(true);}));
 if(key==='resourceCost'&&(value===null||typeof value==='number'))container.append(button('Koszt nazwanego zasobu',()=>{parent[key]={amount:value??1,resourceId:''};changed(true);}));
 if(['resourceCost','uses','recharge','image','male','female','damage'].includes(key)&&value!==null)container.append(button(`Nieustalone: ${title}`,()=>{parent[key]=null;changed(true);}));
}
function scalar(container,parent,key,ancestors,arrayKey=null,arrayParent=null){
 const fieldKey=arrayKey??key,value=parent[key],owner=arrayParent??parent;
 const label=el('label',fieldLabels[fieldKey]??String(fieldKey));const hint=el('span',` ${fieldKey}`);hint.className='field-name';label.append(hint);
 const ref=referenceFor(fieldKey,owner,ancestors),enums=enumFor(fieldKey,owner,ancestors,effectiveCatalogs(project));let input;
 if(ref||enums){input=el('select');const choices=ref?(project.catalogs[ref]??[]).map(x=>[x.id,`${x.name??x.title??x.id} (${x.id})`]):enums.map(x=>{const skill=String(x).startsWith('skills.')?project.catalogs.skills.find(s=>s.id===x.slice(7)):null;const resource=fieldKey==='resourceId'?[...project.catalogs.classes.flatMap(c=>Array.isArray(c.resources)?c.resources:[]),...project.catalogs.abilities.flatMap(c=>Array.isArray(c.resourceGrants)?c.resourceGrants:[]),...project.catalogs.perks.flatMap(c=>Array.isArray(c.resourceGrants)?c.resourceGrants:[])].find(r=>r.id===x):null;return [x,optionLabels[x]??labels[x]??skill?.name??resource?.name??x];});choices.unshift(['','— wybierz —']);if(value&&!choices.some(([id])=>id===value))choices.unshift([value,`Nieznana / brakująca wartość: ${value}`]);choices.forEach(([id,text])=>{const o=el('option',text);o.value=id;input.append(o);});input.value=value??'';
 }else if(typeof value==='boolean'){input=el('select');for(const [v,t] of [['true','Tak'],['false','Nie']]){const o=el('option',t);o.value=v;input.append(o);}input.value=String(value);
 }else if(typeof value==='number'||numeric.has(fieldKey)&&value===null){input=el('input');input.type='number';input.step='any';input.value=value??'';
 }else{input=el(/description|intro|help|text/i.test(String(fieldKey))?'textarea':'input');input.value=value??'';}
 input.id='studio-field-'+sequence++;input.dataset.path=[...ancestors,key].join('.');label.htmlFor=input.id;label.append(input);container.append(label);
 if(help[fieldKey]){const p=el('p',help[fieldKey]);p.className='hint';p.id=input.id+'-help';input.setAttribute('aria-describedby',p.id);container.append(p);}
 input.addEventListener('input',()=>{parent[key]=typeof value==='boolean'?input.value==='true':input.type==='number'?(input.value===''?null:Number(input.value)):input.value;changed();});
 if(['type','optionsSource'].includes(fieldKey))input.addEventListener('change',()=>render());
 if(value===null&&!numeric.has(fieldKey)){label.append(el('span',' (null — nieustalone; wpisanie tekstu ustala wartość)'));}
}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportData(mode){const c=effectiveCatalogs(project),v=validateStudio(c);if(!v.valid&&!confirm(`UWAGA: zestaw ma ${v.issues.length} błędów. Może nie działać w kreatorze. Eksportować mimo błędów? Lista jest w sekcji walidacji.`)){ $('validation').open=true;return;}
 const filename=k=>k==='config'?manifest.config:manifest.catalogs[k];
 if(mode==='one')download(filename(current),JSON.stringify(c[current],null,2)+'\n','application/json');else{const keys=mode==='all'?Object.keys(c):modifiedCatalogs(project);if(!keys.length){message('Brak zmodyfikowanych katalogów.');return;}const files=Object.fromEntries(keys.map(k=>[filename(k),JSON.stringify(c[k],null,2)+'\n']));if(mode==='all')files['manifest.json']=JSON.stringify(manifest,null,2);download('dnd-lite-studio-'+mode+'.zip',zipFiles(files),'application/zip');}message('Pobrano eksport. Pliki projektu pozostają niezmienione.');}
try{
 const loaded=await readCatalogs();manifest=loaded.manifest;original={...loaded.catalogs,config:loaded.config};project=createProject(original);
 try{storageValue=localStorage.getItem(STUDIO_KEY);}catch{storageBlocked=true;message('Pamięć lokalna jest niedostępna. Pracę można zachować przez eksport.');}
 if(storageValue){try{const restored=restoreProject(storageValue);if(Object.keys(original).some(k=>!Object.hasOwn(restored.catalogs,k)))throw Error('Niekompletny projekt');project=restored;message('Przywrócono lokalny projekt i otwarty formularz. Katalogi źródłowe można przywrócić osobno.');}catch{storageBlocked=true;message('Kopia Studio jest uszkodzona. Nie nadpisano jej; bieżąca sesja korzysta z katalogów gry. Eksportuj pracę, a uszkodzoną kopię zachowaj lub usuń w narzędziach przeglądarki.');}}
 for(const [key,name] of Object.entries(labels)){if(!original[key])continue;const o=el('option',name);o.value=key;$('catalog').append(o);}current=project.draft?.catalog??'classes';$('catalog').value=current;list();render();preview();
 $('catalog').onchange=()=>{const next=$('catalog').value;if(!leave()){$('catalog').value=current;return;}current=next;$('search').value='';$('filter').value='';render();update();};
 $('search').oninput=list;$('filter').onchange=list;
 $('new').onclick=()=>open(project.catalogs[current].length,newEntry(current,project.catalogs));
 $('save').onclick=()=>{commitDraft(project);render();update();};
 $('undo').onclick=()=>{if(confirm('Odrzucić zmiany otwartego formularza? Zatwierdzone wpisy pozostaną.')){project.draft=null;render();update();}};
 $('duplicate').onclick=()=>{const item=clone(project.draft.item);if(!leave())return;item.id=uniqueId(project.catalogs[current],item.id);if(item.name)item.name+=' — kopia';open(project.catalogs[current].length,item);};
 $('delete').onclick=()=>{if(confirm('Usunąć wpis? Odwołania w innych katalogach pozostaną i będą wymagały naprawy.')){const i=project.draft.index;project.catalogs[current].splice(i,1);project.draft=null;render();update();}};
 $('reset').onclick=()=>{if(confirm('Przywrócić ten katalog z plików gry i odrzucić jego lokalne zmiany?')){project.catalogs[current]=clone(original[current]);project.baseline[current]=clone(original[current]);project.draft=null;render();update();}};
 $('import').onchange=async()=>{const file=$('import').files[0];if(!file)return;try{const data=parseCatalog(await file.text(),current);if(confirm(`Zastąpić lokalny katalog „${labels[current]}” plikiem ${file.name}? Otwarty formularz tego katalogu zostanie odrzucony.`)){project.catalogs[current]=data;project.draft=null;render();update();$('validation').open=true;}}catch(e){message('Import odrzucony: '+e.message);}$('import').value='';};
 $('export-one').onclick=()=>exportData('one');$('export-changed').onclick=()=>exportData('changed');$('export-all').onclick=()=>exportData('all');
 window.addEventListener('storage',e=>{if(e.key===STUDIO_KEY){storageBlocked=true;message('Projekt został zmieniony w innej karcie. Zapis wstrzymany; wyeksportuj swoją pracę przed odświeżeniem.');}});
}catch(e){message('Nie udało się uruchomić Studio: '+e.message);document.querySelectorAll('button,input,select').forEach(x=>x.disabled=true);}
