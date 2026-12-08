import {stateOperation} from './cloud.mjs';
import {db,serve,body,role,text,fail,uid,call,ports} from './common.mjs';
const data=await db('invitations',{items:[],outbox:[]});
function event(row){data.get().outbox.push({id:uid(),invitationId:row.id,recipientId:row.status==='pending'?'player-'+row.playerId:row.scoutId,message:row.status==='pending'?`New trial invitation from ${row.scoutName} at ${row.venue}`:`${row.playerName} ${row.status} your trial invitation`,createdAt:new Date().toISOString()});}
let sending=false;async function flush(){if(sending)return;sending=true;try{for(const e of [...data.get().outbox]){await call(ports.notification,'/events',{method:'POST',data:e});data.get().outbox=data.get().outbox.filter(x=>x.id!==e.id);await data.save();}}catch{}finally{sending=false;}}
setInterval(()=>stateOperation(flush).catch(()=>{}),process.env.STORAGE_BACKEND==='supabase'?30000:1000).unref();
serve(ports.invitation,async(req,url,user)=>{
 if(!user)fail(401,'Sign in first');
 if(req.method==='GET')return data.get().items.filter(x=>user.role==='scout'?x.scoutId===user.id:x.playerId===user.playerId);
 if(req.method==='POST'){role(user,'scout');const b=await body(req),p=await call(ports.player,'/players/'+encodeURIComponent(b.playerId));
 if(/^p\d+$/.test(p.id))fail(400,'This is a sample profile. Choose a registered player to send an invitation.');
 const time=Date.parse(b.date);if(!Number.isFinite(time)||time<=Date.now())fail(400,'Choose a future trial date and time');
 const row={id:uid(),playerId:p.id,playerName:p.name,scoutId:user.id,scoutName:user.name,venue:text(b.venue,'Venue',200),message:text(b.message,'Message',1000),date:new Date(time).toISOString(),status:'pending',createdAt:new Date().toISOString()};data.get().items.push(row);event(row);await data.save();return row;}
 if(req.method==='PATCH'){role(user,'player');const row=data.get().items.find(x=>x.id===url.pathname.split('/')[2]);if(!row)fail(404,'Invitation not found');if(row.playerId!==user.playerId)fail(403,'This invitation is not yours');if(row.status!=='pending')fail(409,'This invitation already has a response');if(Date.parse(row.date)<=Date.now())fail(409,'This trial date has passed. Ask the scout for a new invitation.');const b=await body(req);if(!['accepted','declined'].includes(b.status))fail(400,'Choose accepted or declined');row.status=b.status;event(row);await data.save();return row;}fail(405,'Method not allowed');
});
