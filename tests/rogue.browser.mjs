import {createRequire} from 'node:module';
import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'output/pdf/rogue');await fs.mkdir(out,{recursive:true});
const server=http.createServer(async(req,res)=>{try{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep))throw Error();const bytes=await fs.readFile(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css'})[path.extname(file)]??'application/octet-stream');res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;let browser;const result={cases:[],errors:[]};
try{
 browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({viewport:{width:390,height:900}}),page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));
 for(const spec of ['skrytobojca','zlodziej','iluzjonista'])for(const kit of ['rogue-finesse-kit','rogue-dual-kit','rogue-ranged-kit']){
  await page.goto(base+'/index.html');
  await page.evaluate(async({spec,kit})=>{
   const {readCatalogs}=await import('./js/dataLoader.js'),{createCharacter}=await import('./js/character.js'),{reconcileCharacter}=await import('./js/catalogState.js'),{applyChoiceSelection}=await import('./js/choiceEngine.js');
   const l=await readCatalogs('./data/manifest.json'),d={...l.catalogs,config:l.config};let c=createCharacter();Object.assign(c,{name:'Łucja — '+spec,class:d.classes.find(x=>x.id==='rogue'),race:d.races.find(x=>x.id==='halfling'),background:d.backgrounds.find(x=>x.id==='traveler'),perks:[d.perks.find(x=>x.id==='toughness')],attributes:{strength:10,dexterity:15,constitution:14,intelligence:13,wisdom:12,charisma:8}});c=reconcileCharacter(c,d);
   for(const [suffix,ids] of [['specialization',['rogue-spec-'+spec]],['skills',['acrobatics','stealth','sleight-of-hand','investigation']],['expertise',['stealth','investigation']],['weapon-mastery',['mastery-shortsword','mastery-scimitar']],['language',['language-draconic']]]){const p=c.pendingChoices.find(p=>p.id.endsWith(':'+suffix));if(!applyChoiceSelection(c,d.abilities,p,ids,d).applied)throw Error(suffix);c=reconcileCharacter(c,d);}
   const set=d["equipment-sets"].find(s=>s.id===kit);c.equipment.setId=kit;c.loadout=structuredClone(set.defaultLoadout);c=reconcileCharacter(c,d);localStorage.setItem(d.config.storageKey,JSON.stringify(c));
  },{spec,kit});
  await page.goto(base+'/creator.html');await page.locator('#mobile-step-select').selectOption('summary');await page.locator('.class-play').waitFor();
  if(spec==='iluzjonista')assert.ok((await page.locator('.class-play').innerText()).includes('trudność rozpoznania: 11'));
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Pobierz kartę postaci PDF',exact:true}).click();const file=path.join(out,spec+'-'+kit+'.pdf');await(await download).saveAs(file);
  await page.addScriptTag({url:base+'/tests/vendor/pdfjs/pdf.min.js'});
  const parsed=await page.evaluate(async bytes=>{pdfjsLib.GlobalWorkerOptions.workerSrc='./tests/vendor/pdfjs/pdf.worker.min.js';const pdf=await pdfjsLib.getDocument({data:new Uint8Array(bytes)}).promise;let text='';const issues=[];for(let i=1;i<=pdf.numPages;i++){const p=await pdf.getPage(i),v=p.getViewport({scale:1}),t=await p.getTextContent();text+=t.items.map(x=>x.str).join(' ');for(const x of t.items.filter(x=>x.str?.trim()))if(x.transform[4]<35||x.transform[4]+x.width>v.width-35||x.transform[5]<20)issues.push(x.str);}return {pages:pdf.numPages,text,issues};},[...await fs.readFile(file)]);
  assert.deepEqual(parsed.issues,[]);assert.ok(!/KARTA\s+ROBOCZA/.test(parsed.text));if(spec==='iluzjonista')for(const s of ['Magiczna dłoń','Pomniejsza iluzja','Iluzoryczny sobowtór'])assert.ok(parsed.text.replace(/\s+/g," ").includes(s),s);
  result.cases.push({spec,kit,pages:parsed.pages,issues:parsed.issues});
  for(const width of [390,1280]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);}await page.setViewportSize({width:390,height:900});
 }
 assert.deepEqual(result.errors,[]);result.ok=true;
}catch(e){result.ok=false;result.failure=e.stack;throw e;}finally{await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2));await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));console.log(JSON.stringify(result));}
