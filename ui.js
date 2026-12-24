const el=id=>document.getElementById(id), data=el('data'), example=data.value
const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
function run(){
 el('bar').replaceChildren();el('stats').textContent=el('detail').textContent=''
 el('bar').hidden=true
 try{
 let {rows,gaps,missing,booked}=audit(data.value)
 el('summary').textContent=missing?missing+' min uncovered':'Fully covered'
 el('stats').textContent=booked+' booked min · '+(480-missing)+' covered min · '+(booked-480+missing)+' excess min'
 el('bar').hidden=false
 for(let [a,b] of rows){let part=document.createElement('i');part.style.left=(a-540)/4.8+'%';part.style.width=(b-a)/4.8+'%';el('bar').append(part)}
 el('detail').textContent=gaps.length?'Add cover at '+gaps.map(([a,b])=>time(a)+'–'+time(b)).join(', '):'No uncovered minutes in this window.'
 }catch(e){el('summary').textContent=e.message}
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();run()}
data.oninput=()=>{el('message').textContent='Edited schedule';run()}
el('reset').onclick=()=>{data.value=example;el('message').textContent='Synthetic example';run()}
run()
