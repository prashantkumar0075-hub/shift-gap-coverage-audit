const {audit,uncovered}=require('./core'),assert=require('node:assert/strict')
for(let [s,w] of [[[[0,4],[4,8]],[]],[[[0,5],[3,6]],[[6,8]]],[[[4,9],[-1,2]],[[2,4]]],[[],[[0,8]]]])assert.deepEqual(uncovered(s,0,8),w)
for(let s of ['','25:00,26:00','11:00,11:00','18:00,09:00','<script>,10:00','09:00,10:00,abc','09:00,10:00\n'.repeat(501)])assert.throws(()=>audit(s))
for(let i=0;i<256;i++){let s=Array.from({length:8},(_,j)=>[j,j+1]).filter(([j])=>i&(1<<j)).reverse();let gaps=uncovered(s,0,8);for(let j=0;j<8;j++)assert.equal(gaps.some(([a,b])=>a<=j&&j<b),!(i&(1<<j)))}
console.log('4 baseline, 7 negative, 256 coverage patterns passed')
