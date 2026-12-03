(() => {
  const $=id=>document.getElementById(id);
  const api="https://games-gemini.mbckp-at.workers.dev";
  const bank=window.CharadesBank;
  const int=(v,fallback,min,max)=>Number.isFinite(Number(v))?Math.min(max,Math.max(min,Math.floor(Number(v)))):fallback;
  const chosenCount=()=>int($("chCount").value,10,1,15);
  const clock=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
  const notice=text=>{$("chStatus").textContent=text};
  const shuffle=values=>{
    const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
  };
  const fromBank=category=>{
    const entries=category&&bank[category]?bank[category]:Object.values(bank).flat();
    return [...new Set(shuffle(entries))];
  };
  let words=[],position=0,duration=60,remaining=60,timer=null,endsAt=0,round=1;
  try{round=Math.max(1,Number(sessionStorage.getItem("games-charadas-turn"))||1)}catch{}
  const persistRound=()=>{try{sessionStorage.setItem("games-charadas-turn",String(round))}catch{}};
  const counter=window.ScoreCounter.mount({
    game:"charadas",inlineId:"chScoreboard",defaults:["Equipo A","Equipo B"],
    mode:"teams",onChange:()=>render()
  });
  function render(){
    $("chWord").textContent=words[position]||(words.length?"Fin de las palabras":"Prepara las palabras");
    $("chProgress").textContent=words.length&&position<words.length?"Palabra "+(position+1)+" de "+words.length:words.length+" palabras terminadas";
    $("chClock").textContent=clock(remaining);
    $("chTurn").textContent=counter.active().name;
    $("chRound").textContent="Turno "+round;
    const playable=remaining>0&&position<words.length;
    $("chHit").disabled=!playable;
    $("chPass").disabled=!playable;
    $("chStart").disabled=Boolean(timer)||remaining===0||!words.length||position>=words.length;
    $("chPause").disabled=!timer;
  }
  function pause(){
    if(timer){remaining=Math.max(0,Math.ceil((endsAt-Date.now())/1000));clearInterval(timer);timer=null;}
    render();
  }
  function tick(){
    remaining=Math.max(0,Math.ceil((endsAt-Date.now())/1000));
    if(!remaining){pause();notice("Tiempo agotado. Pasa al siguiente participante.");}
    else render();
  }
  function nextWord(){
    position++;
    if(position===words.length){
      pause();
      notice("Terminaste las "+words.length+" palabras. Prepara otra tanda.");
      $("chSettings").open=true;
    }
    render();
  }
  function load(list){
    const seen=new Set();words=[];
    for(const item of list){
      const word=String(typeof item==="string"?item:item?.word||"").trim();
      const key=word.toLocaleLowerCase("es");
      if(word&&!seen.has(key)){seen.add(key);words.push(word);}
    }
    position=0;pause();remaining=duration;render();
    notice(words.length+" palabras preparadas.");
  }
  $("chStart").addEventListener("click",()=>{
    if(timer||remaining<=0||!words[position])return;
    endsAt=Date.now()+remaining*1000;timer=setInterval(tick,200);
    notice("Turno en curso.");render();
  });
  $("chPause").addEventListener("click",()=>{pause();notice("Tiempo pausado.")});
  $("chHit").addEventListener("click",()=>{
    if(remaining<=0||position>=words.length)return;
    counter.score(1);
    nextWord();
  });
  $("chPass").addEventListener("click",()=>nextWord());
  $("chNext").addEventListener("click",()=>{
    pause();counter.next();round++;persistRound();
    duration=int($("chDuration").value,60,10,600);remaining=duration;
    if(position>=words.length)load(fromBank($("chCategory").value).slice(0,chosenCount()));
    notice("Turno de "+counter.active().name+". Pulsa Iniciar tiempo.");render();
  });
  $("chManage").addEventListener("click",()=>counter.open());
  $("chManageSettings").addEventListener("click",()=>counter.open());
  $("chDuration").addEventListener("change",()=>{
    duration=int($("chDuration").value,60,10,600);$("chDuration").value=duration;
    if(!timer)remaining=duration;render();
  });
  $("chReset").addEventListener("click",()=>{
    if(counter.reset()){
      pause();round=1;position=0;remaining=duration;persistRound();
      render();notice("Marcador reiniciado.");
    }
  });
  const customKey="games-charadas-custom";
  try{$("chManual").value=localStorage.getItem(customKey)||""}catch{}
  $("chUseManual").addEventListener("click",()=>{
    const items=$("chManual").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if(!items.length){$("chManualStatus").textContent="Escribe al menos una palabra.";return;}
    try{localStorage.setItem(customKey,items.join("\n"))}catch{}
    load(items);$("chSettings").open=false;
    $("chManualStatus").textContent="Lista personalizada cargada.";
  });
  $("chLocal").addEventListener("click",()=>{
    load(fromBank($("chCategory").value).slice(0,chosenCount()));$("chSettings").open=false;
  });
  $("chGenerate").addEventListener("click",async()=>{
    const button=$("chGenerate");button.disabled=true;notice("Preparando palabras…");
    const requestCount=chosenCount(),category=$("chCategory").value,fallback=fromBank(category);
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),25000);
    try{
      const response=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({mode:"charadas",count:requestCount,category,level:$("chLevel").value,exclude:words.slice(-15)}),signal:ctrl.signal});
      const data=await response.json();
      if(!response.ok||!Array.isArray(data.items))throw Error("Contenido no disponible");
      const generated=[],seen=new Set();
      for(const item of [...data.items,...fallback]){
        const word=String(typeof item==="string"?item:item?.word||"").trim();
        const key=word.toLocaleLowerCase("es");
        if(word&&!seen.has(key)){seen.add(key);generated.push(word);}
        if(generated.length>=requestCount)break;
      }
      load(generated);
    }catch{
      load(fallback.slice(0,requestCount));
      notice("Se usaron palabras incluidas. Puedes seguir jugando.");
    }finally{clearTimeout(timeout);button.disabled=false;$("chSettings").open=false;}
  });
  duration=int($("chDuration").value,60,10,600);remaining=duration;
  load(fromBank("").slice(0,10));
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&timer)tick()});
})();
