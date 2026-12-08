// Optional: npm install --no-save --package-lock=false jsdom
// Tests browser event handlers against the real backend in a simulated DOM.
// Does not test rendering, responsive layout or native browser dialogs.
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
const {JSDOM}=await import(process.env.JSDOM_MODULE||'jsdom');
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const data=fs.mkdtempSync(path.join(os.tmpdir(),'touchline-dom-')),origin='http://127.0.0.1:25300',password='DOM testing passphrase 2026';
const server=spawn(process.execPath,['start.mjs'],{env:{...process.env,NODE_ENV:'test',RESEND_API_KEY:'',DATA_DIR:data,PORT:'25300',APP_ORIGIN:origin,PLAYER_PORT:'25301',SCOUTING_PORT:'25302',INVITATION_PORT:'25303',NOTIFICATION_PORT:'25304'},stdio:'pipe'});
let logs='';server.stderr.on('data',s=>logs+=s);server.stdout.on('data',s=>logs+=s);
const windows=[];
async function until(check){for(let i=0;i<100;i++){if(await check())return;await new Promise(r=>setTimeout(r,50));}throw Error('Timed out waiting for DOM update');}
async function post(route,body){const r=await fetch(origin+'/api'+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,200,await r.clone().text());return r.json();}
async function account(email,role,name){await post('/register',{email,role,name,password});const mail=fs.readdirSync(path.join(data,'mail')).map(n=>JSON.parse(fs.readFileSync(path.join(data,'mail',n)))).find(m=>m.to===email);await post('/verify-email',{token:mail.text.match(/#verify=([a-f0-9]+)/)[1]});}
async function windowFor(){
 const dom=new JSDOM(fs.readFileSync('dist/index.html','utf8'),{url:origin,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;windows.push(w);
 w.TOUCHLINE_LIVE=true;w.structuredClone=structuredClone;w.AbortSignal=AbortSignal;w.confirm=()=>true;
 w.HTMLElement.prototype.scrollIntoView=function(){};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 let cookie='';w.fetch=async(url,options={})=>{const r=await fetch(new URL(url,origin),{...options,headers:{...options.headers,Origin:origin,...(cookie?{Cookie:cookie}:{})}});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return r;};
 const src=['dist/workspace.js','dist/kits.js','dist/app.js'].map(p=>fs.readFileSync(p,'utf8').replace(/^import .*;\n/gm,'').replace(/export /g,'')).join('\n');
 w.eval(src);await until(()=>w.document.querySelector('#cards .card'));return w;
}
const $=(w,s)=>w.document.querySelector(s);
function field(w,s,value){$(w,s).value=value;$(w,s).dispatchEvent(new w.Event('input',{bubbles:true}));}
async function click(w,s){const b=$(w,s);assert.ok(b,'Missing '+s);b.click();}
async function submit(w,form,button){await $(w,form).onsubmit({preventDefault(){},target:$(w,form),submitter:$(w,button)});}
async function login(w,email){await click(w,'#account');field(w,'[name=email]',email);field(w,'[name=password]',password);await click(w,'.password-toggle');assert.equal($(w,'[name=password]').type,'text');await submit(w,'#auth-form','#auth-form button[type=submit]');assert.equal($(w,'#modal').open,false);}
async function nav(w,page){await $(w,'#nav').onclick({target:$(w,`[data-page=${page}]`)});}
try{
 await until(async()=>{try{return (await fetch(origin+'/api/players')).ok;}catch{return false;}});
 await account('player@dom.test','player','DOM Player');await account('scout@dom.test','scout','DOM Scout');
 const scout=await windowFor();field(scout,'#position','Winger');field(scout,'#province','Gauteng');await login(scout,'scout@dom.test');await nav(scout,'watchlist');await nav(scout,'discover');assert.equal($(scout,'#position').value,'Winger');assert.equal($(scout,'#province').value,'Gauteng');
 await click(scout,'#clear');await click(scout,'[data-save]');await until(()=>$(scout,'#watch-count').textContent==='1');await click(scout,'[data-player]');field(scout,'#note','Watch movement in the next match.');await $(scout,'#save-note').onclick();await click(scout,'#close-modal');
 const player=await windowFor();await login(player,'player@dom.test');assert.equal($(player,'.profile-visibility .status').textContent,'Private draft');field(player,'[name=town]','Soweto');await submit(player,'#edit-form','[value=draft]');assert.equal($(player,'#save-state').textContent,'All changes saved');
 await nav(player,'discover');await nav(player,'profile');assert.equal($(player,'[name=town]').value,'Soweto');await submit(player,'#edit-form','[value=publish]');assert.match($(player,'#edit-error').textContent,/missing essentials/);
 field(player,'[name=bio]','A midfield player with good movement.');field(player,'[name=strengths]','Passing');player.confirm=()=>false;await nav(player,'discover');assert.ok($(player,'#edit-form'));player.confirm=()=>true;await submit(player,'#edit-form','[value=publish]');assert.equal($(player,'.profile-visibility .status').textContent,'Published');assert.equal($(player,'[data-page=watchlist]').hidden,true);
 await nav(scout,'discover');field(scout,'#search','DOM Player');assert.equal(scout.document.querySelectorAll('#cards .card').length,1);await click(scout,'[data-player]');await click(scout,'#invite');field(scout,'[name=date]',new Date(Date.now()+86400000).toISOString().slice(0,16));field(scout,'[name=venue]','Soweto ground');field(scout,'[name=message]','Bring boots.');await submit(scout,'#invite-form','#invite-form button[type=submit]');assert.equal($(scout,'#modal').open,false);
 await nav(player,'invitations');await $(player,'[data-response=accepted]').onclick();assert.ok($(player,'.status.accepted'));
 await nav(scout,'invitations');field(scout,'#invite-status','pending');assert.match($(scout,'#invitation-results').textContent,/No matching/);field(scout,'#invite-status','accepted');field(scout,'#invite-search','Soweto');assert.equal(scout.document.querySelectorAll('#invitation-results .list-card').length,1);
 await nav(player,'profile');await submit(player,'#edit-form','[value=draft]');await nav(scout,'discover');assert.equal(scout.document.querySelectorAll('#cards .card').length,0);await nav(player,'invitations');assert.ok($(player,'.status.accepted'));
 scout.dispatchEvent(new scout.Event('offline'));assert.equal($(scout,'#connection').hidden,false);scout.dispatchEvent(new scout.Event('online'));assert.equal($(scout,'#connection').hidden,true);
 console.log('PASS: real-backend DOM workflows for login, filter retention, watchlists, notes, drafts, publication, unsaved changes, trial responses, status/search filters, privacy and offline messages.');
} catch(e){console.error(logs);throw e;}finally{windows.forEach(w=>w.close());if(server.exitCode===null)await new Promise(r=>{server.once('exit',r);server.kill();});fs.rmSync(data,{recursive:true,force:true});}
