// Optional DOM check; does not exercise Google's live consent screen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {JSDOM}=await import(process.env.JSDOM_MODULE||'jsdom');
const dom=new JSDOM(fs.readFileSync('dist/index.html','utf8'),{url:'https://touchline.example/?signin_error=1',runScripts:'outside-only'});
const w=dom.window;let submitted;
try{
 w.TOUCHLINE_LIVE=true;w.TOUCHLINE_GOOGLE=true;w.structuredClone=structuredClone;w.AbortSignal=AbortSignal;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 w.fetch=async(url,options={})=>{
  if(url==='/api/auth/google/start'){submitted=JSON.parse(options.body);return new Response(JSON.stringify({error:'Try again shortly.'}),{status:503});}
  if(url==='/api/me')return new Response('null');
  const data=url==='/api/players'?JSON.parse(fs.readFileSync('dist/seed.json')):JSON.parse(fs.readFileSync('dist'+url));
  return new Response(JSON.stringify(data));
 };
 const source=['dist/workspace.js','dist/kits.js','dist/app.js'].map(p=>fs.readFileSync(p,'utf8').replace(/^import .*;\n/gm,'').replace(/export /g,'')).join('\n');
 w.eval(source);
 for(let i=0;i<100&&!w.document.querySelector('#google-form');i++)await new Promise(r=>setTimeout(r,20));
 const form=w.document.querySelector('#google-form');assert.ok(form);
 assert.equal(w.document.querySelector('input[type=password]'),null);
 assert.match(w.document.querySelector('#auth-error').textContent,/did not finish/);
 assert.equal(w.location.search,'');
 form.querySelector('select').value='scout';const button=form.querySelector('button');
 await form.onsubmit({preventDefault(){},target:form,submitter:button});
 assert.equal(submitted.role,'scout');assert.equal(button.disabled,false);
 assert.equal(w.document.querySelector('#auth-error').textContent,'Try again shortly.');
 console.log('PASS: Google-only form, workspace submission, callback failure message and retry state.');
}finally{w.close();}
