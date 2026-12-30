(() => {
  const palette=["#386be9","#e2534c","#56ae70","#f3a137","#9b4ac8","#12b9d1","#ee6f9e","#788ea9","#80bd5e","#ce7660"];
  const escape=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const icon={
    plus:'<path d="M12 5v14M5 12h14"/>',
    minus:'<path d="M5 12h14"/>',
    trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6m4-6v6"/>',
    restart:'<path d="M3 11a9 9 0 1 1 2.8 6.4M3 4v7h7"/>',
    trophy:'<path d="M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H4v3a4 4 0 0 0 4 4m9-7h3v3a4 4 0 0 1-4 4M12 15v4m-5 2h10"/>'
  };
  const svg=name=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icon[name]+'</svg>';
  const make=(tag,attrs={})=>{const el=document.createElement(tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
  const get=(key)=>{try{return JSON.parse(localStorage.getItem(key)||"null")}catch{return null}};
  const put=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
  const uuid=()=>Math.random().toString(36).slice(2,10);
  function mount({game,inlineId,defaults=["Equipo A","Equipo B"],mode="teams",onChange,targetScore=Infinity,canAward=()=>true,onAward,onReset}){
    if(!game)return null;
    const q=new URLSearchParams(location.search);
    const matchId=q.get("partida")||"";
    const eventId=q.get("olimpiada")||"";
    const key="games-score-v1:"+game+(matchId?":match:"+matchId:"");
    const saved=get(key);
    let linkedCompetitors=null;
    if(matchId&&eventId){
      try{
        const event=JSON.parse(localStorage.getItem("games-olympiads:event:"+eventId)||"null");
        const match=event?.matches?.find(x=>x.id===matchId);
        if(match&&match.gameId===game){
          linkedCompetitors=match.competitorIds.map(id=>event.competitors.find(p=>p.id===id)).filter(Boolean);
        }
      }catch{}
    }
    const fresh=(names,kind)=>({
      version:1,game,mode:kind,active:0,
      players:names.map((name,i)=>({id:uuid(),name,color:palette[i%palette.length],score:0}))
    });
    let state=saved&&Array.isArray(saved.players)&&saved.players.length>0&&saved.players.length<=32
      ?saved:fresh(linkedCompetitors?.length?linkedCompetitors.map(p=>p.name):defaults,linkedCompetitors?.some(p=>p.type==="team")?"teams":mode);
    if(!saved&&game==="charadas"){
      try{
        const old=JSON.parse(sessionStorage.getItem("games-charadas")||"null");
        if(old&&Array.isArray(old.scores)&&old.scores.length===2){
          state.players.forEach((p,i)=>{p.name=old.names?.[i]||p.name;p.score=Math.max(0,Number(old.scores[i])||0)});
          state.active=old.turn===1?1:0;
        }
      }catch{}
    }
    state.players=state.players.map((p,i)=>({
      id:String(p.id||uuid()),name:String(p.name||"Participante "+(i+1)).slice(0,36),
      color:palette[i%palette.length],score:Math.max(0,Math.floor(Number(p.score)||0))
    }));
    state.active=Math.max(0,Math.min(state.players.length-1,Number(state.active)||0));
    const box=document.getElementById(inlineId||"gameScoreboard");
    const toolbar=document.querySelector(".top-right");
    let modal;
    const snapshot=()=>JSON.parse(JSON.stringify(state));
    const active=()=>state.players[state.active]||state.players[0];
    const persist=()=>put(key,state);
    const notify=()=>{persist();draw();if(typeof onChange==="function")onChange(snapshot())};
    const hasWinner=()=>state.players.some(p=>p.score>=targetScore);
    const awardAllowed=()=>!hasWinner()&&canAward();
    const score=(delta,id=active().id)=>{
      const p=state.players.find(item=>item.id===id);
      if(!p)return;
      const amount=Number(delta);
      if(!Number.isFinite(amount)||(amount>0&&!awardAllowed()))return;
      p.score=Math.min(targetScore,Math.max(0,p.score+amount));
      if(amount>0&&typeof onAward==="function")onAward(p.id,p.score);
      notify();
    };
    const next=()=>{state.active=(state.active+1)%state.players.length;notify()};
    const setActive=id=>{const i=state.players.findIndex(p=>p.id===id);if(i!==-1){state.active=i;notify()}};
    const reset=async(ask=true)=>{
      if(ask&&!await GamesUI.confirm("¿Poner todas las puntuaciones a cero?"))return false;
      state.players.forEach(p=>p.score=0);state.active=0;onReset?.();notify();return true;
    };
    const quickReset=make("button",{type:"button",class:"alt smallbtn score-clear","aria-label":"Reiniciar marcador"});
    quickReset.innerHTML=svg("restart")+" Reiniciar marcador";
    quickReset.addEventListener("click",async ()=>{
      if(!await GamesUI.confirm("¿Poner los puntos a cero sin cambiar el turno?"))return;
      state.players.forEach(p=>p.score=0);onReset?.();notify();
    });
    // Keep the scoreboard title and its two actions together. The existing
    // participant button is moved, not recreated, so its listener/ID survives.
    if(box){
      const previous=box.previousElementSibling;
      const heading=previous?.matches("h2")?previous:previous?.matches(".row.between")?previous.querySelector(":scope > h2"):null;
      if(heading){
        const header=make("div",{class:"sc-section-heading"});
        const actions=make("div",{class:"sc-header-actions",role:"group","aria-label":"Acciones del marcador"});
        const existing=heading===previous?[]:Array.from(previous.querySelectorAll(":scope > button"));
        previous.before(header);
        header.append(heading,actions);
        existing.forEach(button=>actions.append(button));
        if(existing.length){
          header.classList.add("sc-section-heading--paired");
          quickReset.innerHTML=svg("restart")+' <span>Reiniciar</span>';
          quickReset.title="Reiniciar marcador";
        }
        actions.append(quickReset);
        if(previous!==heading&&!previous.children.length)previous.remove();
      }else box.before(quickReset);
    }else document.querySelector(".challenge-stage")?.after(quickReset);
    const card=(p,i,editor=false)=>`
      <article class="sc-card ${state.active===i?"is-active":""}" style="--sc-accent:${p.color}">
        <div class="sc-head">
          <span class="sc-dot" aria-hidden="true"></span>
          ${editor?`<input class="sc-name-input" data-score-name="${p.id}" maxlength="36" aria-label="Nombre del participante" value="${escape(p.name)}">`:`<button type="button" class="sc-name-button" data-score-action="active" data-id="${p.id}" title="Seleccionar turno">${escape(p.name)}${state.active===i?'<span class="sc-turn-indicator">Turno</span>':""}</button>`}
          ${editor?`<button class="sc-tiny" type="button" data-score-action="remove" data-id="${p.id}" aria-label="Eliminar ${escape(p.name)}" ${state.players.length===1?"disabled":""}>${svg("trash")}</button>`:""}
        </div>
        <div class="sc-number-row">
          ${editor?`<button class="sc-tiny" type="button" data-score-action="zero" data-id="${p.id}" aria-label="Reiniciar puntos de ${escape(p.name)}">${svg("restart")}</button>`:""}
          <button type="button" class="sc-change sc-minus" data-score-action="minus" data-id="${p.id}" aria-label="Restar un punto a ${escape(p.name)}">${svg("minus")}</button>
          <strong class="sc-value" ${p.score>99?"data-wide":""} aria-label="${p.score} puntos">${p.score}</strong>
          <button type="button" class="sc-change sc-plus" data-score-action="plus" data-id="${p.id}" aria-label="Sumar un punto a ${escape(p.name)}" ${awardAllowed()?"":"disabled"}>${svg("plus")}</button>
        </div>
      </article>`;
    function draw(){
      if(box){
        box.classList.add("sc-grid");
        box.innerHTML=state.players.map((p,i)=>card(p,i)).join("");
      }
      if(modal){
        modal.querySelector("#scTitle").textContent=game==="charadas"?"Marcador de Charadas":"Marcador";
        modal.querySelector("#scModeTeams").setAttribute("aria-pressed",String(state.mode==="teams"));
        modal.querySelector("#scModeIndividual").setAttribute("aria-pressed",String(state.mode==="individual"));
        modal.querySelector("#scRows").innerHTML=state.players.map((p,i)=>card(p,i,true)).join("");
        modal.querySelector("#scNewName").placeholder=state.mode==="individual"?"Nombre de la persona":"Nombre del equipo";
        modal.querySelector("#scAddLabel").textContent=state.mode==="individual"?"Añadir persona":"Añadir equipo";
      }
    }
    async function actionHandler(event){
      const target=event.target.closest("[data-score-action]");
      if(!target)return;
      const {scoreAction:action,id}=target.dataset;
      if(action==="plus")score(1,id);
      if(action==="minus")score(-1,id);
      if(action==="active")setActive(id);
      if(action==="zero"){
        if(await GamesUI.confirm("¿Reiniciar los puntos de este participante?")){
          state.players.find(x=>x.id===id).score=0;notify();
        }
      }
      if(action==="remove"){
        if(state.players.length<=1||!await GamesUI.confirm("¿Quitar este participante del marcador?"))return;
        const current=active().id;
        state.players=state.players.filter(x=>x.id!==id);
        state.active=current===id?Math.min(state.active,state.players.length-1):state.players.findIndex(p=>p.id===current);
        notify();
      }
    }
    box?.addEventListener("click",actionHandler);
    if(toolbar){
      const open=make("button",{"type":"button","class":"sc-toolbar-button","aria-label":"Abrir marcador","title":"Marcador"});
      open.innerHTML=svg("trophy");
      const settings=toolbar.querySelector(".settings-toggle");
      toolbar.insertBefore(open,settings);
      const dialog=make("dialog",{"class":"sc-dialog","aria-label":"Marcador de puntos"});
      dialog.innerHTML=`
        <div class="sc-dialog-head"><div><small>CONTROL DE PUNTOS</small><h2 id="scTitle">Marcador</h2></div>
          <button type="button" id="scClose" class="sc-close" aria-label="Cerrar marcador">${GamesUI.icon("close")}</button></div>
        <div class="sc-dialog-body">
          <div class="sc-mode" role="group" aria-label="Modalidad del marcador">
            <button type="button" id="scModeTeams" aria-pressed="true">Equipos</button>
            <button type="button" id="scModeIndividual" aria-pressed="false">Personas</button>
          </div>
          <div id="scRows" class="sc-grid"></div>
          <form id="scAddForm" class="sc-add-form">
            <input id="scNewName" maxlength="36" autocomplete="off" aria-label="Nombre nuevo">
            <button type="submit" id="scAddLabel" class="alt">Añadir equipo</button>
          </form>
          <div class="sc-dialog-footer"><button type="button" id="scResetAll" class="sc-reset-all">Reiniciar puntos</button><button type="button" id="scSendOlympiad" class="alt">Registrar en Olimpiada</button><button type="button" id="scDone">Listo</button></div>
        </div>`;
      document.body.append(dialog);modal=dialog;
      open.addEventListener("click",()=>{draw();modal.showModal()});
      dialog.querySelector("#scClose").addEventListener("click",()=>modal.close());
      dialog.querySelector("#scDone").addEventListener("click",()=>modal.close());
      dialog.addEventListener("click",e=>{if(e.target===dialog)modal.close()});
      dialog.addEventListener("close",()=>open.focus({preventScroll:true}));
      dialog.addEventListener("click",actionHandler);
      dialog.addEventListener("change",e=>{
        if(e.target.matches("[data-score-name]")){
          const p=state.players.find(x=>x.id===e.target.dataset.scoreName);
          if(p){p.name=e.target.value.trim()||p.name;e.target.value=p.name;persist();if(box)box.innerHTML=state.players.map((p,i)=>card(p,i)).join("");if(onChange)onChange(snapshot());}
        }
      });
      dialog.querySelector("#scModeTeams").addEventListener("click",()=>changeMode("teams"));
      dialog.querySelector("#scModeIndividual").addEventListener("click",()=>changeMode("individual"));
      dialog.querySelector("#scAddForm").addEventListener("submit",e=>{
        e.preventDefault();
        if(state.players.length>=32)return;
        const input=dialog.querySelector("#scNewName");
        const name=input.value.trim()||(state.mode==="individual"?"Persona ":"Equipo ")+(state.players.length+1);
        state.players.push({id:uuid(),name:name.slice(0,36),color:palette[state.players.length%palette.length],score:0});
        notify();
        dialog.querySelector("#scNewName").value="";
        dialog.querySelector("#scNewName").focus();
      });
      dialog.querySelector("#scResetAll").addEventListener("click",()=>reset());
      dialog.querySelector("#scSendOlympiad").addEventListener("click",()=>{
        const url=new URL("./olimpiada.html",location.href);
        const destination=eventId||(()=>{try{return JSON.parse(localStorage.getItem("games-olympiads:active:v1"))}catch{return""}})();
        if(destination)url.searchParams.set("id",destination);
        if(matchId)url.searchParams.set("partida",matchId);
        url.searchParams.set("import",game);
        window.location.assign(url.href);
      });
    }
    async function changeMode(mode){
      if(state.mode===mode)return;
      if(!await GamesUI.confirm("¿Cambiar la modalidad? Se reiniciarán los participantes y las puntuaciones de este juego."))return;
      state=fresh(mode==="teams"?["Equipo A","Equipo B"]:["Persona 1","Persona 2"],mode);
      onReset?.();notify();
    }
    draw();persist();
    return {get:snapshot,active,score,next,setActive,reset,refresh:draw,open:()=>modal?.showModal(),subscribe:fn=>{onChange=fn},mode:()=>state.mode};
  }
  window.ScoreCounter={mount};
})();
