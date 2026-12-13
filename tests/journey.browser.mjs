import {reconcileCharacter} from '../js/catalogState.js';
import {fillCasterChoices} from './casterFixtures.js';
import {createRequire} from 'node:module';import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';
import {casterFixture,remainingClasses} from './casterFixtures.js';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'output/journey');await fs.mkdir(out,{recursive:true});
const read=async n=>JSON.parse(await fs.readFile(path.join(root,'data',n),'utf8')),m=await read('manifest.json'),d=Object.fromEntries(await Promise.all(Object.entries(m.catalogs).map(async([k,v])=>[k,await read(v)])));d.config=await read(m.config);
const server=http.createServer(async(req,res)=>{try{const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/DnD-Lite\//,'/'),file=path.resolve(root,'.'+rel);if(!file.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.pdf':'application/pdf'})[path.extname(file)]??'application/octet-stream');res.end(await fs.readFile(file));}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DnD-Lite`;
const result={flows:[],views:[],pdfs:[],errors:[]};let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({viewport:{width:390,height:900}}),page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));page.setDefaultTimeout(25000);
 const go=async step=>{if(await page.locator('#mobile-step-select').isVisible())await page.locator('#mobile-step-select').selectOption(step);else await page.locator(`#creator-navigation [data-step="${step}"]`).click();};
 const pick=async id=>{await page.locator(`[data-id="${id}"] button`).click();await page.locator('.confirm-selection-button').click();};
 const choose=async p=>{const group=page.locator(`[data-choice-id="${p.id}"]`);for(const box of await group.locator('input[type="checkbox"]:checked').all())await box.uncheck();for(const id of p.selection)await group.locator(`input[value="${id}"]`).check();await group.locator('.save-choice-button').click();};
 const button=name=>page.getByRole('button',{name,exact:true});
 const loadState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dnd-lite-character-v5')));
 const validate=()=>page.evaluate(async()=>{const {readCatalogs}=await import('./js/dataLoader.js'),{validateCompletion}=await import('./js/completion.js');const l=await readCatalogs('./data/manifest.json');return validateCompletion(JSON.parse(localStorage.getItem(l.config.storageKey)),{...l.catalogs,config:l.config});});
 const seed=async(id,spec=0,overrides={})=>{await page.goto(base+'/index.html');const c=casterFixture(d,id,spec,0,overrides);await page.evaluate(c=>localStorage.setItem('dnd-lite-character-v5',JSON.stringify(c)),c);await page.goto(base+'/creator.html');await go('summary');return c;};
 page.setDefaultTimeout(4500);
 for(const width of [360,390,430,768,1280,1920]){
  await page.setViewportSize({width,height:840});
  const snap=async name=>{assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+width);await page.screenshot({path:path.join(out,name+width+'.jpg'),quality:80});console.log(name,width,await page.evaluate(()=>document.documentElement.scrollWidth))};
  await page.goto(base+'/index.html');await page.evaluate(()=>localStorage.clear());await page.reload();await snap('home');
  await page.locator('#start').click();await page.locator('[data-id="elf"]').waitFor();await snap('race');await page.locator('#open-files').click();await page.locator('#files').waitFor();await page.keyboard.press('Escape');
  await page.locator('[data-id="elf"] button').click();await page.waitForFunction(()=>[...document.querySelectorAll('.selection-preview img')].every(i=>i.complete));await snap('preview');await page.locator('.confirm-selection-button').click();
  await button('Dalej →').click();await pick('wizard');await go('abilities');await snap('choices');
  await page.locator('#jump-summary').click();await snap('card');await page.keyboard.press('Escape');
  const pages=page.locator('#choice-page');
  const initial=await pages.inputValue();
  const option=page.locator('.choice-group:visible input[type=checkbox]').first();
  await option.check();
  page.once('dialog',dialog=>dialog.dismiss());
  await pages.selectOption({index:1});
  assert.equal(await pages.inputValue(),initial);
  assert.ok(await option.isChecked());
  await page.locator('.choice-group:visible .save-choice-button').click();
  assert.notEqual(await pages.inputValue(),initial);
  await pages.selectOption(initial);
  assert.ok(await option.isChecked());
  await page.goto(base+'/index.html');
  assert.match(await page.locator('#start').textContent(),/Kontynuuj/);
  await page.locator('#start').click();
  await page.locator('#open-files').waitFor();
  assert.equal((await loadState()).class.id,'wizard');
 }
console.log(result.errors);assert.deepEqual(result.errors,[]);
}finally{await browser?.close();server.closeAllConnections();server.close()}
