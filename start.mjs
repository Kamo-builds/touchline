import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';import {randomBytes} from 'node:crypto';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
try{process.loadEnvFile('.env');}catch(e){if(e.code!=='ENOENT')throw e;}
if(Number(process.versions.node.split('.')[0])<24){console.error('Please use Node.js 24 or later.');process.exit(1);}
if(process.env.NODE_ENV==='production'&&!process.env.SERVICE_KEY){console.error('Set SERVICE_KEY in production.');process.exit(1);}
if(process.env.STORAGE_BACKEND==='supabase'&&process.env.AUTH_PROVIDER!=='google'){console.error('Use AUTH_PROVIDER=google with online storage.');process.exit(1);}
const env={...process.env,SERVICE_KEY:process.env.SERVICE_KEY||randomBytes(32).toString('hex')};
const children=['player','scouting','invitation','notification','gateway'].map(name=>spawn(process.execPath,[`services/${name}.mjs`],{env,stdio:'inherit'}));
let stopping=false;function stop(){if(stopping)return;stopping=true;children.forEach(c=>c.kill());}
process.on('SIGINT',stop);process.on('SIGTERM',stop);children.forEach(c=>c.on('exit',code=>{if(code&&!stopping){console.error('A service stopped. Check that ports 4100–4104 are free.');stop();process.exitCode=1;}}));
