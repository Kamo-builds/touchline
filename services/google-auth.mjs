import {randomBytes,createHash,createCipheriv,createDecipheriv} from 'node:crypto';
import {config,request} from './cloud.mjs';
export const production=process.env.NODE_ENV==='production';
export const appOrigin=process.env.APP_ORIGIN||'http://localhost:4100';
const origin=new URL(appOrigin);
if(origin.origin!==appOrigin||(production&&origin.protocol!=='https:'))throw Error('APP_ORIGIN must be the exact HTTPS website origin in production.');
if(process.env.STORAGE_BACKEND!=='supabase')throw Error('Google sign-in requires STORAGE_BACKEND=supabase.');
if((process.env.SERVICE_KEY||'').length<32)throw Error('SERVICE_KEY must contain at least 32 random characters.');
config();
const encryptionKey=createHash('sha256').update('oauth:'+process.env.SERVICE_KEY).digest();
const hash=t=>createHash('sha256').update(t).digest('hex');
const random=()=>randomBytes(32).toString('base64url');
const validToken=t=>typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t);
function seal(value){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',encryptionKey,iv),encrypted=Buffer.concat([cipher.update(JSON.stringify(value)),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64url');}
function unseal(value){try{const b=Buffer.from(value||'','base64url');const decipher=createDecipheriv('aes-256-gcm',encryptionKey,b.subarray(0,12));decipher.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([decipher.update(b.subarray(28)),decipher.final()]));}catch{throw Object.assign(Error('Sign-in expired. Please start again.'),{status:400});}}
export const cookie=(token='')=>`touchline=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${token?28800:0}${production?'; Secure':''}`;
export const flowCookie=(value='')=>`touchline_oauth=${value}; HttpOnly; SameSite=Lax; Path=/api/auth/google; Max-Age=${value?600:0}${production?'; Secure':''}`;
export function begin(role){
 if(!['player','scout'].includes(role))throw Object.assign(Error('Choose player or scout.'),{status:400});
 const verifier=random(),flow=seal({verifier,role,expires:Date.now()+600000});
 const url=new URL(config().url+'/auth/v1/authorize');
 url.search=new URLSearchParams({provider:'google',redirect_to:appOrigin+'/api/auth/google/callback',code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'s256',prompt:'select_account'}).toString();
 return {url:url.href,cookie:flowCookie(flow)};
}
export async function complete(code,flow){
 const pending=unseal(flow);
 if(pending.expires<Date.now()||!validToken(pending.verifier)||!['player','scout'].includes(pending.role)||typeof code!=='string'||!code||code.length>2048)throw Object.assign(Error('Sign-in expired. Please start again.'),{status:400});
 const session=await request('/auth/v1/token?grant_type=pkce',{method:'POST',data:{auth_code:code,code_verifier:pending.verifier}});
 if(!session?.access_token)throw Error('Sign-in could not be verified.');
 const identity=await request('/auth/v1/user',{authToken:session.access_token});
 if(!/^[0-9a-f-]{36}$/i.test(identity?.id||'')||!identity.email_confirmed_at||!identity.identities?.some(i=>i.provider==='google'))throw Error('A verified Google account is required.');
 const subject=identity.id,role=pending.role,playerId='p-'+subject;
 const name=String(identity.user_metadata?.full_name||identity.user_metadata?.name||'Touchline member').trim().slice(0,150)||'Touchline member';
 const value={id:role==='player'?'player-'+playerId:'scout-'+subject,name,role,...(role==='player'?{playerId}:{})};
 // Ignore duplicates: an existing account's role cannot be changed by the browser.
 await request('/rest/v1/touchline_accounts?on_conflict=subject',{method:'POST',data:{subject,value},prefer:'resolution=ignore-duplicates,return=minimal'});
 const rows=await request('/rest/v1/touchline_accounts?subject=eq.'+subject+'&select=value');
 if(rows.length!==1)throw Error('Account could not be loaded.');
 const token=random();
 await request('/rest/v1/touchline_sessions',{method:'POST',data:{token_hash:hash(token),subject,expires_at:new Date(Date.now()+28800000).toISOString()},prefer:'return=minimal'});
 // Best-effort housekeeping; expired sessions are always rejected on reads.
 request('/rest/v1/touchline_sessions?expires_at=lt.'+encodeURIComponent(new Date().toISOString()),{method:'DELETE'}).catch(()=>{});
 return {token,user:rows[0].value};
}
export async function current(token){
 if(!validToken(token))return null;
 const rows=await request('/rest/v1/touchline_sessions?token_hash=eq.'+hash(token)+'&expires_at=gt.'+encodeURIComponent(new Date().toISOString())+'&select=subject');
 if(!rows.length)return null;
 const users=await request('/rest/v1/touchline_accounts?subject=eq.'+rows[0].subject+'&select=value');
 return users[0]?.value||null;
}
export async function logout(token){if(validToken(token))await request('/rest/v1/touchline_sessions?token_hash=eq.'+hash(token),{method:'DELETE'});}
