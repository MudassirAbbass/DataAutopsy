import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from './server.mjs'
import {meta,run} from './engine.mjs'
import {csv} from './util.mjs'

test('CSV quoting and malformed input',()=>{
 assert.deepEqual(csv('a,b\r\n1,"a,b"'),[{a:'1',b:'a,b'}])
 assert.throws(()=>csv('a,b\n"no'))
})
test('HTTP, origin protection, sample, history and erasure',async t=>{
 const s=await serve(0,true)
 t.after(()=>s.close())
 const url='http://127.0.0.1:'+s.address().port
 const page=await (await fetch(url)).text()
 const token=page.match(/name="session" content="(\w+)"/)[1]
 const request=(path,method='GET',data,headers={})=>fetch(url+'/api/'+path,{method,headers:{'x-session':token,'Content-Type':'application/json',...headers},body:JSON.stringify(data)})
 assert.equal((await fetch(url+'/api/history')).status,403)
 assert.equal((await request('run','POST',{}, {origin:'http://elsewhere.test'})).status,403)
 assert.equal((await request('run','POST',null)).status,400)
 const r=await request('run','POST',sample),out=await r.json()
 assert.equal(r.status,200,out.error)
 assert.ok(out.title)
 if(meta.persist!==false){
   const rows=await(await request('history')).json()
   assert.equal(rows[0].id,out.id)
   assert.equal((await(await request('history/'+out.id)).json()).title,out.title)
   assert.equal((await request('history/'+out.id,'DELETE')).status,200)
   assert.equal((await request('history/'+out.id)).status,404)
 }else assert.deepEqual(await(await request('history')).json(),[])
})
const sample={"csv":"period,actual,predicted,region,signal\nbaseline,0,0,west,12\nbaseline,1,1,east,16\nbaseline,1,1,east,15\nbaseline,0,0,west,8\ncurrent,1,0,east,6\ncurrent,1,0,east,5\ncurrent,0,0,west,10\ncurrent,1,1,west,16\ncurrent,1,0,east,4\ncurrent,0,1,west,15","min":2}
test('known mistakes and baseline',()=>{const r=run(sample);assert.equal(r.before,0);assert.equal(r.err,4/6);assert.equal(r.slices[0].rate,1);assert.deepEqual(r.matrix,[['0',1,1],['1',3,1]])})
test('single window and invalid data',()=>{assert.equal(run({csv:'actual,predicted\na,a'}).before,null);assert.throws(()=>run({csv:'bad\na'}))})
