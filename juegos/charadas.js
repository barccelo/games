(() => {
  const $=id=>document.getElementById(id);
  const game=document.body.dataset.game;
  const turnKey="games-"+game+"-turn"+location.search;
  const ready=game==="invertidas"?"El equipo mira la pantalla. Quien adivina se pone de espaldas.":"Solo quien hace la mímica debe mirar la pantalla.";
  let custom=null, revision=0, paused=false;
  const api="https://games-gemini.mbckp-at.workers.dev";
  const history=Mazo.deck(game);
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
    return history.fresh(shuffle(entries));
  };
  let words=[],position=0,duration=60,remaining=60,timer=null,endsAt=0,round=1;
  try{round=Math.max(1,Number(sessionStorage.getItem(turnKey))||1)}catch{}
  const persistRound=()=>{try{sessionStorage.setItem(turnKey,String(round))}catch{}};
  const counter=window.ScoreCounter.mount({
    game,inlineId:"chScoreboard",defaults:["Equipo A","Equipo B"],
    mode:"teams"
  });
  let active=counter.active().id;
  counter.subscribe(()=>{
    const changed=active!==counter.active().id;
    active=counter.active().id;
    if(changed&&(timer||paused||!remaining)){
      pause();paused=false;remaining=duration;
      if(position<words.length)position++;
      if(position>=words.length)refill();
      if(words.length)notice(ready);
    }
    render();
  });
  function render(){
    $("chWord").textContent=timer?words[position]:position>=words.length?"Fin de la tanda":!remaining?"Tiempo agotado":paused?"Pausa":"Todo listo";
    $("chProgress").textContent=words.length&&position<words.length?"Palabra "+(position+1)+" de "+words.length:words.length+" palabras terminadas";
    $("chClock").textContent=clock(Math.ceil(remaining));
    $("chTurn").textContent=counter.active().name;
    $("chRound").textContent="Turno "+round;
    $("chStart").textContent=paused?"Reanudar":"Iniciar turno";
    const playable=!!timer&&remaining>0&&position<words.length;
    $("chHit").disabled=!playable;
    $("chPass").disabled=!playable;
    $("chStart").disabled=Boolean(timer)||remaining===0||!words.length||position>=words.length;
    $("chPause").disabled=!timer;
  }
  function pause(){
    if(timer){remaining=Math.max(0,(endsAt-Date.now())/1000);paused=remaining>0&&position<words.length;clearInterval(timer);timer=null;}
    render();
  }
  function tick(){
    remaining=Math.max(0,Math.ceil((endsAt-Date.now())/1000));
    CuentaSonora.tick(remaining);
    if(!remaining){pause();notice("Tiempo agotado. Pasa al siguiente participante.");}
    else $("chClock").textContent=clock(Math.ceil(remaining));
  }
  function nextWord(){
    do{position++;}while(position<words.length&&history.used(words[position]));
    if(position<words.length)history.mark(words[position]);
    if(position===words.length){
      pause();
      notice("Terminaste las "+words.length+" palabras. Pulsa Siguiente turno para continuar.");
      paused=false;
    }
    render();
  }
  function load(list,own=false){
    revision++;
    pause();const seen=new Set();words=[];
    for(const item of list){
      const word=String(typeof item==="string"?item:item?.word||"").trim();
      const key=Mazo.key(word);
      if(key&&!history.used(word)&&!seen.has(key)){seen.add(key);words.push(word);}
    }
    custom=own?[...list]:null;position=0;paused=false;remaining=duration;render();
    $("chRecycle").hidden=!!words.length;
    notice(words.length?words.length+" palabras preparadas. "+ready:"No quedan palabras nuevas. Añade más, cambia de categoría o reinicia el historial.");
  }
  $("chRecycle").addEventListener("click",async ()=>{
    if(await history.reset())load(custom?shuffle(custom):fromBank($("chCategory").value).slice(0,chosenCount()),!!custom);
  });
  function refill(){
    if(custom)load(shuffle(custom),true);
    else load(fromBank($("chCategory").value).slice(0,chosenCount()));
  }
  $("chStart").addEventListener("click",()=>{
    if(timer||remaining<=0||!words[position])return;
    if(!paused){
      while(position<words.length&&history.used(words[position]))position++;
      if(!words[position])refill();
      if(!words[position])return;
      history.mark(words[position]);
    }
    revision++;paused=false;endsAt=Date.now()+remaining*1000;CuentaSonora.start(remaining);timer=setInterval(tick,200);
    notice(game==="invertidas"?"Indica movimientos sin decir la respuesta.":"Haz mímica sin hablar.");render();
  });
  $("chPause").addEventListener("click",()=>{if(Date.now()>=endsAt)return tick();pause();notice("Tiempo pausado.")});
  $("chHit").addEventListener("click",()=>{
    if(!timer||position>=words.length)return;
    if(Date.now()>=endsAt)return tick();
    counter.score(1);
    nextWord();
  });
  $("chPass").addEventListener("click",()=>{if(timer)Date.now()>=endsAt?tick():nextWord();});
  $("chNext").addEventListener("click",()=>{
    revision++;
    if((timer||paused||!remaining)&&position<words.length)position++;
    pause();paused=false;duration=int($("chDuration").value,60,10,600);remaining=duration;
    counter.next();round++;persistRound();
    if(position>=words.length)refill();
    if(!words.length)return;
    notice("Turno de "+counter.active().name+". "+ready);render();
  });
  $("chManage").addEventListener("click",()=>counter.open());
  $("chManageSettings").addEventListener("click",()=>counter.open());
  $("chDuration").addEventListener("change",()=>{
    duration=int($("chDuration").value,60,10,600);$("chDuration").value=duration;
    if(!timer&&!paused&&remaining)remaining=duration;render();
  });
  $("chReset").addEventListener("click",async ()=>{
    if(await counter.reset()){
      revision++;pause();paused=false;round=1;remaining=duration;persistRound();refill();if(!words.length)return;
      render();notice("Marcador reiniciado.");
    }
  });
  const customKey="games-"+game+"-custom";
  try{$("chManual").value=localStorage.getItem(customKey)||""}catch{}
  $("chUseManual").addEventListener("click",()=>{
    const items=$("chManual").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if(!items.length){$("chManualStatus").textContent="Escribe al menos una palabra.";return;}
    try{localStorage.setItem(customKey,items.join("\n"))}catch{}
    load(shuffle(items),true);$("chSettings").open=false;
    $("chManualStatus").textContent="Lista personalizada cargada.";
  });
  $("chLocal").addEventListener("click",()=>{
    load(fromBank($("chCategory").value).slice(0,chosenCount()));$("chSettings").open=false;
  });
  $("chGenerate")?.addEventListener("click",async()=>{
    pause();const request=++revision;
    const button=$("chGenerate");button.disabled=true;notice("Preparando palabras…");
    const requestCount=chosenCount(),category=$("chCategory").value,fallback=fromBank(category);
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),25000);
    try{
      const response=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({mode:"charadas",count:requestCount,category,level:$("chLevel").value,exclude:[]}),signal:ctrl.signal});
      const data=await response.json();
      if(!response.ok||!Array.isArray(data.items))throw Error("Contenido no disponible");
      const generated=[],seen=new Set();
      for(const item of [...data.items,...fallback]){
        const word=String(typeof item==="string"?item:item?.word||"").trim();
        const key=Mazo.key(word);
        if(key&&!history.used(word)&&!seen.has(key)){seen.add(key);generated.push(word);}
        if(generated.length>=requestCount)break;
      }
      if(request!==revision)return;
      load(generated);$("chSettings").open=false;
    }catch{
      if(request!==revision)return;
      $("chSettings").open=false;load(fallback.slice(0,requestCount));
      if(words.length)notice("Se usaron palabras incluidas. Puedes seguir jugando.");
    }finally{clearTimeout(timeout);button.disabled=false;}
  });
  duration=int($("chDuration").value,60,10,600);remaining=duration;
  load(fromBank("").slice(0,10));
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&timer)$("chPause").click()});
})();
