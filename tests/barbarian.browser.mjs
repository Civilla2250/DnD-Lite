import {createRequire} from 'node:module';
import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'output/pdf/barbarian');await fs.mkdir(out,{recursive:true});
const server=http.createServer(async(req,res)=>{try{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep))throw Error();const bytes=await fs.readFile(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css'})[path.extname(file)]??'application/octet-stream');res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;let browser;const result={cases:[],errors:[]};
try{
 browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({viewport:{width:390,height:900}}),page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));
 await page.goto(base+'/creator.html');await page.locator('#mobile-step-select').waitFor();
 const go=async step=>page.locator('#mobile-step-select').selectOption(step);
 const pick=async id=>{await page.locator(`[data-id="${id}"] button`).click();await page.locator('.confirm-selection-button').click();};
 await pick('halfling');await go('class');await pick('barbarian');await go('abilities');
 for(const [suffix,ids] of [['specialization',['barbarian-spec-nieugiety']],['weapon-mastery',['mastery-shortsword','mastery-scimitar']]]){const p=page.locator(`[data-choice-id="class:barbarian:${suffix}"]`);for(const id of ids)await p.locator(`input[value="${id}"]`).check();await p.locator('.save-choice-button').click();}
 await go('skills');const p=page.locator('[data-choice-id="class:barbarian:skills"]');for(const id of ['athletics','intimidation','nature'])await p.locator(`input[value="${id}"]`).check();await p.locator('.save-choice-button').click();
 await go('background');await pick('traveler');await go('attributes');await page.getByRole('button',{name:'Przydziel sugestie klasy'}).click();await go('perk');await pick('toughness');await go('equipment');await pick('start-barbarian-fighter-paired-blades');await go('identity');await page.locator('[data-identity-key="name"]').fill('Barbarzyńca — pełny przebieg mobilny');await go('summary');assert.equal(await page.getByRole('button',{name:'Pobierz kartę postaci PDF',exact:true}).isEnabled(),true);
 await page.screenshot({path:path.join(out,'mobile-summary.png'),fullPage:true});result.mobileCreation=true;
 for(const spec of ['berserker','nieugiety','zelota'])for(const kit of ['heavy','shield','dual']){
  await page.goto(base+'/index.html');
  await page.evaluate(async({spec,kit})=>{
   const {readCatalogs}=await import('./js/dataLoader.js'),{barbarianFixture}=await import('./tests/barbarianFixtures.js');
   const l=await readCatalogs('./data/manifest.json'),d={...l.catalogs,config:l.config},c=barbarianFixture(d,spec,kit);localStorage.setItem(d.config.storageKey,JSON.stringify(c));
  },{spec,kit});
  await page.goto(base+'/creator.html');await page.locator('#mobile-step-select').selectOption('summary');await page.locator('.class-play').waitFor();
  await page.getByRole('button',{name:'Rozpocznij Szał — zużyj 1 użycie',exact:true}).click();
  assert.ok((await page.locator('.class-play').innerText()).includes('Szał — aktywny'));
  assert.equal(await page.getByLabel('Szał — maksimum 3',{exact:true}).inputValue(),'2');
  if(spec==='nieugiety'){await page.getByRole('button',{name:'Wykonano atak w rzeczywistym starciu — przyznaj 3 tymczasowe HP',exact:true}).click();assert.equal(await page.getByLabel('Tymczasowe zdrowie — aktualne',{exact:true}).inputValue(),'3');}
  await page.getByRole('button',{name:'Używaj Siły w atakach finezyjnych i Pierwotnej sile',exact:true}).click();
  await page.reload();await page.locator('#mobile-step-select').selectOption('summary');assert.ok((await page.locator('.class-play').innerText()).includes('Szał — aktywny'));
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Pobierz kartę postaci PDF',exact:true}).click();const file=path.join(out,spec+'-'+kit+'.pdf');await(await download).saveAs(file);
  await page.addScriptTag({url:base+'/tests/vendor/pdfjs/pdf.min.js'});
  const parsed=await page.evaluate(async bytes=>{pdfjsLib.GlobalWorkerOptions.workerSrc='./tests/vendor/pdfjs/pdf.worker.min.js';const pdf=await pdfjsLib.getDocument({data:new Uint8Array(bytes)}).promise;let text='';const issues=[];for(let i=1;i<=pdf.numPages;i++){const p=await pdf.getPage(i),v=p.getViewport({scale:1}),t=await p.getTextContent();text+=t.items.map(x=>x.str).join(' ');for(const x of t.items.filter(x=>x.str?.trim()))if(x.transform[4]<35||x.transform[4]+x.width>v.width-35||x.transform[5]<20)issues.push(x.str);}return {pages:pdf.numPages,text,issues};},[...await fs.readFile(file)]);
  assert.deepEqual(parsed.issues,[]);assert.ok(!/KARTA\s+ROBOCZA/.test(parsed.text));for(const s of ['AKTYWNY','Pierwotna siła','Mistrzostwo','free roam'])assert.ok(parsed.text.replace(/\s+/g," ").includes(s),s);
  await page.getByRole('button',{name:'Zakończ Szał (brak ataku / 10 minut / utrata działania)',exact:true}).click();
  if(spec==='nieugiety')assert.equal(await page.getByLabel('Tymczasowe zdrowie — aktualne',{exact:true}).inputValue(),'0');
  result.cases.push({spec,kit,pages:parsed.pages,issues:parsed.issues});
  for(const width of [360,390,430,768,1280,1920]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);}await page.setViewportSize({width:390,height:900});
 }
 assert.deepEqual(result.errors,[]);result.ok=true;
}catch(e){result.ok=false;result.failure=e.stack;throw e;}finally{await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2));await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));console.log(JSON.stringify(result));}
