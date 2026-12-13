// Run with Node and Playwright installed; no project data is modified.
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'output/classes-0.3');await fs.mkdir(out,{recursive:true});
const server=http.createServer(async(req,res)=>{try{
 const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/DnD-Lite\//,'/');
 const file=path.resolve(root,'.'+rel);if(!file.startsWith(root+path.sep))throw Error();
 const bytes=await fs.readFile(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.pdf':'application/pdf'})[path.extname(file)]??'application/octet-stream');res.end(bytes);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
let browser;const result={errors:[],views:[]};
try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});context.setDefaultTimeout(5000);
 const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(base+'/DnD-Lite/creator.html');await page.locator('#creator-navigation button').first().waitFor({state:'attached'});
 async function choose(id){await page.locator(`[data-id="${id}"] button`).click();await page.locator('.confirm-selection-button').click();}
 await choose('halfling');await page.locator('#next-button').click();await choose('druid');await page.locator('#next-button').click();
 const pool=page.locator('[data-choice-id="class:druid:specialization"]');await pool.locator('input[value="druid-spec-krag-dzikosci"]').check();await pool.locator('.save-choice-button').click();
 const calling=page.locator('[data-choice-id="class:druid:calling"]');await calling.locator('input').first().check();await calling.locator('.save-choice-button').click();
 await page.locator('#mobile-step-select').selectOption('attributes');await page.getByRole('button',{name:'Przydziel sugestie klasy'}).click();
 await page.locator('#mobile-step-select').selectOption('identity');await page.locator('[data-identity-key="name"]').fill('Druid raportu');
 await page.locator('#mobile-step-select').selectOption('summary');await page.locator('.class-play').waitFor();
 await page.getByLabel('Wybierz poznaną formę (zużywa 1 przemianę)').selectOption('druid-form-drapieznik');await page.getByRole('button',{name:'Zmień / zakończ formę',exact:true}).click();
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('dnd-lite-character-v5')));assert.equal(state.playState.activeFormId,'druid-form-drapieznik');assert.equal(state.playState.temporaryHp,9);
 await page.reload();await page.locator('.class-play').waitFor();assert.equal(await page.getByLabel('Wybierz poznaną formę (zużywa 1 przemianę)').inputValue(),'druid-form-drapieznik');
 const d=page.waitForEvent('download');await page.getByRole('button',{name:'Pobierz PDF roboczy — z listą braków',exact:true}).click();await(await d).saveAs(path.join(out,'druid-draft.pdf'));
 await page.locator('#section-title').focus();await page.locator('.class-play').screenshot({path:path.join(out,'mobile-play.png')});
 for(const width of [360,390,430,768,1280,1920]){
  await page.setViewportSize({width,height:900});
  for(const step of ['class','abilities','skills','attributes','summary']){
   if(await page.locator('#mobile-step-select').isVisible())await page.locator('#mobile-step-select').selectOption(step);else await page.locator(`#creator-navigation [data-step="${step}"]`).click();
   const size=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));result.views.push({step,...size});assert.ok(size.scrollWidth<=size.width);
  }
 }
 const studio=await context.newPage();await studio.goto(base+'/DnD-Lite/editor.html');await studio.locator('#entries button').first().waitFor();assert.match(await studio.locator('#validation-title').textContent(),/Zestaw poprawny/);await studio.locator('#entries button').filter({hasText:'Druid'}).click();await studio.screenshot({path:path.join(out,'studio.png')});
 // Exercise every class specialization through the actual creator, not only the engine.
 const desktopContext=await browser.newContext({viewport:{width:1280,height:900}});desktopContext.setDefaultTimeout(5000);
 const desktop=await desktopContext.newPage();desktop.on('pageerror',e=>result.errors.push(e.message));
 await desktop.goto(base+'/creator.html');await desktop.locator('#creator-navigation button').first().waitFor();
 const data=JSON.parse(await fs.readFile(path.join(root,'data/classes.json'),'utf8'));result.specializations=[];
 for(const cls of data){
  await desktop.locator('#creator-navigation [data-step="class"]').click();await desktop.locator(`[data-id="${cls.id}"] button`).click();await desktop.locator('.confirm-selection-button').click();
  await desktop.locator('#creator-navigation [data-step="abilities"]').click();
  for(const id of cls.selectableAbilityPools.find(p=>p.id==='specialization').abilityIds){
   const group=desktop.locator(`[data-choice-id="class:${cls.id}:specialization"]`);
   for(const input of await group.locator('input:checked').all())await input.uncheck();
   await group.locator(`input[value="${id}"]`).check();await group.locator('.save-choice-button').click();
   const selected=await desktop.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('dnd-lite-character-v5')).abilities).flat().map(x=>x.id));assert.ok(selected.includes(id));result.specializations.push(id);
  }
 }
 await desktopContext.close();
 const tests=await context.newPage();await tests.goto(base+'/tests/browser.html');await tests.waitForFunction(()=>document.querySelector('#test-summary')?.textContent.includes('testów zaliczonych'));result.legacyBrowser=await tests.locator('#test-summary').textContent();assert.match(result.legacyBrowser,/8\/8/);
 await tests.goto(base+'/tests/pdf.html');await tests.bringToFront();await tests.waitForFunction(()=>window.pdfTestsDone,{},{timeout:55000});result.legacyPdf=await tests.evaluate(()=>window.pdfTestResults);assert.equal(result.legacyPdf.filter(x=>x.passed).length,8);
 assert.deepEqual(result.errors,[]);result.ok=true;
}catch(error){result.ok=false;result.failure=error.stack;throw error;}
finally{await fs.writeFile(path.join(out,'browser-results.json'),JSON.stringify(result,null,2));await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));console.log(JSON.stringify(result,null,2));}
