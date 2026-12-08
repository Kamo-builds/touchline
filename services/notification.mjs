import {db,serve,body,fail,uid,ports} from './common.mjs';
const data=await db('notifications',[]);
serve(ports.notification,async(req,url,user)=>{
 if(req.method==='POST'&&url.pathname==='/events'){const e=await body(req);if(!e.id||!e.recipientId)fail(400,'Invalid event');if(!data.get().some(x=>x.eventId===e.id)){data.get().push({id:uid(),eventId:e.id,userId:e.recipientId,message:e.message,createdAt:e.createdAt,read:false});await data.save();}return {ok:true};}
 if(!user)fail(401,'Sign in first');
 if(req.method==='GET')return data.get().filter(x=>x.userId===user.id).reverse();
 if(req.method==='PATCH'){data.get().filter(x=>x.userId===user.id).forEach(x=>x.read=true);await data.save();return {ok:true};}fail(405,'Method not allowed');
});
