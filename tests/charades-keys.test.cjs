const test=require("node:test"),assert=require("node:assert/strict");
const {Gestures}=require("../juegos/charades-keys.js");
function setup(){
  let t=0,id=0;const timers=new Map(),events=[];
  const g=new Gestures(x=>events.push(x),{now:()=>t,later:(fn,ms)=>{const n=++id;timers.set(n,{at:t+ms,fn});return n},cancel:n=>timers.delete(n)});
  function advance(ms){const end=t+ms;while(true){const next=[...timers].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;t=next[1].at;timers.delete(next[0]);next[1].fn();}t=end;}
  const tap=d=>{g.key(d,true);advance(60);g.key(d,false);};
  return {g,events,advance,tap};
}
test("short up scores and short down passes on release",()=>{
  const s=setup();s.g.key("up",true);s.advance(60);s.g.key("up",true);assert.deepEqual(s.events,[]);
  s.g.key("up",false);s.tap("down");s.advance(600);assert.deepEqual(s.events,["hit","pass"]);
});
for(const d of ["up","down"])test("holding "+d+" undoes once, without a short action",()=>{
  const s=setup();s.g.key(d,true);s.advance(499);assert.deepEqual(s.events,[]);
  s.advance(1);s.advance(700);s.g.key(d,true);s.g.key(d,false);assert.deepEqual(s.events,["undo"]);
});
test("cancel and overlapping keys do not cause extra actions",()=>{
  const s=setup();s.g.key("up",true);s.g.key("down",true);s.g.key("down",false);
  s.g.key("up",false,true);s.advance(600);assert.deepEqual(s.events,[]);
  s.g.key("down",true);s.g.reset();s.g.key("down",false);s.advance(600);assert.deepEqual(s.events,[]);
});
