(() => {
  const $=id=>document.getElementById(id);
  const history=Mazo.deck("papelito");
  const examples=[...window.Vocabulario,"Astronauta","Pingüino","Pirata","Ascensor","Microscopio","Volcán","Dragón",
    "Arcoíris","Brújula","Bailarín","Mimo","Rey","Paraguas","Bicicleta","Superhéroe",
    "Mariposa","Helicóptero","Magia","Cocodrilo","Futbolista","Biblioteca","Robots",
    "Cámara","Tortuga","Piano","Castillo","Caracol","Detective","Guante","Cohete",
    "Guitarra","Héroe","Sombrero","Científico","Estrella","Panadero","Delfín","Montaña",
    "Espantapájaros","Película"];
  const labels=["Descripción libre","Una sola palabra","Mímica"];
  const hints=["Describe libremente sin decir la palabra ni ninguna parte de ella.",
    "Da exactamente una palabra como pista. Puedes pasar.",
    "Solo mímica, sin sonidos ni palabras."];
  let revision=0,paused=false;
  let deck=[],inBowl=[],round=0,time=60,timer=null,deadline=0,finished=false;
  const counter=window.ScoreCounter.mount({game:"papelito",inlineId:"gameScoreboard",defaults:["Equipo A","Equipo B"],mode:"teams"});
  const secs=()=>Math.max(15,Math.min(300,Math.floor(Number($("paDuration").value))||60));
  const format=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
  const parse=text=>[...new Set(text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean))];
  const shuffle=a=>{const items=[...a];for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;};
  $("paManual").value=(()=>{try{return localStorage.getItem("games-papelito-manual")||""}catch{return""}})();
  const updateManual=()=>{
    const n=parse($("paManual").value).length;
    $("paManualCount").textContent=n?n+" papelitos propios escritos.":"Escribe todas las palabras o frases que quieras utilizar.";
  };
  $("paManual").addEventListener("input",updateManual);
  updateManual();
  function draw(){
    $("paRound").textContent=finished?"Partida finalizada":"Ronda "+(round+1)+" · "+labels[round];
    $("paRemaining").textContent=inBowl.length+" de "+deck.length+" papelitos restantes";
    $("paPhase").textContent="Ronda "+(round+1)+" de 3";
    $("paTeam").textContent=counter.active().name;
    $("paWord").textContent=finished?"Partida terminada":timer?inBowl[0]:!time?"Tiempo agotado":paused?"Pausa":"Todo listo";
    $("paTime").textContent=format(Math.ceil(time));
    const active=!finished&&time>0&&inBowl.length>0;
    $("paHit").disabled=!active||!timer;
    $("paPass").hidden=round!==1||finished;
    $("paPass").disabled=!active||!timer||inBowl.length<2;
    $("paStart").textContent=paused?"Reanudar":"Iniciar turno";
    $("paStart").disabled=!active||Boolean(timer);
    $("paPause").disabled=!timer;
    $("paNext").disabled=finished;
  }
  function pause(){
    if(timer){time=Math.max(0,(deadline-Date.now())/1000);paused=time>0;clearInterval(timer);timer=null;}
    draw();
  }
  function tick(){
    time=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    CuentaSonora.tick(time);
    if(!time){pause();$("paStatus").textContent="Tiempo agotado. Es turno del otro equipo.";}
    else $("paTime").textContent=format(Math.ceil(time));
  }
  function begin(list){
    const chosen=history.fresh(list);
    if(chosen.length<4){$("paSetupStatus").textContent="Necesitas cuatro papelitos nuevos. Agrega más o reinicia el historial.";return;}
    $("paSetupStatus").textContent="";history.mark(...chosen);
    pause();
    revision++;paused=false;deck=chosen;inBowl=shuffle(deck);round=0;counter.reset(false);
    time=secs();finished=false;
    $("paSetup").hidden=true;$("paGame").hidden=false;$("paEnd").hidden=true;
    $("paStatus").textContent=hints[0];draw();
  }
  const recycle=document.createElement("button");
  recycle.className="alt smallbtn";recycle.textContent="Reiniciar historial de papelitos";
  recycle.addEventListener("click",async ()=>{if(await history.reset())$("paSetupStatus").textContent="Historial reiniciado.";});
  $("paSetupStatus").after(recycle);
  $("paOwn").addEventListener("click",()=>{
    const words=parse($("paManual").value);
    if(words.length<4){$("paSetupStatus").textContent="Escribe al menos cuatro papelitos, uno por línea.";return;}
    try{localStorage.setItem("games-papelito-manual",words.join("\n"));}catch{}
    begin(words);
  });
  $("paLocal").addEventListener("click",()=>begin(history.fresh(shuffle(examples)).slice(0,Math.max(4,Math.min(examples.length,Number($("paCount").value)||20)))));
  $("paGenerate").addEventListener("click",async()=>{
    const request=++revision;
    const button=$("paGenerate");button.disabled=true;$("paSetupStatus").textContent="Preparando papelitos…";
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000);
    const amount=Math.max(4,Math.min(40,Number($("paCount").value)||20));
    let words=[];
    try {
      const response=await fetch("https://games-gemini.mbckp-at.workers.dev",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({mode:"papelito",count:Math.min(15,amount),level:"medio"}),signal:controller.signal});
      const data=await response.json();
      if(response.ok&&Array.isArray(data.items))words=data.items.map(x=>x.word).filter(Boolean);
    }catch{}finally{clearTimeout(timeout);button.disabled=false;}
    if(request!==revision)return;
    words=history.fresh([...words,...shuffle(examples)],amount);
    begin(words);

  });
  $("paHit").addEventListener("click",()=>{
    if(!timer||finished||!inBowl.length)return;
    if(Date.now()>=deadline)return tick();
    counter.score(1);inBowl.shift();
    if(!inBowl.length){
      pause();
      if(round===2){
        finished=true;
        const standings=counter.get().players.sort((a,b)=>b.score-a.score);
        const winner=standings[1]&&standings[0].score===standings[1].score
          ?"Empate": "Gana "+standings[0].name;
        $("paStatus").textContent="¡Terminó la tercera ronda!";
        $("paEnd").textContent=winner+" · "+standings.map(p=>p.name+": "+p.score).join(" · ");
        $("paEnd").hidden=false;
      } else {
        paused=false;round++;inBowl=shuffle(deck);counter.next();time=secs();
        $("paStatus").textContent="Se repusieron los mismos "+deck.length+" papelitos. "+hints[round];
      }
    }
    draw();
  });
  $("paPass").addEventListener("click",()=>{
    if(!timer||round!==1||inBowl.length<2)return;
    if(Date.now()>=deadline)return tick();
    inBowl.push(inBowl.shift());draw();
  });
  $("paStart").addEventListener("click",()=>{
    if(timer||finished||!time)return;
    paused=false;$("paStatus").textContent=hints[round];
    deadline=Date.now()+time*1000;CuentaSonora.start(time);timer=setInterval(tick,180);draw();
  });
  $("paPause").addEventListener("click",pause);
  $("paNext").addEventListener("click",()=>{
    if(finished)return;
    if((timer||paused||!time)&&inBowl.length>1)inBowl.push(inBowl.shift());
    pause();paused=false;counter.next();time=secs();$("paStatus").textContent=hints[round];draw();
  });
  $("paManage").addEventListener("click",()=>counter.open());
  counter.subscribe(draw);
  $("paEdit").addEventListener("click",async ()=>{
    if(!await GamesUI.confirm("¿Volver a preparar los papelitos y reiniciar el marcador?"))return;
    pause();$("paManual").value=deck.join("\n");updateManual();
    $("paGame").hidden=true;$("paSetup").hidden=false;$("paManual").focus();
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&timer)pause();});
})();
