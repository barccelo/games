(() => {
  const $=id=>document.getElementById(id);
  const mode=document.body.dataset.quick;
  const hasTimer=mode!=="cancion";
  const counter=window.ScoreCounter.mount({game:mode,inlineId:"gameScoreboard",defaults:["Equipo A","Equipo B"]});
  let pool=GameWords.local(mode,mode==="stop"?5:mode==="cancion"?100:12);
  let revision=0;
  let index=0,previousLetter="",time=mode==="antifaz"?10:60,timer=null,deadline=0;
  const length=()=>mode==="antifaz"?10:document.getElementById("quickDuration")
    ?Math.max(10,Math.min(600,Math.floor(Number($("quickDuration").value))||60)):60;
  const format=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
  const notice=s=>{if($("quickStatus"))$("quickStatus").textContent=s;};
  function letter(){
    const alphabet="ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
    let next;
    do{next=alphabet[Math.floor(Math.random()*alphabet.length)];}while(next===previousLetter);
    previousLetter=next;
    $("stopLetter").textContent=next;
  }
  function render(){
    if(mode==="stop"){
      const list=$("stopCategories");list.replaceChildren();
      for(const item of pool){const li=document.createElement("li");li.textContent=item.word;list.append(li);}
    } else {
      $("quickWord").textContent=pool[index]?.word||"Prepara la partida";
    }
    $("quickClock") && ($("quickClock").textContent=format(Math.ceil(time)));
    if($("quickStart"))$("quickStart").textContent=(!timer&&time>0&&time<length())?"Reanudar":"Iniciar turno";
    if($("quickHit"))$("quickHit").disabled=!timer;
    if($("quickTeam"))$("quickTeam").textContent=counter.active().name;
    if($("quickHits"))$("quickHits").textContent=counter.get().players.reduce((sum,p)=>sum+p.score,0);
    if($("quickStart"))$("quickStart").disabled=Boolean(timer)||time===0;
    if($("quickPause"))$("quickPause").disabled=!timer;
  }
  function pause(){
    if(timer){time=Math.max(0,(deadline-Date.now())/1000);clearInterval(timer);timer=null;}
    render();
  }
  function tick(){
    time=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    if(time===0){pause();notice("Tiempo agotado.");}
    else $("quickClock").textContent=format(Math.ceil(time));
  }
  function next(){
    revision++;notice("");
    pause();
    if(mode==="stop")letter();
    else if(pool.length){const last=pool[index].word;
      index=(index+1)%pool.length;
      if(index===0){
        pool=GameWords.mix(pool);
        if(pool.length>1&&pool[0].word===last)pool.push(pool.shift());
      }}
    time=length();render();
  }
  $("changeTeam")?.addEventListener("click",()=>counter.next());
  $("quickNext").addEventListener("click",next);
  if(hasTimer){
    $("quickStart").addEventListener("click",()=>{
      if(timer||time===0)return;
      revision++;notice("");deadline=Date.now()+time*1000;timer=setInterval(tick,180);render();
    });
    $("quickPause").addEventListener("click",()=>Date.now()>=deadline?tick():pause());
    document.addEventListener("visibilitychange",()=>{if(!document.hidden&&timer)tick();});
  }
  $("quickHit")?.addEventListener("click",()=>{
    if(!timer)return;
    if(Date.now()>=deadline)return tick();
    counter.score(1);next();
  });
  $("quickDuration")?.addEventListener("change",()=>{pause();time=length();$("quickDuration").value=time;notice("");render();});
  if(mode==="dobles"){
    function selectMode(two){
      $("doubleMode").textContent=two?"Dobles":"Triples";
      $("chooseTwo").setAttribute("aria-pressed",String(two));
      $("chooseThree").setAttribute("aria-pressed",String(!two));
    }
    $("chooseTwo").addEventListener("click",()=>selectMode(true));
    $("chooseThree").addEventListener("click",()=>selectMode(false));
    selectMode(true);
  }
  const manual=$("quickManual"),manualStatus=$("quickManualStatus");
  const key="games-custom-"+mode;
  try{manual.value=localStorage.getItem(key)||"";}catch{}
  $("quickApply").addEventListener("click",()=>{
    const values=[...new Set(manual.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean))];
    if(!values.length){manualStatus.textContent="Escribe al menos una "+(["stop","dobles"].includes(mode)?"categoría.":"palabra.");return;}
    try{localStorage.setItem(key,values.join("\n"));}catch{}
    revision++;notice("");pause();pool=values.map(word=>({word,category:"",clue:""}));index=0;time=length();
    if(mode==="stop")letter();
    render();$("quickSettings").open=false;document.querySelector(".challenge-stage").scrollIntoView({block:"start"});manualStatus.textContent="Contenido personalizado cargado.";
  });
  $("quickGenerate").addEventListener("click",async()=>{
    pause();const request=++revision;
    const button=$("quickGenerate");button.disabled=true;
    notice("Preparando contenido…");
    const answer=mode==="cancion"
      ?{items:GameWords.local("cancion",100),offline:true}
      :await GameWords.prepare(mode,mode==="stop"?5:12);
    button.disabled=false;
    if(request!==revision)return;
    pause();
    pool=answer.items;index=0;time=length();
    if(mode==="stop")letter();
    render();
    notice(answer.offline?"Se utilizaron las palabras incluidas.":"Nueva ronda preparada.");
  });
  if(mode==="prohibida"){
    const stage=$("quickStage");
    const close=()=>{
      document.body.classList.remove("presenting");
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    };
    $("quickFull").addEventListener("click",()=>{
      document.body.classList.add("presenting");
      stage.requestFullscreen?.().catch(()=>{});
    });
    $("quickExit").addEventListener("click",event=>{event.stopPropagation();close();});
    stage.addEventListener("click",event=>{
      if(!document.body.classList.contains("presenting")||event.target.closest("#quickExit"))return;
      if(timer)pause();
      else if(!time){next();}
      else if(time){revision++;notice("");deadline=Date.now()+time*1000;timer=setInterval(tick,180);render();}
    });
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("presenting"))close();});
    document.addEventListener("fullscreenchange",()=>{
      if(!document.fullscreenElement)document.body.classList.remove("presenting");
    });
  }
  if(mode==="stop")letter();
  render();
  counter.subscribe(render);
})();
