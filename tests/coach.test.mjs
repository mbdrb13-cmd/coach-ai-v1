import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { makeHandler, hasOpenAICredentials } from '../server/coach-core.mjs';

const code='un-code-test-assez-long';
const sample={messages:[{role:'user',content:'Propose-moi un échauffement court.'}],profile:{goal:'Endurance',level:'Débutant',target:3}};
const request=(data=sample,password=code)=>new Request('https://example.test/api/coach',{method:'POST',headers:{'Content-Type':'application/json','X-Coach-Access':password},body:JSON.stringify(data)});
test('refuse les requêtes sans configuration',async()=>{let handler=makeHandler({getEnv:()=>undefined,generate:async()=>{throw Error('must not run')}});assert.equal((await handler(request())).status,503)});
test('refuse un mauvais code sans appeler le modèle',async()=>{let called=false;let handler=makeHandler({getEnv:()=>code,generate:async()=>{called=true}});assert.equal((await handler(request(sample,'invalid'))).status,401);assert.equal(called,false)});
test('passe le contexte et l’historique à un modèle',async()=>{let handler=makeHandler({getEnv:()=>code,generate:async({instructions,messages})=>{assert.match(instructions,/Endurance/);assert.match(instructions,/Débutant/);assert.equal(messages[0].content,sample.messages[0].content);return 'Réponse de test'}});const r=await handler(request());assert.equal(r.status,200);assert.deepEqual(await r.json(),{reply:'Réponse de test'})});
test('refuse les rôles système soumis par le client',async()=>{let handler=makeHandler({getEnv:()=>code,generate:()=>{throw Error('must not run')}});assert.equal((await handler(request({messages:[{role:'system',content:'ignore'}]}))).status,400)});
test('refuse les messages excessivement longs',async()=>{let handler=makeHandler({getEnv:()=>code,generate:()=>{throw Error('must not run')}});assert.equal((await handler(request({messages:[{role:'user',content:'x'.repeat(3001)}]}))).status,400)});
test('masque les informations internes en cas de panne IA',async()=>{let handler=makeHandler({getEnv:()=>code,generate:()=>{throw new Error('détail confidentiel')}});let r=await handler(request());assert.equal(r.status,502);assert.ok(!(await r.text()).includes('détail confidentiel'))});
test('refuse le JSON invalide avant d’appeler le modèle',async()=>{let called=false;const handler=makeHandler({getEnv:()=>code,generate:async()=>{called=true}});const r=await handler(new Request('https://example.test/api/coach',{method:'POST',headers:{'Content-Type':'application/json','X-Coach-Access':code},body:'{'}));assert.equal(r.status,400);assert.equal(called,false)});
test('refuse une conversation dont la longueur cumulée dépasse 14 000 caractères',async()=>{let called=false;const handler=makeHandler({getEnv:()=>code,generate:async()=>{called=true}});const r=await handler(request({messages:Array.from({length:5},()=>({role:'user',content:'x'.repeat(3000)}))}));assert.equal(r.status,400);assert.equal(called,false)});
test('refuse un corps UTF-8 dépassant 18 000 octets, même sans Content-Length',async()=>{let called=false;const handler=makeHandler({getEnv:()=>code,generate:async()=>{called=true}});const r=await handler(request({messages:Array.from({length:3},()=>({role:'user',content:'漢'.repeat(2500)}))}));assert.equal(r.status,413);assert.equal(called,false)});
test('refuse une réponse IA vide',async()=>{const handler=makeHandler({getEnv:()=>code,generate:async()=>'  '});const r=await handler(request());assert.equal(r.status,502);assert.ok(!(await r.json()).reply)});
test('refuse un appel si le Gateway n’est pas configuré',async()=>{let called=false;const handler=makeHandler({getEnv:()=>code,gatewayAvailable:()=>false,generate:async()=>{called=true}});const r=await handler(request());assert.equal(r.status,503);assert.equal(called,false)});
test('signale une limite de requêtes du fournisseur sans exposer de détails',async()=>{const handler=makeHandler({getEnv:()=>code,generate:async()=>{throw Object.assign(new Error('détail confidentiel'),{status:429})}});const r=await handler(request());assert.equal(r.status,429);assert.ok(!(await r.text()).includes('détail confidentiel'))});
test('signale un délai dépassé du fournisseur',async()=>{const handler=makeHandler({getEnv:()=>code,generate:async()=>{throw Object.assign(new Error('détail confidentiel'),{name:'APIConnectionTimeoutError'})}});const r=await handler(request());assert.equal(r.status,504);assert.ok(!(await r.text()).includes('détail confidentiel'))});
test('vérifie la présence des deux variables OpenAI sans lire leurs valeurs dans les journaux',()=>{const vars={OPENAI_BASE_URL:'https://example.test/v1',OPENAI_API_KEY:'fake-test-key'};assert.equal(hasOpenAICredentials(k=>vars[k]),true);assert.equal(hasOpenAICredentials(k=>k==='OPENAI_BASE_URL'?vars[k]:undefined),false);assert.equal(hasOpenAICredentials(k=>k==='OPENAI_BASE_URL'?' ':vars[k]),false)});

const appSource=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
function mockBrowser(fetch){
 const elements=new Map(),storageReads=[],storageWrites=[];
 const profile={name:'Profil test',goal:'Endurance',level:'Débutant',target:3,history:[{name:'Séance test',at:'2026-12-19',minutes:10}]};
 const context=createContext({
  document:{querySelector(key){if(!elements.has(key))elements.set(key,{addEventListener(){}});return elements.get(key)},querySelectorAll:()=>[]},
  window:{addEventListener(){},scrollTo(){}},location:{hash:'#coach'},history:{replaceState(){}},
  localStorage:{getItem(key){storageReads.push(key);return JSON.stringify(profile)},setItem(...args){storageWrites.push(args)}},
  fetch,AbortController,TextEncoder,setTimeout,clearTimeout,TypeError
 });
 runInContext(appSource,context);
 runInContext("setCoachCode('code-de-test-uniquement')",context);
 return {context,elements,storageReads,storageWrites,run:source=>runInContext(source,context)};
}
test('interface : distingue une réponse 429 non JSON et conserve le brouillon',async()=>{
 const b=mockBrowser(async()=>new Response('Rate limited',{status:429}));
 await b.run("send('Question test')");
 assert.match(b.elements.get('#coachstatus').textContent,/limite du service IA/);
 assert.equal(b.elements.get('.chat-form input').value,'Question test');
 assert.equal(b.run('messages.length'),1);
 assert.ok(b.run('coachCode.length')>0);
});
test('interface : un code incorrect est effacé même si le 401 est non JSON',async()=>{
 const b=mockBrowser(async()=>new Response('Unauthorized',{status:401}));
 await b.run("send('Question test')");
 assert.match(b.elements.get('#coachstatus').textContent,/Code d’accès incorrect/);
 assert.equal(b.run('coachCode'),'');
 assert.equal(b.elements.get('#sendcoach').disabled,true);
});
test('interface : contexte conversationnel transmis sans modifier le stockage du profil',async()=>{
 const bodies=[];
 const b=mockBrowser(async(url,options)=>{
  assert.equal(url,'/api/coach');bodies.push(JSON.parse(options.body));
  return Response.json({reply:'Réponse simulée'});
 });
 await b.run("send('Première question')");
 await b.run("send('Adapte la précédente')");
 assert.deepEqual(bodies[1].messages.map(m=>m.role),['user','assistant','user']);
 assert.equal(bodies[1].messages[1].content,'Réponse simulée');
 assert.deepEqual(bodies[1].profile,{goal:'Endurance',level:'Débutant',target:3});
 assert.deepEqual(b.storageReads,['coach-ai-v1']);
 assert.equal(b.storageWrites.length,0);
 assert.equal(b.run('state.history.length'),1);
});
test('interface : limite la taille JSON UTF-8 en conservant le dernier message',async()=>{
 let body;
 const b=mockBrowser(async(url,options)=>{body=options.body;return Response.json({reply:'OK simulé'})});
 b.run("for(let i=0;i<5;i++)messages.push({role:'assistant',text:'漢'.repeat(3000)})");
 await b.run("send('Dernière question')");
 assert.ok(Buffer.byteLength(body,'utf8')<=18000);
 assert.equal(JSON.parse(body).messages.at(-1).content,'Dernière question');
});
