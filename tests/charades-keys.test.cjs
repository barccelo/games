const test=require("node:test"),assert=require("node:assert/strict");
const {Gestures}=require("../juegos/charades-keys.js");
function setup(){
  let t=0,id=0;const timers=new Map(),events=[];
  const g=new Gestures(x=>events.push(x),{now:()=>t,later:(fn,ms)=>{const n=++id;timers.set(n,{at:t+ms,fn});return n},cancel:n=>timers.delete(n)});
  function advance(ms){const end=t+ms;while(true){const next=[...timers].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;t=next[1].at;timers.delete(next[0]);next[1].fn();}t=end;}
  const tap=()=>{g.key("up",true);advance(60);g.key("up",false);};
  return {g,events,advance,tap};
}
test("each short up press scores once on release, including rapid presses",()=>{
  const s=setup();s.g.key("up",true);s.advance(60);s.g.key("up",true);assert.deepEqual(s.events,[]);
  s.g.key("up",false);s.tap();s.advance(600);assert.deepEqual(s.events,["hit","hit"]);
});
test("holding up passes once, without scoring",()=>{
  const s=setup();s.g.key("up",true);s.advance(499);assert.deepEqual(s.events,[]);
  s.advance(1);s.advance(700);s.g.key("up",true);s.g.key("up",false);assert.deepEqual(s.events,["pass"]);
});
test("down undoes once per press and cancels a pending up",()=>{
  const s=setup();s.g.key("up",true);s.advance(100);s.g.key("down",true);s.g.key("down",true);
  s.g.key("up",false);s.g.key("down",false);s.advance(600);assert.deepEqual(s.events,["undo"]);
  s.g.key("down",true);s.g.key("down",false);assert.deepEqual(s.events,["undo","undo"]);
});
test("cancel or reset prevents a pending action",()=>{
  const s=setup();s.g.key("up",true);s.g.key("up",false,true);s.advance(600);assert.deepEqual(s.events,[]);
  s.g.key("up",true);s.g.reset();s.g.key("up",false);s.advance(600);assert.deepEqual(s.events,[]);
});
