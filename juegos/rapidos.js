(() => {
  const $=id=>document.getElementById(id);
  const mode=document.body.dataset.quick;
  const hasTimer=mode!=="cancion";
  const counter=window.ScoreCounter.mount({game:mode,inlineId:"gameScoreboard",defaults:["Equipo A","Equipo B"]});
  const history=Mazo.deck(mode);
  let own=null;
  const recycle=document.createElement("button");
  recycle.className="alt";recycle.textContent="Reiniciar historial de palabras";
  $("quickStatus").after(recycle);
  let pool=GameWords.local(mode,mode==="stop"?5:mode==="cancion"?100:12);
  let revision=0;
  let letters=[],previousLetter="",time=mode==="antifaz"?10:60,timer=null,deadline=0;
  const blind=mode==="antifaz";
  const length=()=>Math.max(blind?1:10,Math.min(600,Math.floor(Number($("quickDuration")?.value))||(blind?10:60)));
  let wordsLeft=8;
  if(blind){
    try{$("quickDuration").value=localStorage.getItem("games:antifaz:seconds")||10;}catch{}
    time=length();$("quickDuration").value=time;
    const stage=document.querySelector(".challenge-stage");
    stage.addEventListener("click",event=>{
      if(!timer||!wordsLeft||event.target.closest("a,input,select,button:not(#lessWord)"))return;
      if(Date.now()>=deadline)return tick();
      wordsLeft--;
      if(!wordsLeft)notice("Se acabaron las pistas. Puede responder hasta que termine el tiempo.");
      render();
    });
    $("restoreWord").onclick=()=>{
      if(!timer||wordsLeft>=8)return;
      if(Date.now()>=deadline)return tick();
      wordsLeft++;notice("");render();
    };
  }
  const format=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
  const notice=s=>{if($("quickStatus"))$("quickStatus").textContent=s;};
  function letter(){
    const alphabet="ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
    if(!letters.length){
      letters=Mazo.mix(alphabet);
      if(letters.at(-1)===previousLetter)letters.unshift(letters.pop());
    }
    const next=letters.pop();
    previousLetter=next;
    $("stopLetter").textContent=next;
  }
  function select(items){
    wordsLeft=8;
    pool=history.fresh(items);
    recycle.hidden=!!pool.length;
    $("quickNext").disabled=!pool.length;
    if(!pool.length){
      if(document.body.classList.contains("presenting"))$("quickExit").click();
      notice("No quedan opciones nuevas. Añade más o reinicia el historial.");
      return;
    }
    if(mode==="stop")history.mark(...pool.map(item=>item.word));
    else history.mark(pool[0].word);
  }
  recycle.addEventListener("click",async ()=>{
    if(!await history.reset())return;
    notice("");time=length();
    select(own||GameWords.local(mode,mode==="stop"?5:12));render();
  });
  function render(){
    if(blind){
      $("limitText").textContent=length()+(length()===1?" segundo":" segundos")+" u ocho palabras";
      $("wordCount").textContent=wordsLeft+(wordsLeft===1?" palabra":" palabras");
      $("lessWord").disabled=!timer||wordsLeft===0;
      $("restoreWord").disabled=!timer||wordsLeft===8;
      $("quickDuration").disabled=!!timer;
    }
    if(mode==="stop"){
      const list=$("stopCategories");list.replaceChildren();
      for(const item of pool){const li=document.createElement("li");li.textContent=item.word;list.append(li);}
    } else {
      $("quickWord").textContent=pool[0]?.word||"Lista terminada";
    }
    $("quickClock") && ($("quickClock").textContent=format(Math.ceil(time)));
    if($("quickStart"))$("quickStart").textContent=(!timer&&time>0&&time<length())?"Reanudar":"Iniciar turno";
    if($("quickHit"))$("quickHit").disabled=!timer||!pool.length;
    if($("quickTeam"))$("quickTeam").textContent=counter.active().name;
    if($("quickHits"))$("quickHits").textContent=counter.get().players.reduce((sum,p)=>sum+p.score,0);
    if($("quickStart"))$("quickStart").disabled=Boolean(timer)||time===0||!pool.length;
    if($("quickPause"))$("quickPause").disabled=!timer;
  }
  function pause(){
    if(timer){time=Math.max(0,(deadline-Date.now())/1000);clearInterval(timer);timer=null;}
    render();
  }
  function tick(){
    time=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    CuentaSonora.tick(time);
    if(time===0){pause();notice("Tiempo agotado.");}
    else $("quickClock").textContent=format(Math.ceil(time));
  }
  function next(){
    revision++;notice("");
    pause();
    if(mode==="stop")letter();
    else{
      const pending=history.fresh(pool.slice(1));
      select(pending.length||own?pending:GameWords.local(mode,mode==="cancion"?100:12));
    }
    time=length();render();
  }
  $("changeTeam")?.addEventListener("click",()=>counter.next());
  $("quickNext").addEventListener("click",next);
  if(hasTimer){
    $("quickStart").addEventListener("click",()=>{
      if(timer||time===0||!pool.length)return;
      revision++;notice("");deadline=Date.now()+time*1000;CuentaSonora.start(time);timer=setInterval(tick,180);render();
    });
    $("quickPause").addEventListener("click",()=>Date.now()>=deadline?tick():pause());
    document.addEventListener("visibilitychange",()=>{if(!document.hidden&&timer)tick();});
  }
  $("quickHit")?.addEventListener("click",()=>{
    if(!timer)return;
    if(Date.now()>=deadline)return tick();
    counter.score(1);next();
  });
  $("quickDuration")?.addEventListener("change",()=>{pause();time=length();$("quickDuration").value=time;wordsLeft=8;if(blind)try{localStorage.setItem("games:antifaz:seconds",String(time));}catch{}notice("");render();});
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
    revision++;notice("");pause();own=values.map(word=>({word,category:"",clue:""}));select(own);time=length();
    if(mode==="stop")letter();
    render();$("quickSettings").open=false;document.querySelector(".challenge-stage").scrollIntoView({block:"start"});manualStatus.textContent="Contenido personalizado cargado.";
  });
  if(mode!=="cancion"){
    const ai=document.createElement("button");
    ai.className="alt smallbtn";ai.type="button";ai.textContent="Generar con IA";
    $("quickSettings").append(ai);
    ai.addEventListener("click",()=>generate(true,ai));
  }
  $("quickGenerate").addEventListener("click",()=>generate(false,$("quickGenerate")));
  async function generate(useAI,button){
    pause();const request=++revision;
    button.disabled=true;
    notice("Preparando contenido…");
    const answer=!useAI
      ?{items:GameWords.local(mode,mode==="stop"?5:mode==="cancion"?100:12),offline:false}
      :await GameWords.prepare(mode,mode==="stop"?5:12);
    button.disabled=false;
    if(request!==revision)return;
    pause();
    own=null;select(answer.items);time=length();
    if(mode==="stop")letter();
    render();
    if(pool.length)notice(answer.offline?"Se utilizaron las palabras incluidas.":"Nueva ronda preparada.");
  }
  if(mode==="prohibida"){
    const stage=$("quickStage");
    const close=()=>{
      document.body.classList.remove("presenting");
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    };
    $("quickFull").addEventListener("click",()=>{
      if(!pool.length)return;
      document.body.classList.add("presenting");
      stage.requestFullscreen?.().catch(()=>{});
    });
    $("quickExit").addEventListener("click",event=>{event.stopPropagation();close();});
    stage.addEventListener("click",event=>{
      if(!document.body.classList.contains("presenting")||event.target.closest("#quickExit"))return;
      if(!pool.length)return close();
      if(timer)pause();
      else if(!time){next();}
      else if(time){revision++;notice("");deadline=Date.now()+time*1000;CuentaSonora.start(time);timer=setInterval(tick,180);render();}
    });
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("presenting"))close();});
    document.addEventListener("fullscreenchange",()=>{
      if(!document.fullscreenElement)document.body.classList.remove("presenting");
    });
  }
  select(pool);
  if(mode==="stop")letter();
  render();
  let active=counter.active().id;
  counter.subscribe(()=>{
    const changed=counter.active().id!==active;
    active=counter.active().id;
    if(changed&&pool.length&&["antifaz","prohibida","dobles"].includes(mode))next();
    else render();
  });
})();
