import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'output/pdf/fighter');await fs.mkdir(out,{recursive:true});
const server=http.createServer(async(req,res)=>{try{
 const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/DnD-Lite\//,'/');
 const file=path.resolve(root,'.'+rel);if(!file.startsWith(root+path.sep))throw Error();
 const bytes=await fs.readFile(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'})[path.extname(file)]??'application/octet-stream');res.end(bytes);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DnD-Lite`;
let browser;const result={matrix:[],errors:[],views:[]};
try{
 browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({viewport:{width:390,height:844}});context.setDefaultTimeout(10000);
 const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(base+'/creator.html');await page.locator('#mobile-step-select').waitFor();
 // One full mobile flow from an empty save, through the actual forms.
 const go=async step=>{if(await page.locator('#mobile-step-select').isVisible())await page.locator('#mobile-step-select').selectOption(step);else await page.locator(`#creator-navigation [data-step="${step}"]`).click();};
 const pick=async id=>{await page.locator(`[data-id="${id}"] button`).click();await page.locator('.confirm-selection-button').click();};
 await pick('halfling');await go('class');await pick('fighter');await go('abilities');
 for(const [pool,id] of [['specialization','fighter-spec-magiczny-rycerz'],['fighting-style','style-tarczownik']]){const group=page.locator(`[data-choice-id="class:fighter:${pool}"]`);await group.locator(`input[value="${id}"]`).check();await group.locator('.save-choice-button').click();}
 const mastery=page.locator('[data-choice-id="class:fighter:weapon-mastery"]');for(const id of ['mastery-longsword','mastery-greatsword','mastery-scimitar'])await mastery.locator(`input[value="${id}"]`).check();await mastery.locator('.save-choice-button').click();
 await go('skills');const skills=page.locator('[data-choice-id="class:fighter:skills"]');for(const id of ['athletics','survival'])await skills.locator(`input[value="${id}"]`).check();await skills.locator('.save-choice-button').click();
 await go('background');await pick('traveler');await go('skills');const duplicate=page.locator('[data-choice-id^="replacement:"]');await duplicate.locator('input[value="arcana"]').check();await duplicate.locator('.save-choice-button').click();
 await go('attributes');await page.getByRole('button',{name:'Przydziel sugestie klasy'}).click();await go('perk');await pick('toughness');
 await go('equipment');assert.ok(await page.getByText('Polecany do wybranego stylu',{exact:true}).count());await pick('start-fighter-fighter-sword');
 await go('identity');await page.locator('[data-identity-key="name"]').fill('Wojownik — pełny przebieg mobilny');await go('summary');
 assert.equal(await page.getByRole('button',{name:'Pobierz kartę postaci PDF',exact:true}).isEnabled(),true);
 await page.screenshot({path:path.join(out,'mobile-summary.png'),fullPage:true});
 const fixture=await page.evaluate(async()=>{const {fighterSpecs,fighterStyles}=await import('./tests/fighterFixtures.js');return {specs:fighterSpecs,styles:fighterStyles};});
 let index=0;
 for(const spec of fixture.specs)for(const style of fixture.styles){
  const width=index%2?1280:390;await page.setViewportSize({width,height:900});
  // Leave the creator before seeding: its beforeunload handler saves the live model.
  await page.goto(base+'/index.html');
  const name=await page.evaluate(async({spec,style})=>{
   const {readCatalogs}=await import('./js/dataLoader.js'),{fighterFixture}=await import('./tests/fighterFixtures.js');
   const loaded=await readCatalogs('./data/manifest.json'),data={...loaded.catalogs,config:loaded.config},c=fighterFixture(data,style,spec);
   localStorage.setItem(data.config.storageKey,JSON.stringify(c));return c.name;
  },{spec,style});
  await page.goto(base+'/creator.html');await page.locator('#creator-navigation button').first().waitFor({state:'attached'});await go('summary');
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Pobierz kartę postaci PDF',exact:true}).click();
  const file=path.join(out,`${spec}-${style}.pdf`);await(await download).saveAs(file);
  await page.addScriptTag({url:base+'/tests/vendor/pdfjs/pdf.min.js'});
  const bytes=[...await fs.readFile(file)];
  const inspected=await page.evaluate(async({bytes,name})=>{
   pdfjsLib.GlobalWorkerOptions.workerSrc='./tests/vendor/pdfjs/pdf.worker.min.js';
   const pdf=await pdfjsLib.getDocument({data:new Uint8Array(bytes)}).promise;let all='';const issues=[];
   for(let n=1;n<=pdf.numPages;n++){
    const p=await pdf.getPage(n),text=await p.getTextContent(),v=p.getViewport({scale:1});const items=text.items.filter(i=>i.str?.trim());
    const str=items.map(i=>i.str).join(' ');all+=str;
    if(!str.includes(name))issues.push(`Missing name ${n}`);
    for(const i of items)if(i.transform[4]<35||i.transform[4]+i.width>v.width-35||i.transform[5]<20||i.transform[5]+i.height>v.height-10)issues.push(`Outside page ${n}: ${i.str}`);
   }
   if(all.includes('KARTA ROBOCZA'))issues.push('Draft PDF');
   if(!all.includes('Ataki')||!all.includes('Drugi oddech'))issues.push('Missing content');
   return {pages:pdf.numPages,issues};
  },{bytes,name});assert.deepEqual(inspected.issues,[]);
  result.matrix.push({spec,style,width,...inspected});index++;
 }
 for(const width of [360,390,430,768,1280,1920]){await page.setViewportSize({width,height:900});for(const step of ['abilities','skills','equipment','summary']){await go(step);const size=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));result.views.push({step,...size});assert.ok(size.scrollWidth<=width);}}
 const studio=await context.newPage();await studio.goto(base+'/editor.html');await studio.locator('#entries button').first().waitFor();assert.match(await studio.locator('#validation-title').textContent(),/Zestaw poprawny/);
 const tests=await context.newPage();await tests.goto(base+'/tests/browser.html');await tests.waitForFunction(()=>document.querySelector('#test-summary')?.textContent.includes('testów zaliczonych'));result.legacyBrowser=await tests.locator('#test-summary').textContent();assert.match(result.legacyBrowser,/8\/8/);
 await tests.goto(base+'/tests/pdf.html');await tests.waitForFunction(()=>window.pdfTestsDone,{},{timeout:55000});result.legacyPdf=await tests.evaluate(()=>window.pdfTestResults);assert.equal(result.legacyPdf.filter(x=>x.passed).length,8);
 assert.deepEqual(result.errors,[]);result.ok=true;
}catch(e){result.ok=false;result.failure=e.stack;throw e;}
finally{await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2));await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));console.log(JSON.stringify(result,null,2));}
