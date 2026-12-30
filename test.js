const {audit,uncovered}=require('./core'),assert=require('node:assert/strict')
for(let [s,w] of [[[[0,4],[4,8]],[]],[[[0,5],[3,6]],[[6,8]]],[[[4,9],[-1,2]],[[2,4]]],[[],[[0,8]]]])assert.deepEqual(uncovered(s,0,8),w)
for(let s of ['','25:00,26:00','11:00,11:00','18:00,09:00','<script>,10:00','09:00,10:00,abc','09:00,10:00\n'.repeat(501)])assert.throws(()=>audit(s))
for(let i=0;i<256;i++){let s=Array.from({length:8},(_,j)=>[j,j+1]).filter(([j])=>i&(1<<j)).reverse();let gaps=uncovered(s,0,8);for(let j=0;j<8;j++)assert.equal(gaps.some(([a,b])=>a<=j&&j<b),!(i&(1<<j)))}
console.log('4 baseline, 7 negative, 256 coverage patterns passed')
const {coverage,compare}=require('./core');
const base=audit('09:00,14:00\n12:00,15:00\n09:00,17:00',2),better=audit('09:00,14:00\n14:00,17:00\n09:00,17:00',2);
assert.deepEqual([base.booked,base.deficit,base.excess,base.missing],[960,120,120,120]);assert.deepEqual([better.booked,better.deficit,better.excess,better.missing],[960,0,0,0]);assert.deepEqual(compare(base,better),{bookedDelta:0,deficitReduced:120,excessReduced:120,shortMinutesReduced:120});assert.throws(()=>compare(base,audit('09:00,17:00',1)));
for (const target of [0,6,1.5,NaN,'2',null])assert.throws(()=>audit('09:00,17:00',target));
let seed=20261230;const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
for(let i=0;i<2048;i++){let target=1+rand(5),rows=Array.from({length:1+rand(20)},()=>{let a=rand(1439),b=a+1+rand(1440-a);return [a,b]});let v=coverage(rows,target);let oracle={booked:0,covered:0,deficit:0,excess:0,missing:0};for(let m=540;m<1020;m++){let count=rows.filter(([a,b])=>a<=m&&m<b).length;oracle.booked+=count;oracle.covered+=Math.min(count,target);oracle.deficit+=Math.max(0,target-count);oracle.excess+=Math.max(0,count-target);oracle.missing+=+(count<target);let seg=v.segments.find(s=>s.start<=m&&s.end>m);assert.equal(seg.count,count);assert.equal(seg.shortage,Math.max(0,target-count));}for(let k of Object.keys(oracle))assert.equal(v[k],oracle[k],k);assert.equal(v.covered+v.deficit,v.required);assert.equal(v.covered+v.excess,v.booked);assert.equal(v.gaps.reduce((n,[a,b])=>n+b-a,0),v.missing);if(target===1)assert.deepEqual(v.gaps,uncovered(rows,540,1020));}
console.log('Six invalid targets, equal-hours 120→0 deficit, target mismatch, 2,048 seeded rosters × 480 independently calculated minutes, conservation and legacy parity passed.');
