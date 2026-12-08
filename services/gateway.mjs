import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {body,json,fail,call,ports} from './common.mjs';const google=process.env.AUTH_PROVIDER==='google';
const auth=await import(google?'./google-auth.mjs':'./auth.mjs');
const root=path.resolve('dist'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.zip':'application/zip'};
const actions=google?{}:{'/register':auth.register,'/forgot-password':b=>auth.recover(b,'reset'),'/resend-verification':b=>auth.recover(b,'verify'),'/verify-email':b=>auth.consume(b,'verify'),'/reset-password':b=>auth.consume(b,'reset')};
http.createServer(async(req,res)=>{try{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https://www.youtube-nocookie.com; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");if(auth.production)res.setHeader('Strict-Transport-Security','max-age=31536000');
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/runtime.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});res.end('window.TOUCHLINE_LIVE=true;window.TOUCHLINE_GOOGLE='+JSON.stringify(google)+';');return;}
 if(url.pathname==='/health'){await Promise.all(Object.values(ports).map(port=>call(port,'/health')));json(res,200,{ok:true});return;}
 if(!url.pathname.startsWith('/api/')){if(!['GET','HEAD'].includes(req.method))fail(405,'Method not allowed');const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root+path.sep))fail(403,'Forbidden');if(!fs.existsSync(file)||!fs.statSync(file).isFile())fail(404,'File not found');res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);return;}
 if(google&&url.pathname==='/api/auth/google/callback'&&req.method==='GET'){
  res.setHeader('Cache-Control','no-store');
  try{const flow=req.headers.cookie?.match(/(?:^|;\s*)touchline_oauth=([^;]+)/)?.[1];
   const result=await auth.complete(url.searchParams.get('code'),flow);
   try{if(result.user.role==='player')await call(ports.player,'/provision',{method:'POST',user:result.user});}catch(e){await auth.logout(result.token);throw e;}
   res.setHeader('Set-Cookie',[auth.cookie(result.token),auth.flowCookie()]);res.writeHead(303,{Location:'/?signed_in=1'});res.end();
  }catch{res.setHeader('Set-Cookie',auth.flowCookie());res.writeHead(303,{Location:'/?signin_error=1'});res.end();}return;
 }
 const route=url.pathname.slice(4),write=!['GET','HEAD'].includes(req.method);
 if(write){if(req.headers.origin!==auth.appOrigin)fail(403,'Request origin rejected');if(!req.headers['content-type']?.startsWith('application/json'))fail(415,'Use application/json');}
 if(google&&route==='/auth/google/start'&&req.method==='POST'){const result=auth.begin((await body(req)).role);res.setHeader('Set-Cookie',result.cookie);json(res,200,{url:result.url});return;}
 const token=req.headers.cookie?.match(/(?:^|;\s*)touchline=([^;]+)/)?.[1];
 if(!google&&(actions[route]||route==='/login')&&req.method==='POST'){auth.limit('ip:'+req.socket.remoteAddress,60);const b=await body(req);if(actions[route]){json(res,200,await actions[route](b));return;}const result=await auth.login(b);if(result.user.role==='player'){try{await call(ports.player,'/provision',{method:'POST',user:result.user});}catch(e){await auth.logout(result.token);throw e;}}res.setHeader('Set-Cookie',auth.cookie(result.token));json(res,200,result.user);return;}
 const user=await auth.current(token);
 if(route==='/logout'&&req.method==='POST'){await auth.logout(token);res.setHeader('Set-Cookie',auth.cookie());json(res,200,{ok:true});return;}
 if(route==='/me'&&req.method==='GET'){json(res,200,user);return;}
 if(write&&!user)fail(401,'Sign in first');
 const target=/^\/players(?:\/[^/]+)?$/.test(route)?ports.player:/^\/watchlist(?:\/[^/]+)?$/.test(route)?ports.scouting:/^\/invitations(?:\/[^/]+)?$/.test(route)?ports.invitation:route==='/notifications'?ports.notification:null;
 if(!target)fail(404,'Unknown API route');if(target!==ports.player&&!user)fail(401,'Sign in first');json(res,200,await call(target,route,{method:req.method,user,data:['POST','PUT','PATCH'].includes(req.method)?await body(req):undefined}));
 }catch(e){json(res,e.status||503,{error:e.status?e.message:'A service is unavailable. Please try again shortly.'});}
}).listen(Number(process.env.PORT||4100),process.env.HOST||'127.0.0.1',()=>console.log('Touchline: '+auth.appOrigin));
