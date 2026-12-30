const el=id=>document.getElementById(id),data=el('data'),target=el('target'),example=data.value;
const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
let baseline=null,current=null;
const signed=(n,unit)=>`${n>0?'+':''}${n} ${unit}`;
function run(){
 el('bar').replaceChildren();el('stats').textContent=el('detail').textContent=el('comparison').textContent=el('compare-detail').textContent='';el('bar').hidden=true;el('baseline').disabled=true;current=null;
 try{
  let r=audit(data.value,Number(target.value));current=r;el('baseline').disabled=false;
  el('summary').textContent=r.missing?`${r.missing} min below target`:'Fully covered';
  el('stats').textContent=`${r.booked} booked · ${r.covered} of ${r.required} target staff-min covered · ${r.excess} above-target staff-min`;
  el('bar').hidden=false;for(let s of r.segments){let part=document.createElement('i');part.style.left=(s.start-540)/4.8+'%';part.style.width=(s.end-s.start)/4.8+'%';part.className=s.shortage?'short':'covered';part.title=`${time(s.start)}–${time(s.end)}: ${s.count} scheduled, target ${r.target}`;el('bar').append(part)}
  let gaps=r.segments.filter(s=>s.shortage);el('detail').textContent=gaps.length?`${r.deficit} missing staff-min. Coverage gaps: `+gaps.map(s=>`${time(s.start)}–${time(s.end)} (+${s.shortage} needed)`).join('; '):'No below-target minutes in this window.';
  if(baseline){el('compare-detail').textContent=`Baseline: ${baseline.target} on duty · ${baseline.booked} booked staff-min · ${baseline.deficit} missing staff-min.`;if(baseline.target!==r.target)el('comparison').textContent='Choose the original target or save a fresh baseline to compare like with like.';else{let c=compare(baseline,r);el('comparison').textContent=`From baseline: ${signed(c.deficitReduced,'staff-min deficit reduced')}; ${signed(c.bookedDelta,'booked staff-min change')}. ${c.deficitReduced>0&&c.bookedDelta===0?'More coverage with the same booked time.':c.deficitReduced>0?'Coverage improved; check the staffing-time change.':c.deficitReduced<0?'Coverage worsened. Keep the stronger scenario.':'No change in coverage deficit.'}`}}
 }catch(e){el('summary').textContent=e.message;if(baseline)el('comparison').textContent='Correct this draft to compare it with the saved baseline.'}
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();run()};
data.oninput=()=>{el('message').textContent='Edited schedule';run()};target.onchange=()=>{el('message').textContent='Staffing target changed';run()};
el('reset').onclick=()=>{data.value=example;target.value='1';baseline=null;el('message').textContent='Synthetic example';run()};
el('baseline').onclick=()=>{if(!current)return;baseline=current;el('message').textContent='Baseline saved in this tab. Edit the schedule to compare.';run()};
el('scenario').onclick=()=>{target.value='2';baseline=audit('09:00,14:00\n12:00,15:00\n09:00,17:00',2);data.value='09:00,14:00\n14:00,17:00\n09:00,17:00';el('message').textContent='Synthetic example: proposed second shift starts at 14:00 instead of 12:00. Human agreement is required for real schedules.';run()};
run();
