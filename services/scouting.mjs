import {db,serve,body,role,fail,call,ports} from './common.mjs';
const data=await db('watchlists',[]);
serve(ports.scouting,async(req,url,user)=>{role(user,'scout');
 if(req.method==='GET')return data.get().filter(x=>x.scoutId===user.id);
 const id=url.pathname.split('/')[2];await call(ports.player,'/players/'+encodeURIComponent(id));
 if(req.method==='PUT'){const b=await body(req);if(typeof b.note!=='string'||b.note.length>2000)fail(400,'Note must be at most 2000 characters');let row=data.get().find(x=>x.scoutId===user.id&&x.playerId===id);if(!row){row={scoutId:user.id,playerId:id,note:''};data.get().push(row);}row.note=b.note;await data.save();return row;}
 if(req.method==='DELETE'){await data.save(data.get().filter(x=>!(x.scoutId===user.id&&x.playerId===id)));return {ok:true};}fail(405,'Method not allowed');
});
