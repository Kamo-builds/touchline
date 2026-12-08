// Optional browser checks: npm install --no-save --package-lock=false playwright
// Then: npx playwright install chromium && npm run test:browser
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const data=fs.mkdtempSync(path.join(os.tmpdir(),'touchline-browser-'));
const origin='http://127.0.0.1:25100';
const server=spawn(process.execPath,['start.mjs'],{env:{...process.env,NODE_ENV:'test',RESEND_API_KEY:'',DATA_DIR:data,HOST:'127.0.0.1',PORT:'25100',APP_ORIGIN:origin,PLAYER_PORT:'25101',SCOUTING_PORT:'25102',INVITATION_PORT:'25103',NOTIFICATION_PORT:'25104'},stdio:'pipe'});
let logs='';server.stderr.on('data',b=>logs+=b);server.stdout.on('data',b=>logs+=b);
let browser;
const errors=[];
const password='A strong test passphrase 2026';
async function call(route,body){const res=await fetch(origin+'/api'+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(res.status,200,await res.clone().text());return res.json();}
async function register(email,role,name){await call('/register',{email,role,name,password});const messages=fs.readdirSync(path.join(data,'mail')).map(n=>JSON.parse(fs.readFileSync(path.join(data,'mail',n))));const token=messages.find(m=>m.to===email).text.match(/#verify=([a-f0-9]+)/)[1];await call('/verify-email',{token});}
async function login(page,email){await page.locator('#account').click();await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password (15–128 characters)',{exact:true}).fill(password);await page.getByRole('button',{name:'Show password',exact:true}).click();assert.equal(await page.locator('input[name=password]').getAttribute('type'),'text');await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('#modal').open);}
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin+'/api/players')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 await register('player@qa.test','player','QA Player');await register('scout@qa.test','scout','QA Scout');
 const scout=await browser.newPage({viewport:{width:1440,height:1000}});scout.on('pageerror',e=>errors.push(e.message));
 await scout.goto(origin);await scout.locator('#cards .card').first().waitFor();
 await scout.locator('#position').selectOption('Winger');await scout.locator('#province').selectOption('Gauteng');
 await login(scout,'scout@qa.test');
 assert.equal(await scout.locator('#position').inputValue(),'Winger');
 await scout.locator('[data-page=watchlist]').click();await scout.locator('#main h1').filter({hasText:'Your watchlist'}).waitFor();
 await scout.locator('[data-page=discover]').click();await scout.locator('#position').waitFor();
 assert.equal(await scout.locator('#position').inputValue(),'Winger');assert.equal(await scout.locator('#province').inputValue(),'Gauteng');
 await scout.reload();await scout.locator('#position').waitFor();assert.equal(await scout.locator('#position').inputValue(),'Winger');
 await scout.locator('#clear').click();await scout.locator('[data-save]').first().click();await scout.waitForFunction(()=>document.querySelector('#watch-count').textContent==='1');
 await scout.locator('[data-player]').first().click();await scout.locator('#note').fill('Strong movement; watch the next match.');await scout.locator('#save-note').click();await scout.waitForFunction(()=>!document.querySelector('#save-note').disabled);await scout.locator('#close-modal').click();
 const player=await browser.newPage({viewport:{width:390,height:844}});player.on('pageerror',e=>errors.push(e.message));await player.goto(origin);await player.locator('#cards').waitFor();await login(player,'player@qa.test');
 await player.locator('#edit-form').waitFor();assert.equal(await player.locator('.profile-visibility .status').textContent(),'Private draft');
 await player.locator('[name=town]').fill('Soweto');await player.getByRole('button',{name:'Save draft',exact:true}).click();await player.getByText('Your private draft has been saved',{exact:true}).waitFor();
 await player.reload();await player.locator('#cards').waitFor();await player.locator('[data-page=profile]').click();await player.locator('#edit-form').waitFor();assert.equal(await player.locator('[name=town]').inputValue(),'Soweto');
 await player.getByRole('button',{name:'Publish profile',exact:true}).click();assert.match(await player.locator('#edit-error').textContent(),/missing essentials/);
 await player.locator('[name=bio]').fill('I play midfield and look for space between the lines.');await player.locator('[name=strengths]').fill('Passing and movement');
 let dismissed=false;player.once('dialog',async d=>{dismissed=true;await d.dismiss();});await player.locator('[data-page=discover]').click();assert.ok(dismissed);assert.ok(await player.locator('#edit-form').isVisible());
 await player.getByRole('button',{name:'Publish profile',exact:true}).click();await player.getByText('Your profile is published',{exact:true}).waitFor();
 assert.equal(await player.locator('.profile-visibility .status').textContent(),'Published');
 assert.ok(await player.locator('[data-page=watchlist]').isHidden());
 const overflow=await player.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);assert.equal(overflow,false,'mobile profile should not overflow');
 if(process.env.QA_SCREENSHOTS){await player.screenshot({path:path.join(process.env.QA_SCREENSHOTS,'touchline-mobile.png'),fullPage:true});}
 await scout.locator('[data-page=discover]').click();await scout.locator('#search').fill('QA Player');await scout.locator('[data-player]').click();await scout.locator('#invite').click();
 const future=new Date(Date.now()+86400000).toISOString().slice(0,16);await scout.locator('[name=date]').fill(future);await scout.locator('[name=venue]').fill('Soweto community ground');await scout.locator('[name=message]').fill('Bring your boots and water.');await scout.getByRole('button',{name:'Send invitation',exact:true}).click();await scout.waitForFunction(()=>!document.querySelector('#modal').open);
 await player.locator('[data-page=invitations]').click();await player.getByRole('button',{name:'Accept invitation',exact:true}).click();await player.locator('.status.accepted').waitFor();
 await scout.locator('[data-page=invitations]').click();await scout.locator('.status.accepted').waitFor();await scout.locator('#invite-status').selectOption('pending');assert.ok(await scout.getByText('No matching invitations',{exact:true}).isVisible());await scout.locator('#invite-status').selectOption('accepted');await scout.locator('#invite-search').fill('Soweto');assert.equal(await scout.locator('#invitation-results .list-card').count(),1);
 if(process.env.QA_SCREENSHOTS){await scout.screenshot({path:path.join(process.env.QA_SCREENSHOTS,'touchline-invitations.png'),fullPage:true});await scout.locator('[data-page=discover]').click();await scout.locator('#clear').click();await scout.screenshot({path:path.join(process.env.QA_SCREENSHOTS,'touchline-desktop.png'),fullPage:true});}
 await player.locator('[data-page=profile]').click();player.once('dialog',d=>d.accept());await player.getByRole('button',{name:'Save as private draft',exact:true}).click();await player.getByText('Your private draft has been saved',{exact:true}).waitFor();
 await scout.locator('[data-page=discover]').click();await scout.locator('#search').fill('QA Player');assert.equal(await scout.locator('#cards .card').count(),0);
 await player.locator('[data-page=invitations]').click();assert.ok(await player.locator('.status.accepted').isVisible(),'existing invitations retained after unpublishing');
 await scout.context().setOffline(true);await scout.getByText('You are offline. Reconnect before saving changes.',{exact:true}).waitFor();await scout.context().setOffline(false);
 assert.deepEqual(errors,[]);
 console.log('PASS: desktop and mobile login, password visibility, filter persistence, watchlist, notes, private drafts, publishing validation, unsaved changes, trial invitation/response, status search, unpublishing, offline feedback, no browser errors.');
} catch(e){console.error(logs);throw e;} finally {if(browser)await browser.close();if(server.exitCode===null){await new Promise(resolve=>{server.once('exit',resolve);server.kill();});}fs.rmSync(data,{recursive:true,force:true});}
