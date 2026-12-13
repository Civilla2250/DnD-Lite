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
 page.setDefaultTimeout(5000);
 const visit=async file=>page.goto(base+'/'+file+'.html');
 await visit('index');
 const hero=casterFixture(d,'wizard',0,0,{});
 hero.name='Mira';
 await page.evaluate(hero=>localStorage.setItem('dnd-lite-character-v5',JSON.stringify(hero)),hero);
 await visit('library');
 const cards=page.locator('#entries article');
 await cards.first().waitFor();
 assert.equal(await cards.count(),1);
 await page.locator('a[href*="slot=new"]').click();
 await pick('elf');
 await visit('library');
 await cards.nth(1).waitFor();
 await page.locator('#file').setInputFiles({name:'hero.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...hero,name:'Ola'}))});
 await cards.nth(2).waitFor();
 await cards.filter({hasText:'Mira'}).getByText('Otwórz').click();
 await page.locator('#open-files').waitFor();
 await visit('library');
 page.once('dialog',d=>d.accept());
 await cards.filter({hasText:'Ola'}).getByText('Usuń').click();
 assert.equal(await cards.count(),2);
 for(const width of [360,390,768,1280]){
  await page.setViewportSize({width,height:800});
  for(const file of ['index','guide','library']){
   await visit(file);
   if(file!=='index')await cards.first().waitFor();
   if(file==='guide')assert.equal(await cards.count(),4);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),file+width);
  }
 }
 await page.route('**/data/examples.json',r=>r.fulfill({json:[{character:hero,description:'Opis',notes:[{title:'Klasa',text:'Mag'}]},null,null,null]}));
 await visit('guide');
 await page.getByText('Otwórz własną kopię').click();
 await page.locator('#open-files').waitFor();
 await visit('library');
 await cards.nth(2).waitFor();
 assert.deepEqual(result.errors,[]);
 console.log('OK');
}finally{await browser?.close();server.closeAllConnections();server.close()}