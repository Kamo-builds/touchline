import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';
const data=fs.mkdtempSync(path.join(os.tmpdir(),'touchline-v2-')),base=24600,children={},origin=`http://localhost:${base}`,password='A long test passphrase 2026';
const env={...process.env,NODE_ENV:'test',RESEND_API_KEY:'',DATA_DIR:data,SERVICE_KEY:'integration-test-only',APP_ORIGIN:origin,PORT:String(base),PLAYER_PORT:String(base+1),SCOUTING_PORT:String(base+2),INVITATION_PORT:String(base+3),NOTIFICATION_PORT:String(base+4)};
function start(name){const c=spawn(process.execPath,[`services/${name}.mjs`],{env,stdio:'pipe'});children[name]=c;return c;}
async function stop(name){const c=children[name];if(!c||c.exitCode!==null||c.signalCode!==null)return;await new Promise(r=>{c.once('exit',r);c.kill();});}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function request(route,method='GET',body,cookie,extra={}){const r=await fetch(`http://127.0.0.1:${base}/api${route}`,{method,headers:{'Content-Type':'application/json',Origin:origin,...(cookie?{cookie}:{}),...extra},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,value:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],headers:r.headers};}
async function eventually(check){for(let n=0;n<60;n++){try{if(await check())return;}catch{}await delay(100);}assert.fail('Timed out waiting for result');}
function emailToken(email,purpose){const messages=fs.readdirSync(path.join(data,'mail')).sort().map(n=>JSON.parse(fs.readFileSync(path.join(data,'mail',n))));return messages.filter(m=>m.to===email&&m.text.includes('#'+purpose+'=')).at(-1).text.match(new RegExp('#'+purpose+'=([a-f0-9]+)'))[1];}
async function account(email,role,name){assert.equal((await request('/register','POST',{email,password,name,role})).status,200);const token=emailToken(email,'verify');assert.equal((await request('/verify-email','POST',{token})).status,200);const r=await request('/login','POST',{email,password});assert.equal(r.status,200);return r;}
function stored(name){const db=new DatabaseSync(path.join(data,name+'.sqlite'));const row=JSON.parse(db.prepare('SELECT value FROM state WHERE id=1').get().value);db.close();return row;}
test('accounts, verification, access control, SQLite migration, recovery and invitation delivery',async t=>{
 t.after(async()=>{for(const name of Object.keys(children))await stop(name);fs.rmSync(data,{recursive:true,force:true});});
 const old=JSON.parse(fs.readFileSync('dist/previous-seed.json'));old[0].bio='Preserved biography';fs.writeFileSync(path.join(data,'players.json'),JSON.stringify(old));
 ['player','scouting','invitation','notification','gateway'].forEach(start);await eventually(async()=>(await request('/players')).status===200);
 const all=(await request('/players')).value;assert.equal(all.length,48);assert.equal(all[0].bio,'Preserved biography');assert.equal(new Set(all.map(p=>p.province)).size,9);
 assert.equal((await request('/watchlist')).status,401);
 assert.equal((await request('/login','POST',{email:'scout@touchline.demo',password:'TouchlineDemo!24'})).status,401);
 assert.equal((await request('/register','POST',{email:'short@example.test',name:'Test',role:'scout',password:'short'})).status,400);
 assert.equal((await request('/register','POST',{email:'bad@example.test',name:'Test',role:'admin',password})).status,400);
 const registration={email:'player@example.test',name:'Test Player',role:'player',password};assert.equal((await request('/register','POST',registration)).status,200);
 assert.equal((await request('/login','POST',registration)).status,403);
 const verification=emailToken(registration.email,'verify');assert.equal((await request('/verify-email','POST',{token:verification})).status,200);assert.equal((await request('/verify-email','POST',{token:verification})).status,400);
 const player=await request('/login','POST',registration);assert.equal(player.status,200);assert.ok(player.headers.get('set-cookie').includes('HttpOnly'));
 const scout=await account('scout@example.test','scout','Test Scout'),other=await account('other@example.test','scout','Other Scout');
 const id=player.value.playerId;assert.equal((await request('/players')).value.length,48);assert.equal((await request('/players/'+id)).status,404);
 const profile={name:'Test Player',age:23,town:'Potchefstroom',province:'North West',team:'Veld FC',position:'Winger',foot:'Left',bio:'Plays on the left wing.',strengths:'Passing and movement',availability:'Open to trials',video:''};
 assert.equal((await request('/players/'+id,'PATCH',profile,scout.cookie)).status,403);
 assert.equal((await request('/players/p1','PATCH',profile,player.cookie)).status,403);
 assert.equal((await request('/players/'+id,'PATCH',{...profile,age:15},player.cookie)).status,400);
 assert.equal((await request('/players/'+id,'PATCH',{...profile,video:'javascript:alert(1)'},player.cookie)).status,400);
 assert.equal((await request('/players/'+id,'PATCH',profile,player.cookie,{Origin:'https://evil.example'})).status,403);
 assert.equal((await request('/players/'+id,'PATCH',{...profile,town:'',bio:'',strengths:'',published:false},player.cookie)).status,200);
 assert.equal((await request('/players/'+id)).status,404);
 assert.equal((await request('/players/'+id,'GET',undefined,player.cookie)).value.published,false);
 assert.equal((await request('/players/'+id,'PATCH',{...profile,bio:'',published:true},player.cookie)).status,400);
 assert.equal((await request('/players/'+id,'PATCH',{...profile,published:'false'},player.cookie)).status,400);
 assert.equal((await request('/players/'+id,'PATCH',profile,player.cookie)).status,200);assert.equal((await request('/players')).value.length,49);
 assert.equal((await request('/players/'+id,'PATCH',{...profile,published:false},player.cookie)).status,200);
 assert.equal((await request('/players/'+id,'GET',undefined,scout.cookie)).status,404);
 await stop('player');start('player');await eventually(async()=>(await request('/players/'+id,'GET',undefined,player.cookie)).value.published===false);
 assert.equal((await request('/players')).value.length,48);
 assert.equal((await request('/players/'+id,'PATCH',{...profile,published:true},player.cookie)).status,200);
 
 assert.equal((await request('/watchlist/'+id,'PUT',{note:'Watch next game'},scout.cookie)).status,200);assert.equal((await request('/watchlist','GET',undefined,other.cookie)).value.length,0);assert.equal((await request('/watchlist','GET',undefined,player.cookie)).status,403);
 const draft={playerId:id,date:new Date(Date.now()+86400000).toISOString(),venue:'Community ground',message:'Bring boots and water.'};
 assert.equal((await request('/invitations','POST',{...draft,playerId:'p1'},scout.cookie)).status,400);
 assert.equal((await request('/invitations','POST',draft,player.cookie)).status,403);
 await stop('notification');const invite=await request('/invitations','POST',draft,scout.cookie);assert.equal(invite.status,200);
 assert.equal((await request('/invitations','GET',undefined,other.cookie)).value.length,0);await delay(1100);assert.equal(stored('invitations').outbox.length,1);
 start('notification');await eventually(async()=>(await request('/notifications','GET',undefined,player.cookie)).value.length===1);
 const notices=(await request('/notifications','GET',undefined,player.cookie)).value;
 await fetch(`http://127.0.0.1:${base+4}/events`,{method:'POST',headers:{'x-service-key':env.SERVICE_KEY},body:JSON.stringify({id:notices[0].eventId,recipientId:player.value.id,message:'duplicate'})});assert.equal((await request('/notifications','GET',undefined,player.cookie)).value.length,1);
 assert.equal((await request('/invitations/'+invite.value.id,'PATCH',{status:'accepted'},other.cookie)).status,403);
 assert.equal((await request('/invitations/'+invite.value.id,'PATCH',{status:'accepted'},player.cookie)).status,200);assert.equal((await request('/invitations/'+invite.value.id,'PATCH',{status:'declined'},player.cookie)).status,409);
 await eventually(async()=>(await request('/notifications','GET',undefined,scout.cookie)).value.length===1);
 const expiring=await request('/invitations','POST',{...draft,date:new Date(Date.now()+1500).toISOString()},scout.cookie);assert.equal(expiring.status,200);
 await delay(1600);assert.equal((await request('/invitations/'+expiring.value.id,'PATCH',{status:'accepted'},player.cookie)).status,409);
 await stop('player');start('player');await eventually(async()=>(await request('/players/'+id)).value.bio===profile.bio);
 await stop('gateway');start('gateway');await eventually(async()=>(await request('/me','GET',undefined,scout.cookie)).value?.id===scout.value.id);
 assert.equal((await request('/forgot-password','POST',{email:registration.email})).status,200);const reset=emailToken(registration.email,'reset');
 const newPassword='Another longer test password 2026';assert.equal((await request('/reset-password','POST',{token:reset,password:newPassword})).status,200);assert.equal((await request('/me','GET',undefined,player.cookie)).value,null);
 assert.equal((await request('/reset-password','POST',{token:reset,password:newPassword})).status,400);assert.equal((await request('/login','POST',registration)).status,401);assert.equal((await request('/login','POST',{email:registration.email,password:newPassword})).status,200);
 const db=new DatabaseSync(path.join(data,'auth.sqlite'));const saved=db.prepare('SELECT password_hash FROM users WHERE email=?').get(registration.email).password_hash;assert.ok(!saved.includes(newPassword));assert.equal(saved.split(':')[1].length,128);
 db.prepare('UPDATE sessions SET expires=0 WHERE user_id=?').run(other.value.id);db.close();assert.equal((await request('/me','GET',undefined,other.cookie)).value,null);
 assert.equal((await fetch(`http://127.0.0.1:${base+1}/players`)).status,401);
 await request('/logout','POST',undefined,scout.cookie);assert.equal((await request('/watchlist','GET',undefined,scout.cookie)).status,401);
 for(let n=0;n<11;n++)await request('/login','POST',{email:'missing@example.test',password});assert.equal((await request('/login','POST',{email:'missing@example.test',password})).status,429);
});
test('Windows entry point launches the complete stack',async t=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'touchline-start-'));
 const child=spawn(process.execPath,['start.mjs'],{env:{...env,DATA_DIR:folder,PORT:'24700',PLAYER_PORT:'24701',SCOUTING_PORT:'24702',INVITATION_PORT:'24703',NOTIFICATION_PORT:'24704',APP_ORIGIN:'http://localhost:24700'},stdio:'pipe'});
 t.after(async()=>{if(child.exitCode===null&&child.signalCode===null)await new Promise(r=>{child.once('exit',r);child.kill();});fs.rmSync(folder,{recursive:true,force:true});});
 await eventually(async()=>{const r=await fetch('http://127.0.0.1:24700/api/players');return r.ok&&(await r.json()).length===48;});
});
test('production configuration fails closed without HTTPS and email settings',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'touchline-prod-'));
 try{const result=await new Promise(resolve=>{const c=spawn(process.execPath,['services/gateway.mjs'],{env:{...env,DATA_DIR:folder,NODE_ENV:'production',APP_ORIGIN:'http://localhost:24800',RESEND_API_KEY:''},stdio:'pipe'});let err='';c.stderr.on('data',x=>err+=x);c.on('exit',code=>resolve({code,err}));});assert.notEqual(result.code,0);assert.match(result.err,/Production requires HTTPS/);}finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('development entry point honours its port and matching write origin',async t=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'touchline-dev-'));
 const child=spawn(process.execPath,['scripts/preview.mjs','--port','24750'],{env:{...env,APP_ORIGIN:'',DATA_DIR:folder,PLAYER_PORT:'24751',SCOUTING_PORT:'24752',INVITATION_PORT:'24753',NOTIFICATION_PORT:'24754'},stdio:'pipe'});
 t.after(async()=>{if(child.exitCode===null&&child.signalCode===null)await new Promise(r=>{child.once('exit',r);child.kill();});fs.rmSync(folder,{recursive:true,force:true});});
 await eventually(async()=>(await fetch('http://127.0.0.1:24750/api/players')).ok);
 const response=await fetch('http://127.0.0.1:24750/api/register',{method:'POST',headers:{Origin:'http://localhost:24750','Content-Type':'application/json'},body:JSON.stringify({})});
 assert.equal(response.status,400,'matching origin should reach field validation instead of origin rejection');
});
