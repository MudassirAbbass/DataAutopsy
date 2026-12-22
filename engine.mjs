import {check,value,csv,rng,localModel} from './util.mjs'
export const meta={"name":"DataAutopsy","port":4315,"persist":true,"assets":[]}
export function run(d){
 const rows=csv(d.csv),min=value(d.min??5,1,50000)
 check(rows.every(x=>x.actual&&x.predicted),'Require nonempty actual and predicted columns')
 check(rows.every(x=>!Object.hasOwn(x,'period')||['baseline','current'].includes(x.period)),'Use baseline or current in period')
 const current=rows.filter(x=>x.period!=='baseline'),old=rows.filter(x=>x.period==='baseline')
 check(current.length,'No current data')
 const bad=x=>x.actual!==x.predicted,err=a=>a.filter(bad).length/a.length
 const labels=[...new Set(current.flatMap(r=>[r.actual,r.predicted]))].sort()
 check(labels.length<=32,'32 classes maximum')
 const matrix=labels.map(a=>[a,...labels.map(b=>current.filter(x=>x.actual===a&&x.predicted===b).length)])
 const report=labels.map((label,i)=>{
  const tp=matrix[i][i+1],n=matrix[i].slice(1).reduce((a,b)=>a+b,0),p=matrix.reduce((a,r)=>a+r[i+1],0)
  return [label,n,p?tp/p:null,n?tp/n:null,(n+p)?2*tp/(n+p):null]
 })
 const shifts=[],slices=[]
 const cols=Object.keys(rows[0]).filter(k=>!['actual','predicted','period','id'].includes(k))
 for(const k of cols){
  const values=rows.map(x=>x[k]).filter(Boolean),unique=new Set(values)
  let split
  if(unique.size>10&&values.every(v=>Number.isFinite(+v))){
   const nums=values.map(Number).sort((a,b)=>a-b)
   split=nums[Math.floor(nums.length/2)]
  }else if(unique.size>60)continue
  const group=x=>!x[k]?'(missing)':split==null?x[k]:(+x[k]<split?'< ':'≥ ')+split
  const count=set=>{const m=new Map();for(const x of set){const t=group(x);if(!m.has(t))m.set(t,[0,0]);const pair=m.get(t);pair[0]++;if(bad(x))pair[1]++}return m}
  const now=count(current),prev=count(old)
  if(old.length){
   let delta=0
   for(const key of new Set([...now.keys(),...prev.keys()]))delta+=Math.abs((now.get(key)?.[0]||0)/current.length-(prev.get(key)?.[0]||0)/old.length)
   shifts.push({k,v:delta/2})
  }
  for(const [v,[n,e]] of now)if(n>=min)slices.push({k,v,n,e,rate:e/n})
 }
 const errors=[]
 rows.forEach((r,i)=>{if(r.period!=='baseline'&&bad(r)&&errors.length<100)errors.push([i+1,r.actual,r.predicted,...cols.slice(0,6).map(k=>r[k].slice(0,100))])})
 return {title:current.length+' predictions · '+errors.length+(errors.length===100?'+':'')+' errors',n:current.length,errors,cols:cols.slice(0,6),labels,matrix,report,err:err(current),before:old.length?err(old):null,shifts:shifts.sort((a,b)=>b.v-a.v),slices:slices.sort((a,b)=>b.rate-a.rate||b.n-a.n).slice(0,60)}
}
