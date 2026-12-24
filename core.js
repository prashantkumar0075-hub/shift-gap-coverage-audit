function uncovered(shifts,start,end){let gaps=[],cursor=start;for(let [a,b] of [...shifts].sort((x,y)=>x[0]-y[0])){if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a)throw Error("Invalid shift");if(a>=end||b<=cursor)continue;if(a>cursor)gaps.push([cursor,a]);cursor=Math.min(end,Math.max(cursor,b))}if(cursor<end)gaps.push([cursor,end]);return gaps}
function audit(input){
 const minute=s=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))throw Error("Use HH:MM in 24-hour time.");return +s.slice(0,2)*60 + +s.slice(3)}
 const lines=input.trim().split(/\r?\n/)
 if(lines.length>500)throw Error("Maximum 500 rows.")
 let rows=lines.map((line,i)=>{try{let cells=line.split(',').map(x=>x.trim());if(cells.length!==2)throw Error("Expected two columns.");let [a,b]=cells.map(minute);if(b<=a)throw Error("End must be later on the same day.");return [a,b]}catch(e){throw Error("Row "+(i+1)+": "+e.message)}})
 let gaps=uncovered(rows,540,1020),missing=gaps.reduce((n,[a,b])=>n+b-a,0)
 return {rows,gaps,missing,booked:rows.reduce((n,[a,b])=>n+Math.max(0,Math.min(b,1020)-Math.max(a,540)),0)}
}
if(typeof module!=="undefined")module.exports={audit,uncovered}
