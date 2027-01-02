const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
function setup(muted=false){
  const oscillators=[],gains=[],handlers={};
  const param=()=>({events:[],setValueAtTime(v,t){this.events.push(["set",v,t]);},exponentialRampToValueAtTime(v,t){this.events.push(["ramp",v,t]);}});
  class AudioContext{
    constructor(){this.state="running";this.currentTime=10;this.destination={};}
    createOscillator(){const o={frequency:param(),connect(){},disconnect(){},start(t){this.startAt=t;},stop(t){this.stopAt=t;}};oscillators.push(o);return o;}
    createGain(){const g={gain:param(),connect(){},disconnect(){}};gains.push(g);return g;}
  }
  const button={setAttribute(){}},document={hidden:false,createElement:()=>button,addEventListener:(k,f)=>handlers[k]=f,querySelector:()=>null};
  const window={AudioContext};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../juegos/sonido.js"),"utf8"),{
    window,document,localStorage:{getItem:()=>muted?"off":"on",setItem(){}}
  });
  return {audio:window.CuentaSonora,document,oscillators,gains,button};
}
test("correct and pass have distinct local effects; undo is silent",()=>{
  const s=setup();s.audio.effect("hit");assert.equal(s.oscillators.length,2);
  assert.equal(s.oscillators[0].type,"sine");assert.equal(s.oscillators[1].frequency.events[0][1],1320);
  s.audio.effect("pass");assert.equal(s.oscillators.length,4);
  assert.equal(s.oscillators[2].type,"triangle");assert.equal(s.oscillators[2].frequency.events[1][1],105);
  s.audio.effect("undo");assert.equal(s.oscillators.length,4);
});
test("effects respect mute and hidden documents",()=>{
  const s=setup(true);s.audio.effect("hit");s.audio.effect("pass");assert.equal(s.oscillators.length,0);
  const t=setup();t.document.hidden=true;t.audio.effect("hit");assert.equal(t.oscillators.length,0);
});

test("countdown ticks once per numeral and respects mute",()=>{
  const s=setup();s.audio.countdown(3);s.audio.countdown(2);s.audio.countdown(1);
  assert.equal(s.oscillators.length,6);
  const m=setup(true);m.audio.countdown(3);assert.equal(m.oscillators.length,0);
});
