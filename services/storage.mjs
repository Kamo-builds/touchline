import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';import path from 'node:path';
export const dataDir=path.resolve(process.env.DATA_DIR||'data');
fs.mkdirSync(dataDir,{recursive:true,mode:0o700});
export function database(name){const file=path.join(dataDir,name+'.sqlite');const sql=new DatabaseSync(file);sql.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');try{fs.chmodSync(file,0o600);}catch{}return sql;}
export function transaction(sql,fn){sql.exec('BEGIN IMMEDIATE');try{const v=fn();sql.exec('COMMIT');return v;}catch(e){sql.exec('ROLLBACK');throw e;}}
export function legacy(name,fallback){const p=path.join(dataDir,name+'.json');return fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):structuredClone(fallback);}
