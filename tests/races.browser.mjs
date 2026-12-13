import {reconcileCharacter} from '../js/catalogState.js';
import {fillCasterChoices} from './casterFixtures.js';
import {createRequire} from 'node:module';import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';
import {casterFixture,remainingClasses} from './casterFixtures.js';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'output/races/browser');await fs.mkdir(out,{recursive:true});
const read=async n=>JSON.parse(await fs.readFile(path.join(root,'data',n),'utf8')),m=await read('manifest.json'),d=Object.fromEntries(await Promise.all(Object.entries(m.catalogs).map(async([k,v])=>[k,await read(v)])));d.config=await read(m.config);
const server=http.createServer(async(req,res)=>{try{const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/DnD-Lite\//,'/'),file=path.resolve(root,'.'+rel);if(!file.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.pdf':'application/pdf'})[path.extname(file)]??'application/octet-stream');res.end(await fs.readFile(file));}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DnD-Lite`;
const result={flows:[],views:[],pdfs:[],errors:[]};let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({viewport:{width:390,height:900}}),page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));page.on('dialog',dialog=>dialog.accept());page.setDefaultTimeout(25000);
 const go=async step=>{if(await page.locator('#mobile-step-select').isVisible())await page.locator('#mobile-step-select').selectOption(step);else await page.locator(`#creator-navigation [data-step="${step}"]`).click();};
 const pick=async id=>{await page.locator(`[data-id="${id}"] button`).click();await page.locator('.confirm-selection-button').click();};
 const choose=async p=>{const group=page.locator(`[data-choice-id="${p.id}"]`);for(const box of await group.locator('input[type="checkbox"]:checked').all())await box.uncheck();for(const id of p.selection)await group.locator(`input[value="${id}"]`).check();await group.locator('.save-choice-button').click();};
 const button=name=>page.getByRole('button',{name,exact:true});
 const loadState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dnd-lite-character-v5')));
 const validate=()=>page.evaluate(async()=>{const {readCatalogs}=await import('./js/dataLoader.js'),{validateCompletion}=await import('./js/completion.js');const l=await readCatalogs('./data/manifest.json');return validateCompletion(JSON.parse(localStorage.getItem(l.config.storageKey)),{...l.catalogs,config:l.config});});
 const seed=async(id,spec=0,overrides={})=>{await page.goto(base+'/index.html');const c=casterFixture(d,id,spec,0,overrides);await page.evaluate(c=>localStorage.setItem('dnd-lite-character-v5',JSON.stringify(c)),c);await page.goto(base+'/creator.html');await go('summary');return c;};
 for(const width of [360,1280])for(const race of d.races){
  await page.setViewportSize({width,height:860});
  const c=await seed('fighter');
  await go('race');
  if(race.id!=='halfling')await pick(race.id);
  c.race=race;
  const expected=fillCasterChoices(reconcileCharacter(c,d),d);
  for(const step of ['abilities','skills','summary']){
   await go(step);
   for(const p of expected.pendingChoices.filter(p=>p.step===step)){
    const live=(await loadState()).pendingChoices.find(x=>x.id===p.id);
    if(live?.status!=='selected')await choose(p);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),race.id+' '+step);
  }
  assert.equal((await loadState()).race.id,race.id);
  const v=await validate();
  assert.deepEqual(v.issues,[],race.id);
  result.flows.push({race:race.id,width});
  if(race.id==='elf'){
   const action=page.getByRole('button',{name:'Rzuć bez komórki — zużyj użycie rasowe',exact:true});
   const entry=page.locator('.class-play details').filter({hasText:'Faeryczny ogień'});
   await entry.locator('summary').click();
   await action.click();
   assert.equal((await loadState()).playState.concentration.spellId,'faerie-fire');
  }
  if(width!==360)continue;
  const id=race.id,specialization=id,download=page.waitForEvent('download');
  await button('Pobierz kartę postaci PDF').click();
  const file=path.join(out,id+'.pdf');
  await(await download).saveAs(file);

  await page.addScriptTag({url:base+'/tests/vendor/pdfjs/pdf.min.js'});const parsed=await page.evaluate(async bytes=>{pdfjsLib.GlobalWorkerOptions.workerSrc='./tests/vendor/pdfjs/pdf.worker.min.js';const pdf=await pdfjsLib.getDocument({data:new Uint8Array(bytes)}).promise;let text='';const bounds=[];for(let i=1;i<=pdf.numPages;i++){const p=await pdf.getPage(i),v=p.getViewport({scale:1}),t=await p.getTextContent();text+=t.items.map(x=>x.str).join(' ');for(const x of t.items.filter(x=>x.str?.trim()))if(x.transform[4]<35||x.transform[4]+x.width>v.width-35||x.transform[5]<20)bounds.push({page:i,text:x.str});}return{pages:pdf.numPages,text:text.replace(/\s+/g,' '),bounds};},[...await fs.readFile(file)]);
  assert.deepEqual(parsed.bounds,[]);assert.ok(parsed.text.includes('0.12.0'));assert.equal(parsed.text.includes('KARTA ROBOCZA'),!v.valid);assert.ok(!parsed.text.includes('undefined'));result.pdfs.push({id,specialization,pages:parsed.pages,draft:!v.valid});console.log('PDF',specialization,parsed.pages);
 }  assert.deepEqual(result.errors,[]);result.ok=true;
}catch(error){result.ok=false;result.failure=error.stack;const page=browser?.contexts()[0]?.pages()[0];if(page){await page.screenshot({path:path.join(out,'failure.png')});result.ui=await page.locator('body').innerText();}throw error;}
finally{await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2));await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));console.log(JSON.stringify(result,null,2));}



