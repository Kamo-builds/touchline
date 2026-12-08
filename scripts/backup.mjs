import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import path from 'node:path';
try{process.loadEnvFile('.env');}catch(e){if(e.code!=='ENOENT')throw e;}
const source=path.resolve(process.env.DATA_DIR||'data'),dest=path.resolve('backups',new Date().toISOString().replace(/[:.]/g,'-'));
fs.mkdirSync(dest,{recursive:true,mode:0o700});
for(const name of fs.readdirSync(source).filter(n=>n.endsWith('.sqlite'))){const db=new DatabaseSync(path.join(source,name));db.prepare('VACUUM INTO ?').run(path.join(dest,name));db.close();}
console.log('Database snapshots saved to '+dest+'. Stop all services for a coordinated backup across services.');
