function uncovered(shifts,start,end){let gaps=[],cursor=start;for(let [a,b] of [...shifts].sort((x,y)=>x[0]-y[0])){if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a)throw Error("Invalid shift");if(a>=end||b<=cursor)continue;if(a>cursor)gaps.push([cursor,a]);cursor=Math.min(end,Math.max(cursor,b))}if(cursor<end)gaps.push([cursor,end]);return gaps}
function coverage(rows,target=1,start=540,end=1020){
 if(!Number.isInteger(target)||target<1||target>5)throw Error("Choose a staffing target from 1 to 5.");
 let changes=new Map([[start,0],[end,0]]),booked=0;
 for(let [a,b] of rows){if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a)throw Error("Invalid shift");a=Math.max(a,start);b=Math.min(b,end);if(b<=a)continue;booked+=b-a;changes.set(a,(changes.get(a)||0)+1);changes.set(b,(changes.get(b)||0)-1)}
 let points=[...changes.keys()].sort((a,b)=>a-b),count=0,segments=[],gaps=[],missing=0,deficit=0,excess=0;
 for(let i=0;i<points.length-1;i++){let a=points[i],b=points[i+1];count+=changes.get(a);let shortage=Math.max(0,target-count),surplus=Math.max(0,count-target);if(segments.length&&segments.at(-1).count===count)segments.at(-1).end=b;else segments.push({start:a,end:b,count,shortage});if(shortage){missing+=b-a;deficit+=shortage*(b-a);if(gaps.at(-1)?.[1]===a)gaps.at(-1)[1]=b;else gaps.push([a,b])}excess+=surplus*(b-a)}
 let required=(end-start)*target,covered=required-deficit;
 return {target,rows,gaps,missing,deficit,excess,booked,required,covered,segments};
}
function audit(input,target=1){
 const minute=s=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))throw Error("Use HH:MM in 24-hour time.");return +s.slice(0,2)*60 + +s.slice(3)};
 const lines=input.trim().split(/\r?\n/);if(lines.length>500)throw Error("Maximum 500 rows.");
 let rows=lines.map((line,i)=>{try{let cells=line.split(',').map(x=>x.trim());if(cells.length!==2)throw Error("Expected two columns.");let [a,b]=cells.map(minute);if(b<=a)throw Error("End must be later on the same day.");return [a,b]}catch(e){throw Error("Row "+(i+1)+": "+e.message)}});
 return coverage(rows,target);
}
function compare(before,after){if(before.target!==after.target||before.required!==after.required)throw Error("Compare schedules using the same staffing target.");return {bookedDelta:after.booked-before.booked,deficitReduced:before.deficit-after.deficit,excessReduced:before.excess-after.excess,shortMinutesReduced:before.missing-after.missing};}
if(typeof module!=="undefined")module.exports={audit,uncovered,coverage,compare};
