import {cloud,cloudStore,stateOperation} from './cloud.mjs';
import {database,legacy} from './storage.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
export const uid=()=>randomUUID();
export async function db(name, initial){
 if(cloud)return cloudStore(name,initial);
 const sql=database(name);sql.exec('CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL CHECK(json_valid(value))); PRAGMA user_version=1;');
 if(!sql.prepare('SELECT id FROM state WHERE id=1').get())sql.prepare('INSERT INTO state VALUES (1,?)').run(JSON.stringify(legacy(name,initial)));
 let value=JSON.parse(sql.prepare('SELECT value FROM state WHERE id=1').get().value);
 return {get:()=>value,save(v=value){sql.prepare('UPDATE state SET value=? WHERE id=1').run(JSON.stringify(v));value=v;return v;}};
}
export function fail(status,message){throw Object.assign(new Error(message),{status});}
export async function body(req){let raw='';for await(const c of req){raw+=c;if(raw.length>100000)fail(413,'Request too large');}try{return JSON.parse(raw||'{}');}catch{fail(400,'Invalid JSON');}}
export function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
export function text(v,label,max=500){if(typeof v!=='string'||!v.trim()||v.length>max)fail(400,`${label} is required (maximum ${max} characters)`);return v.trim();}
export function role(user,r){if(user?.role!==r)fail(403,`${r} access required`);}
export function serve(port,handler){return http.createServer(async(req,res)=>{try{
 if(!process.env.SERVICE_KEY||req.headers['x-service-key']!==process.env.SERVICE_KEY)fail(401,'Service authentication required');
 if(req.method==='GET'&&req.url==='/health'){json(res,200,{ok:true});return;}
 const user=req.headers['x-user']?JSON.parse(req.headers['x-user']):null;
 json(res,200,await stateOperation(()=>handler(req,new URL(req.url,'http://localhost'),user))??{});
 }catch(e){json(res,e.status||500,{error:e.status?e.message:'Service error'});}}).listen(port,process.env.SERVICE_HOST||'127.0.0.1',()=>console.log(`Service listening on ${port}`));}
export async function call(port,route,{method='GET',data,user}={}){const r=await fetch(`${serviceUrl(port)}${route}`,{method,headers:{'Content-Type':'application/json','x-service-key':process.env.SERVICE_KEY,...(user?{'x-user':JSON.stringify(user)}:{})},body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(cloud?25000:3000)});const v=await r.json();if(!r.ok)fail(r.status,v.error);return v;}
export const ports={player:Number(process.env.PLAYER_PORT||4101),scouting:Number(process.env.SCOUTING_PORT||4102),invitation:Number(process.env.INVITATION_PORT||4103),notification:Number(process.env.NOTIFICATION_PORT||4104)};

function serviceUrl(port){const name=Object.keys(ports).find(k=>ports[k]===port);return process.env[name?.toUpperCase()+'_URL']||`http://127.0.0.1:${port}`;}
