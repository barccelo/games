const test=require("node:test"),assert=require("node:assert/strict");
const {Gestures}=require("../juegos/charades-keys.js");
function setup(){
  let t=0,id=0;const timers=new Map(),events=[];
  const g=new Gestures(x=>events.push(x),{now:()=>t,later:(fn,ms)=>{const n=++id;timers.set(n,{at:t+ms,fn});return n},cancel:n=>timers.delete(n)});
  function advance(ms){const end=t+ms;while(true){const next=[...timers].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;t=next[1].at;timers.delete(next[0]);next[1].fn();}t=end;}
  const tap=()=>{g.key("up",true);advance(60);g.key("up",false);};
  return {g,events,advance,tap};
}
test("single up is inert; double up scores once",()=>{const s=setup();s.tap();s.advance(400);assert.deepEqual(s.events,[]);s.tap();s.advance(100);s.tap();s.advance(500);assert.deepEqual(s.events,["hit"]);});
test("holding up passes once, never scores, even after a tap",()=>{const s=setup();s.tap();s.advance(80);s.g.key("up",true);s.advance(800);s.g.key("up",true);s.g.key("up",false);s.advance(400);assert.deepEqual(s.events,["pass"]);});
test("down undoes once per press and cancels pending up; reset cancels holds",()=>{const s=setup();s.tap();s.g.key("down",true);s.g.key("down",true);s.g.key("down",false);s.g.key("up",true);s.g.reset();s.advance(900);assert.deepEqual(s.events,["undo"]);});
