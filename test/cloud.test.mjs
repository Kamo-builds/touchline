import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const hash=s=>createHash('sha256').update(s).digest('base64url');
test('Google callback, role ownership, remote persistence, conflicts and outages',async t=>{
 const state=new Map(),accounts=new Map(),sessions=new Map(),codes=new Map(),access=new Map();let unavailable=false,conflict=false;
 const backend=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');let raw='';for await(const part of req)raw+=part;const b=raw?JSON.parse(raw):null;
  const send=(status,v)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(v===undefined?'':JSON.stringify(v));};
  if(unavailable)return send(503,{});
  if(req.headers.apikey!=='sb_secret_test_only')return send(401,{});
  if(url.pathname==='/auth/v1/token'){
   const code=codes.get(b.auth_code);codes.delete(b.auth_code);
   if(!code||code.challenge!==hash(b.code_verifier))return send(400,{});
   const token=randomUUID();access.set(token,code.identity);return send(200,{access_token:token});
  }
  if(url.pathname==='/auth/v1/user')return send(200,access.get(req.headers.authorization?.slice(7)));
  const table=url.pathname.split('/').at(-1);const map=({touchline_state:state,touchline_accounts:accounts,touchline_sessions:sessions})[table];
  if(!map)return send(404,{});
  const key=table==='touchline_state'?'name':table==='touchline_accounts'?'subject':'token_hash';
  const matching=[...map.values()].filter(row=>[...url.searchParams].every(([k,v])=>{
   if(['select','on_conflict'].includes(k))return true;
   if(v.startsWith('eq.'))return String(row[k])===v.slice(3);
   if(v.startsWith('gt.'))return row[k]>v.slice(3);
   if(v.startsWith('lt.'))return row[k]<v.slice(3);
   return false;
  }));
  if(req.method==='POST'){if(!map.has(b[key]))map.set(b[key],structuredClone({...b,...(table==='touchline_state'?{revision:0}:{})}));return send(201,[]);}
  if(req.method==='PATCH'){
   if(conflict){conflict=false;return send(200,[]);}
   matching.forEach(row=>Object.assign(row,structuredClone(b)));return send(200,matching);
  }
  if(req.method==='DELETE'){matching.forEach(row=>map.delete(row[key]));return send(204);}
  return send(200,matching);
 });
 await new Promise(r=>backend.listen(0,'127.0.0.1',r));
 const folder=mkdtempSync(path.join(tmpdir(),'touchline-cloud-')),base=25400,origin='http://localhost:'+base,children=new Map();let logs='';
 const env={...process.env,NODE_ENV:'test',AUTH_PROVIDER:'google',STORAGE_BACKEND:'supabase',SUPABASE_URL:'https://test.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_test_only',SERVICE_KEY:'test-service-key-at-least-32-characters',APP_ORIGIN:origin,PORT:String(base),PLAYER_PORT:String(base+1),SCOUTING_PORT:String(base+2),INVITATION_PORT:String(base+3),NOTIFICATION_PORT:String(base+4),DATA_DIR:folder,MOCK_SUPABASE_URL:'http://127.0.0.1:'+backend.address().port};
 function start(name){const c=spawn(process.execPath,['--import',pathToFileURL(path.resolve('test/helpers/cloud-fetch.mjs')).href,`services/${name}.mjs`],{env,stdio:'pipe'});c.stderr.on('data',x=>logs+=x);children.set(name,c);}
 async function stop(name){const c=children.get(name);if(c?.exitCode===null&&c.signalCode===null)await new Promise(r=>{c.once('exit',r);c.kill();});}
 t.after(async()=>{for(const name of children.keys())await stop(name);await new Promise(r=>backend.close(r));rmSync(folder,{recursive:true,force:true});});
 async function api(route,method='GET',body,cookie,extra={}){const r=await fetch('http://127.0.0.1:'+base+'/api'+route,{method,headers:{'Content-Type':'application/json',Origin:origin,...(cookie?{cookie}:{}),...extra},body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'});return {status:r.status,value:r.status===303?null:await r.json(),headers:r.headers};}
 async function ready(){for(let n=0;n<80;n++){try{if((await api('/players')).status===200)return;}catch{}await delay(100);}assert.fail(logs);}
 const identity={id:randomUUID(),email_confirmed_at:new Date().toISOString(),identities:[{provider:'google'}],user_metadata:{full_name:'Test Player'}};
 async function begin(role,person=identity){const started=await api('/auth/google/start','POST',{role});assert.equal(started.status,200);const url=new URL(started.value.url);assert.equal(url.searchParams.get('code_challenge_method'),'s256');assert.equal(url.searchParams.get('provider'),'google');const code=randomUUID();codes.set(code,{challenge:url.searchParams.get('code_challenge'),identity:person});return {code,cookie:started.headers.get('set-cookie').split(';')[0]};}
 async function login(role,person=identity){const flow=await begin(role,person);const result=await api('/auth/google/callback?code='+flow.code,'GET',undefined,flow.cookie);assert.equal(result.status,303);assert.equal(result.headers.get('location'),'/?signed_in=1');const cookie=result.headers.getSetCookie().find(c=>c.startsWith('touchline=')).split(';')[0];return {cookie,user:(await api('/me','GET',undefined,cookie)).value};}
 ['player','scouting','invitation','notification','gateway'].forEach(start);await ready();
 assert.equal((await api('/auth/google/start','POST',{role:'admin'})).status,400);
 assert.equal((await api('/auth/google/start','POST',{role:'player'},undefined,{Origin:'https://evil.example'})).status,403);
 assert.equal((await api('/login','POST',{email:'anything',password:'anything'})).status,401);
 const flow=await begin('player');assert.equal((await api('/auth/google/callback?code='+flow.code)).headers.get('location'),'/?signin_error=1');
 const altered=flow.cookie.slice(0,-8)+'XXXXXXXX';assert.equal((await api('/auth/google/callback?code='+flow.code,'GET',undefined,altered)).headers.get('location'),'/?signin_error=1');
 const player=await login('player'),scout=await login('scout',{...identity,id:randomUUID(),user_metadata:{full_name:'Test Scout'}});
 assert.equal(player.user.role,'player');assert.equal((await login('scout')).user.role,'player');
 const id=player.user.playerId;assert.equal((await api('/players/'+id)).status,404);
 const profile={name:'Test Player',age:22,town:'Pretoria',province:'Gauteng',position:'Winger',foot:'Right',team:'Independent',bio:'I play on the wing.',strengths:'Passing',availability:'Open to trials',video:'',published:true};
 assert.equal((await api('/players/'+id,'PATCH',profile,scout.cookie)).status,403);
 assert.equal((await api('/players/'+id,'PATCH',profile,player.cookie)).status,200);
 assert.equal((await api('/watchlist/'+id,'PUT',{note:'Private note'},scout.cookie)).status,200);
 const invitation=await api('/invitations','POST',{playerId:id,date:new Date(Date.now()+86400000).toISOString(),venue:'Training ground',message:'Bring boots.'},scout.cookie);assert.equal(invitation.status,200);
 assert.equal((await api('/invitations/'+invitation.value.id,'PATCH',{status:'accepted'},player.cookie)).status,200);
 conflict=true;assert.equal((await api('/players/'+id,'PATCH',{...profile,bio:'Should not save'},player.cookie)).status,409);
 assert.equal((await api('/players/'+id)).value.bio,profile.bio);
 unavailable=true;assert.equal((await api('/players')).status,503);unavailable=false;
 for(const name of children.keys())await stop(name);
 assert.equal(readdirSync(folder).filter(n=>n.endsWith('.sqlite')).length,0,'Cloud mode must not write local databases');
 ['player','scouting','invitation','notification','gateway'].forEach(start);await ready();
 assert.equal((await api('/me','GET',undefined,player.cookie)).value.id,player.user.id);
 assert.equal((await api('/players/'+id)).value.bio,profile.bio);
 assert.equal((await api('/watchlist','GET',undefined,scout.cookie)).value[0].note,'Private note');
 assert.equal((await api('/invitations','GET',undefined,player.cookie)).value[0].status,'accepted');
 // Uncommitted in-memory mutations from an outage or conflict must not leak on later reads.
 assert.equal((await api('/logout','POST',{},scout.cookie)).status,200);
 assert.equal((await api('/me','GET',undefined,scout.cookie)).value,null);
 const session=[...sessions.values()].find(s=>s.subject===identity.id);session.expires_at='2000-01-01T00:00:00.000Z';
 // There may be a second valid player session, but the original cookie is expired.
 const cookieHash=createHash('sha256').update(player.cookie.split('=')[1]).digest('hex');sessions.get(cookieHash).expires_at='2000-01-01T00:00:00.000Z';
 assert.equal((await api('/me','GET',undefined,player.cookie)).value,null);
});
