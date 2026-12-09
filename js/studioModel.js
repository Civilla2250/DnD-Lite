export const STUDIO_KEY='dnd-lite-studio-v08';
export const clone=value=>JSON.parse(JSON.stringify(value));
export const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createProject(catalogs) {return {version:1,catalogs:clone(catalogs),baseline:clone(catalogs),draft:null};}
export function parseCatalog(text,name) {
 const value=JSON.parse(text);
 if(name==='config' ? !value||typeof value!=='object'||Array.isArray(value) : !Array.isArray(value)||value.some(x=>!x||typeof x!=='object'||Array.isArray(x))) throw Error('Nieprawidłowa struktura katalogu. Oczekiwano '+(name==='config'?'obiektu konfiguracji.':'tablicy obiektów.'));
 return value;
}
export function restoreProject(text) {
 const p=JSON.parse(text);
 if(p?.version!==1||!p.catalogs||!p.baseline)throw Error('Nieobsługiwana kopia Studio.');
 for(const [key,value] of Object.entries(p.catalogs))parseCatalog(JSON.stringify(value),key);
 for(const [key,value] of Object.entries(p.baseline))parseCatalog(JSON.stringify(value),key);
 if(p.draft && (!Object.hasOwn(p.catalogs,p.draft.catalog)||!Number.isInteger(p.draft.index)||p.draft.index<0||!p.draft.item||typeof p.draft.item!=='object'||Array.isArray(p.draft.item)))throw Error('Uszkodzony szkic formularza.');
 if(p.draft&&(p.draft.catalog==='config'?p.draft.index!==0:p.draft.index>p.catalogs[p.draft.catalog].length))throw Error('Nieprawidłowa pozycja szkicu.');
 return p;
}
export function effectiveCatalogs(project) {
 const c=clone(project.catalogs),d=project.draft;
 if(d){if(d.catalog==='config')c.config=clone(d.item);else c[d.catalog][d.index]=clone(d.item);}
 return c;
}
export function commitDraft(project){project.catalogs=effectiveCatalogs(project);project.draft=null;}
export function modifiedCatalogs(project){const c=effectiveCatalogs(project);return Object.keys(c).filter(k=>!same(c[k],project.baseline[k]));}
export function uniqueId(items,id){let next=id+'-kopia',n=2;while(items.some(x=>x.id===next))next=id+'-kopia-'+n++;return next;}

// Standard ZIP, metoda STORE (bez kompresji), UTF-8. Każdy plik to zwykły katalog JSON.
export function zipFiles(files) {
 const enc=new TextEncoder(),chunks=[],central=[];let offset=0;
 const crc=bytes=>{let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
 const header=(size)=>{const a=new Uint8Array(size);return [a,new DataView(a.buffer)];};
 for(const [filename,content] of Object.entries(files)){
  if(!/^[a-zA-Z0-9._-]+\.json$/.test(filename))throw Error('Niebezpieczna nazwa pliku eksportu.');
  const name=enc.encode(filename),data=enc.encode(content),sum=crc(data),[h,v]=header(30);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,sum,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);
  v.setUint16(12,0x21,true); // 1980-01-01: poprawna minimalna data DOS.
  chunks.push(h,name,data);
  const [ch,cv]=header(46);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint32(16,sum,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);central.push(ch,name);offset+=h.length+name.length+data.length;
  cv.setUint16(14,0x21,true);
 }
 const size=central.reduce((n,x)=>n+x.length,0),[end,ev]=header(22);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,Object.keys(files).length,true);ev.setUint16(10,Object.keys(files).length,true);ev.setUint32(12,size,true);ev.setUint32(16,offset,true);
 const all=[...chunks,...central,end],out=new Uint8Array(offset+size+22);let pos=0;for(const x of all){out.set(x,pos);pos+=x.length;}return out;
}
