const test=require("node:test"),assert=require("node:assert/strict");
const {Detector}=require("../juegos/charades-motion.js");
function run(d,z,start,n){let out=[];for(let i=0;i<n;i++){const v=d.sample(z,start+i*50);if(v)out.push(v)}return out;}
test("requires neutral, triggers once per tilt, and re-arms after cooldown",()=>{
  const d=new Detector();
  assert.deepEqual(run(d,-9.8,0,8),[]);
  assert.deepEqual(run(d,0,400,9),[]);
  assert.deepEqual(run(d,-9.8,850,12),[1]);
  assert.deepEqual(run(d,-9.8,1450,10),[]);
  assert.deepEqual(run(d,0,1950,9),[]);
  assert.deepEqual(run(d,9.8,2400,12),[-1]);
});
test("ignores noise, short impulses, and invalid samples",()=>{
  const d=new Detector();
  run(d,0,0,8);
  assert.equal(d.sample(NaN,400),0);
  assert.equal(d.sample(-10,450),0);
  assert.deepEqual(run(d,0,500,8),[]);
  assert.equal(d.sample(Infinity,900),0);
});
test("a gap or reset cannot trigger a stale gesture",()=>{
  const d=new Detector();run(d,0,0,8);
  assert.deepEqual(run(d,-9.8,3000,12),[]);
  d.reset();assert.deepEqual(run(d,9.8,4000,10),[]);
});
