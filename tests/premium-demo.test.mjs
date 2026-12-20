import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const source=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');

function setup(){
 const elements=new Map(),timers=new Map(),calls={read:[],write:[],fetch:0}, listeners={};
 let next=1;
 const context=createContext({
  document:{querySelector(key){if(!elements.has(key))elements.set(key,{classList:{add(){},remove(){}},addEventListener(e,cb){listeners[key+e]=cb},showModal(){this.open=true},close(){this.open=false}});return elements.get(key)},querySelectorAll:()=>[]},
  window:{addEventListener(){},scrollTo(){}},location:{hash:'#premium'},history:{replaceState(){}},
  localStorage:{getItem(k){calls.read.push(k);return JSON.stringify({name:'Test',goal:'Endurance',level:'Débutant',target:3,history:[{name:'Test',minutes:12,at:'2026-12-20'}]})},setItem(...a){calls.write.push(a)}},
  fetch(){calls.fetch++;throw Error('Network forbidden')},
  setTimeout(fn){const id=next++;timers.set(id,fn);return id},clearTimeout(id){timers.delete(id)},Response,AbortController,TextEncoder
 });
 const run=s=>runInContext(s,context);run(source);
 return {run,elements, calls,listeners,tick(){const fns=[...timers.values()];timers.clear();fns.forEach(fn=>fn())}};
}
test('nouvelle navigation : toutes les anciennes pages et Premium sont accessibles',()=>{
 const b=setup();
 for (const id of ['accueil','entrainements','coach','progression','premium','profil']){b.run(`show('${id}')`);assert.equal(b.run('current'),id);assert.ok(b.elements.get('#view').innerHTML)}
 assert.deepEqual(b.calls.read,['coach-ai-v1']);assert.equal(b.calls.write.length,0);
});
test('refuser, annuler ou réclamer trop tôt ne donne aucun point',()=>{
 const b=setup();b.run("openDemoAd();closeDemoAd();openDemoAd();startDemoAd();");assert.equal(b.run('claimDemoReward()'),false);
 b.run('closeDemoAd()');b.tick();assert.equal(b.run('premiumDemo.points'),0);
 assert.equal(b.calls.fetch,0);
});
test('récompense unique, limite journalière, échange, planning, aucune écriture du profil',()=>{
 const b=setup();
 assert.equal(b.run('redeemPremiumDemo()'),false);
 for(let i=0;i<5;i++){
  b.run('openDemoAd();startDemoAd()');b.tick();assert.equal(b.run('claimDemoReward()'),true);
  assert.equal(b.run('claimDemoReward()'),false);
 }
 assert.equal(b.run('premiumDemo.points'),50);assert.equal(b.run('premiumDemo.ads'),5);
 b.run('openDemoAd()');assert.equal(b.run('adDemoPhase'),'idle');
 assert.equal(b.run('redeemPremiumDemo()'),true);assert.equal(b.run('premiumDemo.points'),0);assert.equal(b.run('premiumActive()'),true);
 assert.equal(b.run('redeemPremiumDemo()'),false);
 b.run("setPremiumDay(0,'cardio')");assert.equal(b.run('premiumDemo.plan[0]'),'cardio');
 b.run("premiumDemo.expires=0;setPremiumDay(0,'mob')");assert.equal(b.run('premiumDemo.plan[0]'),'cardio');
 b.run("premiumDemo.day='yesterday';syncRewardDay()");assert.equal(b.run('premiumDemo.ads'),0);
 assert.equal(b.run('state.history.length'),1);assert.equal(b.calls.write.length,0);assert.equal(b.calls.fetch,0);
});
