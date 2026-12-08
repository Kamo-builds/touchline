import test from 'node:test';
import assert from 'node:assert/strict';
import {profileReadiness, selectInvitations, displayDate} from '../dist/workspace.js';
test('profile readiness allows a private draft but identifies missing publishing essentials',()=>{
 const blank={name:'Thabo',age:18,town:' ',team:'',bio:'',strengths:''};
 assert.deepEqual(profileReadiness(blank).missing,['Your town','Your team','About you','Your strengths']);
 assert.equal(profileReadiness({...blank,town:'Soweto',team:'Independent',bio:'Midfielder',strengths:'Passing'}).complete,6);
 assert.ok(profileReadiness({...blank,age:17}).missing.includes('An age between 18 and 65'));
});
test('invitation filters combine search and status without mutating stored records',()=>{
 const items=[{id:1,playerName:'Thabo',scoutName:'Alex',venue:'West ground',status:'pending',date:'2030-01-02',createdAt:'2029-01-01'},
 {id:2,playerName:'Lebo',scoutName:'Alex',venue:'East ground',status:'accepted',date:'2030-01-03',createdAt:'2029-01-02'},
 {id:3,playerName:'Thabo',scoutName:'Alex',venue:'West ground',status:'declined',date:'2030-01-04',createdAt:'2029-01-03'}];
 const before=structuredClone(items),now=Date.parse('2030-01-01');
 assert.deepEqual(selectInvitations(items,{status:'upcoming'},now).map(i=>i.id),[1,2]);
 assert.deepEqual(selectInvitations(items,{status:'accepted',search:' EAST '},now).map(i=>i.id),[2]);
 assert.deepEqual(selectInvitations(items,{status:'past'},Date.parse('2030-01-03')).map(i=>i.id),[1,2]);
 assert.deepEqual(selectInvitations(items,{sort:'recent'},now).map(i=>i.id),[3,2,1]);
 assert.deepEqual(items,before);
});
test('missing date is presented without crashing a screen',()=>assert.equal(displayDate('not a date'),'Date unavailable'));
