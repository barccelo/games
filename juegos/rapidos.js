(() => {
  const $=id=>document.getElementById(id);
  const mode=document.body.dataset.quick;
  const hasTimer=mode!=="cancion";
  const counter=window.ScoreCounter.mount({game:mode,inlineId:"gameScoreboard",defaults:["Equipo A","Equipo B"]});
  let pool=GameWords.local(mode,mode==="stop"?5:mode==="cancion"?100:12);
  let index=0,previousLetter="",time=mode==="antifaz"?10:60,timer=null,deadline=0;
  const length=()=>mode==="antifaz"?10:document.getElementById("quickDuration")
    ?Math.max(10,Math.min(600,Number($("quickDuration").value)||60)):60;
  const format=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
  const notice=s=>{if($("quickStatus"))$("quickStatus").textContent=s;};
  function letter(){
    const alphabet="ABCDEFGHIJKLMNÑOPRSTUVWXYZ";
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
    $("quickClock") && ($("quickClock").textContent=format(time));
    if($("quickHits"))$("quickHits").textContent=counter.get().players.reduce((sum,p)=>sum+p.score,0);
    if($("quickStart"))$("quickStart").disabled=Boolean(timer)||time===0;
    if($("quickPause"))$("quickPause").disabled=!timer;
  }
  function pause(){
    if(timer){time=Math.max(0,Math.ceil((deadline-Date.now())/1000));clearInterval(timer);timer=null;}
    render();
  }
  function tick(){
    time=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    if(time===0){pause();notice("Tiempo agotado.");}
    else render();
  }
  function next(){
    pause();
    if(mode==="stop")letter();
    else if(pool.length){index=(index+1)%pool.length;if(index===0)pool=GameWords.mix(pool);}
    time=length();render();
  }
  $("quickNext").addEventListener("click",next);
  if(hasTimer){
    $("quickStart").addEventListener("click",()=>{
      if(timer||time===0)return;
      deadline=Date.now()+time*1000;timer=setInterval(tick,180);render();
    });
    $("quickPause").addEventListener("click",pause);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden&&timer)tick();});
  }
  $("quickHit")?.addEventListener("click",()=>{
    if(time===0)return;
    counter.score(1);next();
  });
  $("quickDuration")?.addEventListener("change",()=>{pause();time=length();render();});
  $("chooseTwo")?.addEventListener("click",()=>{$("doubleMode").textContent="Dobles";});
  $("chooseThree")?.addEventListener("click",()=>{$("doubleMode").textContent="Triples";});
  const manual=$("quickManual"),manualStatus=$("quickManualStatus");
  const key="games-custom-"+mode;
  try{manual.value=localStorage.getItem(key)||"";}catch{}
  $("quickApply").addEventListener("click",()=>{
    const values=[...new Set(manual.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean))];
    if(!values.length){manualStatus.textContent="Escribe al menos una "+(["stop","dobles"].includes(mode)?"categoría.":"palabra.");return;}
    try{localStorage.setItem(key,values.join("\n"));}catch{}
    pause();pool=values.map(word=>({word,category:"",clue:""}));index=0;time=length();
    if(mode==="stop")letter();
    render();manualStatus.textContent="Contenido personalizado cargado.";
  });
  $("quickGenerate").addEventListener("click",async()=>{
    const button=$("quickGenerate");button.disabled=true;
    notice("Preparando contenido…");
    const answer=mode==="cancion"
      ?{items:GameWords.local("cancion",100),offline:true}
      :await GameWords.prepare(mode,mode==="stop"?5:12);
    pause();
    pool=answer.items;index=0;time=length();
    if(mode==="stop")letter();
    render();
    notice(answer.offline?"Se utilizaron las palabras incluidas.":"Nueva ronda preparada.");
    button.disabled=false;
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
      else if(time){deadline=Date.now()+time*1000;timer=setInterval(tick,180);render();}
    });
    document.addEventListener("fullscreenchange",()=>{
      if(!document.fullscreenElement)document.body.classList.remove("presenting");
    });
  }
  if(mode==="stop")letter();
  render();
  counter.subscribe(render);
})();
