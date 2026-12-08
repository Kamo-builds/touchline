import fs from 'node:fs';
import {db,serve,body,role,text,fail,ports} from './common.mjs';
const seed=JSON.parse(fs.readFileSync(new URL('../dist/seed.json',import.meta.url)));
const previous=JSON.parse(fs.readFileSync(new URL('../dist/previous-seed.json',import.meta.url)));
const data=await db('players',seed),version=await db('player-schema',{revision:1});
if(version.get().revision<2){await data.save(seed.map(p=>{const saved=data.get().find(x=>x.id===p.id),old=previous.find(x=>x.id===p.id);if(!saved||!old)return saved||p;const edits=Object.fromEntries(Object.entries(saved).filter(([k,v])=>k!=='id'&&JSON.stringify(v)!==JSON.stringify(old[k])));return {...p,...edits};}).concat(data.get().filter(p=>!seed.some(s=>s.id===p.id))));await version.save({revision:2});}
serve(ports.player,async(req,url,user)=>{
 if(req.method==='POST'&&url.pathname==='/provision'){role(user,'player');let p=data.get().find(p=>p.id===user.playerId);if(!p){p={id:user.playerId,name:user.name,age:18,position:'Midfielder',role:'Midfielder',town:'',province:'Gauteng',foot:'Right',team:'Independent',bio:'',strengths:'',availability:'Not currently available',number:'00',video:'',published:false};data.get().push(p);await data.save();}return p;}
 if(req.method==='GET'&&url.pathname==='/players')return data.get().filter(p=>p.published!==false||p.id===user?.playerId);
 const id=url.pathname.split('/')[2],p=data.get().find(p=>p.id===id);if(!p)fail(404,'Player not found');
 if(req.method==='GET'){if(p.published===false&&p.id!==user?.playerId)fail(404,'Player not found');return p;}
 if(req.method==='PATCH'){role(user,'player');if(user.playerId!==id)fail(403,'You can edit only your own profile');const b=await body(req),next={...p};
 if(b.published!==undefined&&typeof b.published!=='boolean')fail(400,'Choose a valid profile visibility');
 const publishing=b.published!==false;
 for(const key of ['name','town','team','bio','strengths']){
  const max=key==='bio'?800:150;
  if(publishing||key==='name')next[key]=text(b[key],key,max);
  else{if(typeof b[key]!=='string'||b[key].length>max)fail(400,`${key} must be text (maximum ${max} characters)`);next[key]=b[key].trim();}
 }
 if(!['Winger','Midfielder','Striker','Defender','Goalkeeper'].includes(b.position)||!['Left','Right','Both'].includes(b.foot))fail(400,'Choose a valid position and preferred foot');
 if(!Number.isInteger(Number(b.age))||Number(b.age)<18||Number(b.age)>65)fail(400,'This demo supports players aged 18–65');
 let video='';if(b.video){let u;try{u=new URL(b.video);}catch{fail(400,'Enter a valid YouTube URL');}const vid=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v');if(u.protocol!=='https:'||!['www.youtube.com','youtube.com','youtu.be'].includes(u.hostname)||! /^[\w-]{11}$/.test(vid||''))fail(400,'Use a valid HTTPS YouTube video link');video=u.href;}
 if(b.availability&&!['Open to trials','Weekend trials','Not currently available'].includes(b.availability))fail(400,'Choose valid trial availability');
 if(!['Eastern Cape','Free State','Gauteng','KwaZulu-Natal','Limpopo','Mpumalanga','North West','Northern Cape','Western Cape'].includes(b.province))fail(400,'Choose a valid province');
 Object.assign(next,{age:Number(b.age),position:b.position,foot:b.foot,video,province:b.province,published:publishing});if(b.position!==p.position)next.role=b.position;if(b.availability)next.availability=b.availability;Object.assign(p,next);await data.save();return p;
 }fail(405,'Method not allowed');
});
