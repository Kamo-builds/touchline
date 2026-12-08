// Server-only Supabase access. No database credentials are sent to the browser.
export const cloud=process.env.STORAGE_BACKEND==='supabase';
export function config(){
 const url=new URL(process.env.SUPABASE_URL||'https://invalid.local');
 if(url.protocol!=='https:'||!url.hostname.endsWith('.supabase.co')||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Set SUPABASE_URL to your Supabase project URL.');
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!key)throw Error('Set SUPABASE_SERVICE_ROLE_KEY on the server.');
 return {url:url.origin,key};
}
export async function request(route,{method='GET',data,prefer,authToken}={}){
 const {url,key}=config();
 const headers={apikey:key,'Content-Type':'application/json'};
 // Legacy service_role JWTs need Authorization; new secret keys use apikey.
 if(authToken)headers.Authorization='Bearer '+authToken;
 else if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 if(prefer)headers.Prefer=prefer;
 let response;
 try{response=await fetch(url+route,{method,headers,body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(8000)});}catch{throw Object.assign(Error('The online database is unavailable. Please try again.'),{status:503});}
 if(!response.ok)throw Object.assign(Error('The online service could not complete this request.'),{status:response.status===409?409:503});
 return response.status===204?null:JSON.parse((await response.text())||'null');
}
const stores=[];
let queue=Promise.resolve();
export function stateOperation(fn){
 if(!cloud)return fn();
 const job=queue.then(async()=>{for(const store of stores)await store.reload();return fn();});
 queue=job.catch(()=>{});return job;
}
export async function cloudStore(name,initial){
 await request('/rest/v1/touchline_state?on_conflict=name',{method:'POST',data:{name,value:initial},prefer:'resolution=ignore-duplicates,return=minimal'});
 let value,revision;
 const store={get:()=>value,async reload(){const rows=await request('/rest/v1/touchline_state?name=eq.'+encodeURIComponent(name)+'&select=value,revision');if(rows.length!==1)throw Error('Missing state: '+name);({value,revision}=rows[0]);},async save(next=value){
  const rows=await request('/rest/v1/touchline_state?name=eq.'+encodeURIComponent(name)+'&revision=eq.'+revision,{method:'PATCH',data:{value:next,revision:revision+1},prefer:'return=representation'});
  if(rows.length!==1){await store.reload();throw Object.assign(Error('This information changed in another request. Refresh and try again.'),{status:409});}
  ({value,revision}=rows[0]);return value;
 }};
 await store.reload();stores.push(store);return store;
}
