'use strict'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pct=n=>(100*n).toFixed(1)+'%'
function table(cols,rows){return '<div class="scroll"><table><thead><tr>'+cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function stats(pairs){return '<div class="stats">'+pairs.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>'}
function bar(label,v,note){return '<div class="bar"><span>'+esc(label)+'</span><meter min="0" max="1" value="'+Math.max(0,Math.min(1,Number(v)||0))+'"></meter><b>'+esc(note)+'</b></div>'}
function download(name,data,mime='text/plain'){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type:mime}))
 a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)
}
const err=e=>{$('#error').textContent=e?.message||String(e);$('#error').scrollIntoView({block:'nearest'})}
async function api(data,path='run',method='POST'){
 const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json','X-Session':$('meta[name=session]').content},body:JSON.stringify(data)})
 const body=await r.json()
 if(!r.ok)throw Error(body.error||'Request failed')
 return body
}
let result
function show(body){
 result=body;$('#error').textContent='';$('#export').hidden=false
 $('#output').innerHTML='';render(body)
 $('#output').classList.remove('reveal');void $('#output').offsetWidth;$('#output').classList.add('reveal')
}
async function submit(data){
 if(document.body.classList.contains('busy'))return
 $('#error').textContent='';document.body.classList.add('busy')
 try{show(await api(data))}catch(e){err(e)}finally{document.body.classList.remove('busy')}
}
function readFile(id,target){
 $(id).onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>4000000)throw Error('Choose a smaller file');$(target).value=await f.text();$(target).dispatchEvent(new Event('input'))}catch(error){err(error)}}
}
$('#export').onclick=()=>download(document.title.split(' ')[0]+'.json',JSON.stringify(result,null,2),'application/json')
$('#close').onclick=()=>$('#drawer').close()
async function historyList(){
 const items=await api(undefined,'history','GET')
 $('#jobs').innerHTML=items.map(row=>'<article><small>'+esc(new Date(row.stamp).toLocaleString())+'</small><p>'+esc(row.title)+'</p><div class="line"><button data-open="'+row.id+'">View</button><button class="quiet" data-del="'+row.id+'">Delete</button></div></article>').join('')||'<p>No saved work yet.</p>'
 all('[data-open]').forEach(b=>b.onclick=async()=>{show(await api(undefined,'history/'+b.dataset.open,'GET'));$('#drawer').close()})
 all('[data-del]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this local result?')){await api(undefined,'history/'+b.dataset.del,'DELETE');await historyList()}})
}
$('#history').onclick=async()=>{await historyList();$('#drawer').showModal()}
window.addEventListener('unhandledrejection',e=>err(e.reason))
window.addEventListener('error',e=>err(e.message))
const sample={"csv":"period,actual,predicted,region,signal\nbaseline,0,0,west,12\nbaseline,1,1,east,16\nbaseline,1,1,east,15\nbaseline,0,0,west,8\ncurrent,1,0,east,6\ncurrent,1,0,east,5\ncurrent,0,0,west,10\ncurrent,1,1,west,16\ncurrent,1,0,east,4\ncurrent,0,1,west,15","min":2}
readFile('#file','#csv')
$('#example').onclick=()=>{$('#csv').value=sample.csv;submit({...sample,save:false})}
$('#analyze').onclick=()=>submit({csv:$('#csv').value,min:$('#min').value})
function render(r){
 const f=x=>x==null?'—':pct(x)
 $('#output').innerHTML=stats([['Current records',r.n],['Accuracy',pct(1-r.err)],['Baseline error',f(r.before)],['Error change',r.before===null?'—':((r.err-r.before)*100).toFixed(1)+' pp']])+'<div class="grid"><section><h2>Confusion matrix</h2>'+table(['True ↓ / Pred →',...r.labels],r.matrix)+'<h3>Feature shift</h3>'+(r.shifts.map(s=>bar(s.k,s.v,pct(s.v))).join('')||'<p>Add baseline rows to compare.</p>')+'<p>Total variation between distributions. Correlation alone cannot establish cause.</p></section><section><h2>Where to investigate</h2>'+table(['Feature','Value','Count','Errors','Error rate'],r.slices.map(s=>[s.k,s.v,s.n,s.e,pct(s.rate)]))+'</section></div><section><h2>Per-class quality</h2>'+table(['Class','Support','Precision','Recall','F1'],r.report.map(([x,n,...a])=>[x,n,...a.map(f)]))+'</section><section><h2>First 100 misclassifications</h2>'+table(['Record','Actual','Prediction',...r.cols],r.errors)+'</section>'
}
$('#example').click()
