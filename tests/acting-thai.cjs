const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('animation/face.mjs','utf8');
const timeline=Function(src.slice(src.indexOf('const fps='),src.indexOf('function buildMouth'))+';return timeline')();
const frames=Array.from({length:30},()=>({energy:.8,hz:500}));
const v=w=>timeline(frames,w).map(pair=>pair[0]);
for(const [w,start,end] of [['เมีย',6,1],['เรือ',8,1],['ตัว',5,1],['ไป',6,3],['ขาว',1,5],['ปิด',6,3],['ฟู',7,5],['ชอบ',9,6]]){
 const a=v(w);assert.equal(a[0],start,w);assert.equal(a.at(-1),end,w);
}
assert.throws(()=>v('0.4=มา 0.2=ดู'));
console.log('PASS Thai cues');
