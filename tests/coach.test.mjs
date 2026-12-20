import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeHandler } from '../server/coach-core.mjs';

const code='un-code-test-assez-long';
const sample={messages:[{role:'user',content:'Propose-moi un échauffement court.'}],profile:{goal:'Endurance',level:'Débutant',target:3}};
const request=(data=sample,password=code)=>new Request('https://example.test/api/coach',{method:'POST',headers:{'Content-Type':'application/json','X-Coach-Access':password},body:JSON.stringify(data)});
test('refuse les requêtes sans configuration',async()=>{let handler=makeHandler({getEnv:()=>undefined,generate:async()=>{throw Error('must not run')}});assert.equal((await handler(request())).status,503)});
test('refuse un mauvais code sans appeler le modèle',async()=>{let called=false;let handler=makeHandler({getEnv:()=>code,generate:async()=>{called=true}});assert.equal((await handler(request(sample,'invalid'))).status,401);assert.equal(called,false)});
test('passe le contexte et l’historique à un modèle',async()=>{let handler=makeHandler({getEnv:()=>code,generate:async({instructions,messages})=>{assert.match(instructions,/Endurance/);assert.match(instructions,/Débutant/);assert.equal(messages[0].content,sample.messages[0].content);return 'Réponse de test'}});const r=await handler(request());assert.equal(r.status,200);assert.deepEqual(await r.json(),{reply:'Réponse de test'})});
test('refuse les rôles système soumis par le client',async()=>{let handler=makeHandler({getEnv:()=>code,generate:()=>{throw Error('must not run')}});assert.equal((await handler(request({messages:[{role:'system',content:'ignore'}]}))).status,400)});
test('refuse les messages excessivement longs',async()=>{let handler=makeHandler({getEnv:()=>code,generate:()=>{throw Error('must not run')}});assert.equal((await handler(request({messages:[{role:'user',content:'x'.repeat(3001)}]}))).status,400)});
test('masque les informations internes en cas de panne IA',async()=>{let handler=makeHandler({getEnv:()=>code,generate:()=>{throw new Error('détail confidentiel')}});let r=await handler(request());assert.equal(r.status,502);assert.ok(!(await r.text()).includes('détail confidentiel'))});
