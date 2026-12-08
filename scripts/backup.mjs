import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import path from 'node:path';
try{process.loadEnvFile('.env');}catch(e){if(e.code!=='ENOENT')throw e;}
if(process.env.STORAGE_BACKEND==='supabase'){
 const {request}=await import('../services/cloud.mjs');
 const result={createdAt:new Date().toISOString(),note:'Application data only; excludes Supabase Auth identities and active sessions.'};
 for(const [table,key] of [['touchline_state','name'],['touchline_accounts','subject']]){
  const rows=[];for(let offset=0;;offset+=1000){const page=await request(`/rest/v1/${table}?select=*&order=${key}&limit=1000&offset=${offset}`);rows.push(...page);if(page.length<1000)break;}result[table]=rows;
 }
 const dest=path.resolve('backups',new Date().toISOString().replace(/[:.]/g,'-'));
 fs.mkdirSync(dest,{recursive:true,mode:0o700});fs.writeFileSync(path.join(dest,'touchline-cloud.json'),JSON.stringify(result,null,2),{mode:0o600});
 console.log('Application snapshot saved to '+dest+'. Pause app writes for a coordinated snapshot. This excludes Supabase Auth identities.');process.exit(0);
}
const source=path.resolve(process.env.DATA_DIR||'data'),dest=path.resolve('backups',new Date().toISOString().replace(/[:.]/g,'-'));
fs.mkdirSync(dest,{recursive:true,mode:0o700});
for(const name of fs.readdirSync(source).filter(n=>n.endsWith('.sqlite'))){const db=new DatabaseSync(path.join(source,name));db.prepare('VACUUM INTO ?').run(path.join(dest,name));db.close();}
console.log('Database snapshots saved to '+dest+'. Stop all services for a coordinated backup across services.');
