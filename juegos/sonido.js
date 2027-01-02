(() => {
  let ctx,enabled=true,last=-1;
  try{enabled=localStorage.getItem("games:sound")!=="off";}catch{}
  function wake(){
    if(!enabled)return;
    try{
      ctx??=new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    }catch{}
  }
  function play(freq,length,offset=0){
    if(!enabled||!ctx||document.hidden)return;
    const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+offset;
    osc.type="sine";osc.frequency.value=freq;
    gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(.22,t+.012);
    gain.gain.exponentialRampToValueAtTime(.001,t+length);
    osc.connect(gain);gain.connect(ctx.destination);
    osc.start(t);osc.stop(t+length+.01);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
  // Short, locally synthesized game effects; no network or audio assets.
  let effectNodes=[];
  function effect(kind){
    if(!enabled||document.hidden||!["hit","pass"].includes(kind))return;
    wake();if(!ctx)return;
    // Stop the previous effect when playing quickly, rather than piling up sounds.
    for(const node of effectNodes){try{node.stop();}catch{}}
    effectNodes=[];
    function tone(type,from,to,start,duration,level){
      const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+start;
      osc.type=type;osc.frequency.setValueAtTime(from,t);
      if(to!==from)osc.frequency.exponentialRampToValueAtTime(to,t+duration);
      gain.gain.setValueAtTime(.001,t);
      gain.gain.exponentialRampToValueAtTime(level,t+.012);
      gain.gain.exponentialRampToValueAtTime(.001,t+duration);
      osc.connect(gain);gain.connect(ctx.destination);effectNodes.push(osc);
      osc.onended=()=>{osc.disconnect();gain.disconnect();effectNodes=effectNodes.filter(n=>n!==osc);};
      osc.start(t);osc.stop(t+duration+.01);
    }
    try{
      if(kind==="hit"){tone("sine",880,880,0,.12,.20);tone("sine",1320,1320,.08,.16,.16);}
      else{tone("triangle",270,105,0,.34,.16);tone("sine",135,75,.03,.29,.08);}
    }catch{}
  }
  document.addEventListener("click",wake,true);
  const toggle=document.createElement("button");
  toggle.className="sound-toggle";toggle.type="button";
  function paint(){
    toggle.setAttribute("aria-pressed",String(enabled));
    toggle.title=enabled?"Silenciar avisos":"Activar avisos";
    toggle.setAttribute("aria-label",toggle.title);
    toggle.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(enabled?'M15.5 8.5a5 5 0 0 1 0 7M18.5 5a10 10 0 0 1 0 14':'m16 9 6 6m0-6-6 6')+'"/></svg>';
  }
  toggle.onclick=()=>{
    enabled=!enabled;paint();wake();play(700,.18);
    try{localStorage.setItem("games:sound",enabled?"on":"off");}catch{}
  };
  paint();document.querySelector(".top-right")?.prepend(toggle);
  window.CuentaSonora={
    effect,
    countdown(n){
      if(!enabled||document.hidden)return;
      wake();
      // A short tick-tock at each numeral, separate from the turn timer.
      play(n%2?1150:820,.045);play(520,.045,.025);
    },
    start(seconds){last=Math.ceil(seconds);wake();},
    tick(seconds){
      const n=Math.ceil(seconds);
      if(n===last)return;
      last=n;
      if(n===0){play(740,.19);play(554,.24,.17);play(370,.5,.37);}
      else if(n<=5)play(n===1?1046:784,.12);
    }
  };
})();