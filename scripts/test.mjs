import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../dist/server/index.js';
const origin='https://matrix.example.test';
const actor=(email)=>({'oai-authenticated-user-id':'test-viewer','oai-authenticated-user-email':email});
function setup(email){
 const db=new DatabaseSync(':memory:');
 for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8'));
 class S {
   constructor(sql,args=[]){this.sql=sql;this.args=args;}
   bind(...args){return new S(this.sql,args);}
   async first(){return db.prepare(this.sql).get(...this.args)||null;}
   async run(){return {meta:db.prepare(this.sql).run(...this.args)};}
 }
 const env={PM_OWNER_EMAIL:email,DB:{prepare:q=>new S(q),async batch(ops){
   db.exec('BEGIN');try{const result=ops.map(op=>op.sql.startsWith('SELECT')?{results:db.prepare(op.sql).all(...op.args)}:db.prepare(op.sql).run(...op.args));db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}
 }}};
 const req=(route,body,headers=actor(email))=>worker.fetch(new Request(origin+route,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json',origin}:{}),...headers},body:body?JSON.stringify(body):undefined}),env);
 const json=async(route,body)=>{const r=await req(route,body);const d=await r.json();assert(r.ok,JSON.stringify(d));return d;};
 const call=async(name,args)=>{const r=await json('/mcp',{jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}});assert(!r.error&&!r.result.isError,JSON.stringify(r));return r.result;};
 return {db,req,json,call};
}
const a=setup('owner-a@example.test'),b=setup('owner-b@example.test');
assert.equal((await a.req('/api/tasks',null,{})).status,403);
assert.equal((await a.req('/',null,actor('owner-b@example.test'))).status,403);
assert.equal((await a.req('/')).status,200);
assert.match(await (await a.req('/')).text(), /data-page="BODY_MAP"/);
assert.match(await (await a.req('/app.js')).text(), /new Set\(\['BODY_MAP'\]\)/);
assert.equal((await a.req('/body-map.svg')).status,200);
assert.deepEqual((await a.json('/api/map-notes?map=body')).items,[]);
assert.equal((await a.req('/api/tasks',{action:'create'},{...actor('owner-a@example.test'),origin:'https://different.example.test'})).status,403);
assert.deepEqual((await a.json('/api/tasks')).items,[]);
assert.deepEqual((await a.json('/api/priority-gate')).gate.entries,[]);
const gateStart=(await a.call('get_priority_gate',{})).structuredContent;
const plan={day:gateStart.today,rev:gateStart.gate.rev,entries:[{front:'Pilot',tag:'first',next:'Check the synthetic task',reason:'The synthetic deadline is today',page:'workbench'}]};
const gateNew=(await a.call('set_priority_gate',plan)).structuredContent.gate;
assert.equal(gateNew.entries.length,1);
const samePlan=(await a.call('set_priority_gate',{...plan,rev:gateNew.rev})).structuredContent.gate;
assert.equal(samePlan.rev,gateNew.rev);
const emptyGate=(await a.call('set_priority_gate',{...plan,rev:gateNew.rev,entries:[]})).structuredContent.gate;
assert.equal(emptyGate.entries.length,0);
assert.deepEqual((await a.json('/api/tasks')).items,[]);
const added=(await a.call('add_task',{title:'Adjust demo desk lamp',kind:'priority'})).structuredContent.item;
assert.equal((await a.json('/api/tasks')).items[0].id,added.id);
let done=(await a.call('set_task_status',{id:added.id,rev:added.rev,status:'DONE'})).structuredContent.item;
assert(done.completed_day&&done.completed_at);
assert.equal((await a.json('/api/telemetry')).rows[0].priority,1);
let reopened=(await a.call('set_task_status',{id:done.id,rev:done.rev,status:'OPEN'})).structuredContent.item;
assert.equal(reopened.completed_at,null);
assert.equal((await a.json('/api/telemetry')).rows[0].priority,0);
const waiting=(await a.call('add_task',{title:'Review synthetic layout',kind:'standby'})).structuredContent.item;
assert.equal((await a.call('move_task',{id:waiting.id,rev:waiting.rev,kind:'aapm'})).structuredContent.item.kind,'aapm');
a.db.prepare("UPDATE matrix_task SET status='DONE',completed_day='2026-01-02',completed_at='2026-01-02T12:00:00Z' WHERE id=?").run(added.id);
assert.equal((await a.json('/api/archive')).groups[0].items[0].id,added.id);
await a.call('save_shopping_catalog_items',{items:[{title:'Synthetic sample oats',category:'pantry'}]});
const product=(await a.json('/api/shopping-catalog')).items[0];
assert.equal(product.on_list,false);
const purchased=(await a.json('/api/shopping-catalog',{action:'add',key:product.key})).item;
assert.equal((await a.json('/api/shopping-catalog',{action:'add',key:product.key})).item.id,purchased.id);
await a.call('set_task_status',{id:purchased.id,rev:purchased.rev,status:'DONE'});
assert.notEqual((await a.json('/api/shopping-catalog',{action:'add',key:product.key})).item.id,purchased.id);
const p=(await a.call('add_map_point',{map:'space',x:.1,y:.3,note:'Synthetic point'})).structuredContent.item;
const p2=(await a.call('update_map_point',{map:'space',id:p.id,rev:p.rev,x:.2,y:.4,note:'Moved sample'})).structuredContent.item;
const snap=await a.call('get_map_points',{map:'space'});
assert.equal(snap.structuredContent.items[0].note,'Moved sample');assert(snap.content.some(x=>x.mimeType==='image/png'));
const body=(await a.call('add_map_point',{map:'body',x:.5,y:.6,note:'Synthetic stretch reminder'})).structuredContent.item;
assert.equal((await a.call('get_map_points',{map:'body'})).structuredContent.items[0].id,body.id);
await a.call('delete_map_point',{map:'body',id:body.id,rev:body.rev,confirmed:true});
await a.call('delete_map_point',{map:'space',id:p2.id,rev:p2.rev,confirmed:true});
assert.equal((await a.json('/api/map-notes?map=space')).items.length,0);
assert.deepEqual((await b.json('/api/tasks')).items,[]);
assert.deepEqual((await b.json('/api/shopping-catalog')).items,[]);
assert.deepEqual((await b.json('/api/map-notes?map=space')).items,[]);
console.log('PASS: isolated blank stores; owner/origin; SQLite migrations; Workbench, reopen, Telemetry and Archive; Standby move; catalog reuse; map CRUD and MCP PNG.');
