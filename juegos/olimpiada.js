(() => {
  const C=window.OlympiadCore,S=window.OlympiadStore;
  const $=id=>document.getElementById(id);
  const esc=C.esc, date=C.date;
  const tabs=["resumen","participantes","pruebas","clasificacion","historial","ajustes"];
  let tab="resumen",editCompetitor=null,editMatch=null,sort="points",toastTimer=null;
  let previousState="";
  const state=()=>S.event;
  const canEdit=()=>Boolean(state()&&!S.readonly&&!S.conflict&&state().status!=="closed");
  const findCompetitor=id=>state()?.competitors.find(x=>x.id===id);
  const findMatch=id=>state()?.matches.find(x=>x.id===id);
  const clean=value=>String(value??"").trim();
  const number=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
  const styleColor=id=>C.colors[Math.abs(String(id).split("").reduce((a,c)=>a+c.charCodeAt(0),0))%C.colors.length];
  function notify(message){
    const toast=$("toast");toast.textContent=message;toast.classList.add("is-visible");
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("is-visible"),3300);
  }
  function navigate(next){
    tab=next;
    tabs.forEach(name=>{
      $("tab-"+name).hidden=name!==next;
      const button=document.querySelector('[data-tab="'+name+'"]');
      button.setAttribute("aria-selected",String(name===next));
    });
    renderTab();
  }
  function updateUrl(){
    if(!S.id)return;
    const url=new URL(location.href);
    url.searchParams.set("id",S.id);
    url.searchParams.delete("import");
    url.searchParams.delete("partida");
    history.replaceState(null,"",url.pathname+url.search);
  }
  function statusLabel(status){return {draft:"Borrador",active:"Activa",closed:"Cerrada"}[status]||"Borrador";}
  function syncBar(){
    $("syncStatus").textContent=S.status;
    $("syncStatus").classList.toggle("is-error",Boolean(S.error||S.conflict));
    $("conflictBanner").hidden=!S.conflict;
  }
  function render(force=false){
    const ev=state();
    $("emptyView").hidden=Boolean(ev);
    $("eventView").hidden=!ev;
    syncBar();
    if(!ev)return;
    const serialized=JSON.stringify(ev);
    if(!force&&previousState===serialized)return;
    previousState=serialized;
    const options=S.index.map(row=>`<option value="${esc(row.id)}" ${row.id===S.id?"selected":""}>${esc(row.name)}</option>`).join("");
    $("eventSelect").innerHTML=options;
    $("eventName").textContent=ev.name;
    $("eventDescription").textContent=ev.description||"Gestiona los juegos y los resultados de esta competición.";
    $("eventStatus").textContent=statusLabel(ev.status);
    $("eventStatus").className="oly-status"+(ev.status==="closed"?" is-closed":ev.status==="draft"?" is-draft":"");
    renderTab();
    S.schedule();
  }
  function renderTab(){
    if(!state())return;
    if(tab==="resumen")overview();
    if(tab==="participantes")participants();
    if(tab==="pruebas")matches();
    if(tab==="clasificacion")ranking();
    if(tab==="historial")historyPanel();
    if(tab==="ajustes")settings();
  }
  function overview(){
    const ev=state(),stand=C.standings(ev);
    const closed=ev.matches.filter(x=>x.status==="closed").length;
    const metrics=[
      ["Participantes",ev.competitors.filter(x=>x.active!==false).length],
      ["Pruebas",ev.matches.length],["Finalizadas",closed],
      ["En curso",ev.matches.length-closed]
    ];
    $("overviewMetrics").innerHTML=metrics.map(([label,value])=>`<div class="oly-stat"><strong>${value}</strong><span>${label}</span></div>`).join("");
    $("overviewTable").innerHTML=stand.length?stand.slice(0,5).map((row,i)=>`<div class="oly-row between" style="padding:10px 0;border-bottom:1px solid #334153"><span>${i+1}. ${esc(row.name)}</span><strong>${row.points} pts.</strong></div>`).join(""):'<p class="oly-muted">Registra participantes y finaliza pruebas para ver la clasificación.</p>';
    $("recentMatches").innerHTML=ev.matches.length?ev.matches.slice(-5).reverse().map(m=>`<div style="padding:10px 0;border-bottom:1px solid #334153"><strong>${esc(m.title||C.game(m.gameId).name)}</strong><small style="display:block;color:#9eafbf">${m.status==="closed"?"Finalizada":"En curso"} · ${C.game(m.gameId).name}</small></div>`).join(""):'<p class="oly-muted">Todavía no se han creado pruebas.</p>';
    for(const id of ["overviewAddPlayer","overviewAddMatch"])$(id).disabled=!canEdit();
  }
  function participants(){
    const ev=state(),allowed=canEdit();
    $("competitorType").disabled=!allowed;
    $("competitorName").disabled=!allowed;
    $("competitorMembers").disabled=!allowed;
    $("competitorSave").disabled=!allowed;
    const type=$("competitorType").value;
    $("membersLabel").hidden=type!=="team";
    $("competitorList").innerHTML=ev.competitors.length?ev.competitors.map((p,i)=>{
      const matches=ev.matches.filter(m=>m.competitorIds.includes(p.id)).length;
      return `<article class="oly-competitor" ${p.active===false?'style="opacity:.62"':""}>
       <div class="oly-competitor-title"><span class="oly-dot" style="background:${esc(p.color||C.colors[i%10])}"></span><h3>${esc(p.name)}</h3></div>
       <p class="secondary">${p.type==="team"?"Equipo":"Persona"}${p.members?.length?" · "+p.members.length+" integrantes":""}${p.active===false?" · Archivado":""} · ${matches} pruebas</p>
       ${p.members?.length?`<p class="secondary">${esc(p.members.join(", "))}</p>`:""}
       <div class="oly-row">${p.active!==false&&allowed?`<button type="button" class="oly-small-action" data-part-action="edit" data-id="${esc(p.id)}">Editar</button><button type="button" class="oly-small-action warn" data-part-action="remove" data-id="${esc(p.id)}">${matches?"Archivar":"Eliminar"}</button>`:""}
       ${p.active===false&&allowed?`<button type="button" class="oly-small-action" data-part-action="restore" data-id="${esc(p.id)}">Restaurar</button>`:""}</div></article>`;
    }).join(""):'<p class="oly-muted">Aún no hay participantes. Añade personas o equipos.</p>';
  }
  function addPlayer(event){
    event.preventDefault();
    if(!canEdit())return;
    const name=clean($("competitorName").value);
    const type=$("competitorType").value;
    const members=type==="team"?[...new Set($("competitorMembers").value.split(/\r?\n/).map(clean).filter(Boolean))]:[];
    if(!name){$("competitorMsg").textContent="Escribe un nombre.";return;}
    if(state().competitors.some(x=>x.id!==editCompetitor&&x.active!==false&&C.norm(x.name)===C.norm(name))){
      $("competitorMsg").textContent="Ya existe un participante con ese nombre.";return;
    }
    const original=editCompetitor?findCompetitor(editCompetitor):null;
    const newId=original?.id||C.uid();
    S.change(ev=>{
      if(original){Object.assign(findCompetitor(newId),{name,type,members});}
      else ev.competitors.push({id:newId,name,type,members,color:C.colors[ev.competitors.length%10],active:true});
      C.audit(ev,original?"participant_updated":"participant_added",(original?"Modificado: ":"Añadido: ")+name);
    });
    editCompetitor=null;
    $("competitorForm").reset();$("competitorCancel").hidden=true;
    $("competitorSave").textContent="Añadir participante";$("competitorMsg").textContent="";
    render(true);
  }
  async function participantAction(event){
    const button=event.target.closest("[data-part-action]");if(!button||!canEdit())return;
    const p=findCompetitor(button.dataset.id);if(!p)return;
    if(button.dataset.partAction==="edit"){
      editCompetitor=p.id;
      $("competitorType").value=p.type;$("competitorName").value=p.name;
      $("competitorMembers").value=(p.members||[]).join("\n");
      $("membersLabel").hidden=p.type!=="team";
      $("competitorSave").textContent="Guardar cambios";
      $("competitorCancel").hidden=false;
      $("competitorName").focus();return;
    }
    const refs=state().matches.some(m=>m.competitorIds.includes(p.id));
    if(button.dataset.partAction==="remove"){
      if(!await GamesUI.confirm(refs?"Este participante figura en pruebas anteriores. ¿Archivarlo sin borrar sus resultados?":"¿Eliminar este participante?"))return;
      S.change(ev=>{
        if(refs)findCompetitor(p.id).active=false;
        else ev.competitors=ev.competitors.filter(x=>x.id!==p.id);
        C.audit(ev,refs?"participant_archived":"participant_removed",(refs?"Archivado: ":"Eliminado: ")+p.name);
      });
    }
    if(button.dataset.partAction==="restore")S.change(ev=>{
      findCompetitor(p.id).active=true;C.audit(ev,"participant_restored","Restaurado: "+p.name);
    });
    render(true);
  }
  const gameOptions=()=>C.games.map(game=>`<option value="${esc(game.id)}">${esc(game.name)}</option>`).join("");
  function matches(){
    const ev=state(),allowed=canEdit();
    $("matchGame").disabled=!allowed;$("matchTitle").disabled=!allowed;
    $("matchForm").querySelector('button[type="submit"]').disabled=!allowed;
    const participants=ev.competitors.filter(x=>x.active!==false);
    $("matchCompetitors").innerHTML=participants.length?participants.map(p=>`<label class="oly-check"><input type="checkbox" class="match-part" value="${esc(p.id)}" ${allowed?"checked":"disabled"}><span>${esc(p.name)}</span></label>`).join(""):'<p class="secondary">Añade al menos dos participantes antes de crear pruebas.</p>';
    const filter=$("matchFilter").value;
    const matching=ev.matches.filter(m=>filter==="all"||m.status===filter).slice().reverse();
    $("matchList").innerHTML=matching.length?matching.map(m=>matchCard(m,allowed)).join(""):'<p class="oly-muted">No hay pruebas que coincidan con el filtro.</p>';
  }
  function matchCard(m,allowed){
    const ev=state(),editing=editMatch===m.id;
    const names=m.competitorIds.map(id=>findCompetitor(id)?.name||"Participante retirado");
    const scores=m.entries||[];
    const status=m.status==="closed";
    const tags=status?C.scoreMatch(ev,m).sort((a,b)=>a.position-b.position):scores;
    const results=tags.map(e=>{
      const name=findCompetitor(e.competitorId)?.name||"Participante";
      return `<span>${esc(name)}: ${Number(e.rawScore)||0}${status&&e.position===1?" · "+(e.outcome==="draw"?"Empate":"Ganador"):""}</span>`;
    }).join("");
    const g=C.game(m.gameId);
    let href=g.url||"./marcador.html";
    if(href.startsWith("./")){
      const url=new URL(href,location.href);
      url.searchParams.set("olimpiada",ev.id);
      url.searchParams.set("partida",m.id);href=url.href;
    }
    const sourceLabel=m.source==="marcador"?" · Importado del marcador":"";
    const editor=editing?`
      <div class="oly-score-editor"><p class="secondary">Anota el resultado de cada participante. El marcador puede importarse desde este navegador.</p>
      <div class="oly-score-grid">${m.competitorIds.map(id=>{
        const entry=scores.find(e=>e.competitorId===id);
        return `<label><span>${esc(findCompetitor(id)?.name||"Participante")}</span><input type="number" min="0" max="1000000" step="1" data-match-score="${esc(id)}" value="${entry?.rawScore??0}"></label>`;
      }).join("")}</div>
      <div class="oly-match-actions">
        ${href.startsWith(location.origin+"/")&& !["contacto","alphabetics"].includes(g.id)?`<button type="button" class="alt" data-match-action="import" data-id="${esc(m.id)}">Importar marcador</button>`:""}
        <button type="button" data-match-action="save" data-id="${esc(m.id)}">${status?"Guardar corrección":"Guardar puntuaciones"}</button>
        ${!status?`<button type="button" data-match-action="close" data-id="${esc(m.id)}">Confirmar resultado</button>`:""}
        <button type="button" class="alt" data-match-action="cancel" data-id="${esc(m.id)}">Cancelar</button>
      </div><p class="secondary" id="matchEditNote">Los puntos solo entran en la clasificación al confirmar la prueba.</p></div>`:"";
    return `<article class="oly-match" data-match="${esc(m.id)}">
      <div class="oly-match-head"><div><div class="oly-match-sub">${esc(g.name)} · ${date(m.createdAt)}${sourceLabel}</div>
        <h3>${esc(m.title||g.name)}</h3><div class="oly-match-sub">${esc(names.join(" · "))}</div></div>
        <span class="oly-match-badge ${status?"":"is-open"}">${status?"Finalizada":"En curso"}</span></div>
      <div class="oly-match-result">${results}</div>
      <div class="oly-match-actions"><a href="${esc(href)}" target="_blank" rel="noopener noreferrer">Abrir ${g.url?"juego":"marcador"}</a>
        ${allowed&&!editing?`<button type="button" class="alt" data-match-action="edit" data-id="${esc(m.id)}">${status?"Corregir":"Anotar resultado"}</button>`:""}
        ${allowed&&status?`<button type="button" class="alt" data-match-action="reopen" data-id="${esc(m.id)}">Reabrir</button>`:""}
        ${allowed&&m.status!=="closed"?`<button type="button" class="alt" data-match-action="delete" data-id="${esc(m.id)}">Eliminar</button>`:""}
      </div>${editor}</article>`;
  }
  function createMatch(event){
    event.preventDefault();if(!canEdit())return;
    const competitors=[...document.querySelectorAll(".match-part:checked")].map(x=>x.value);
    const gameId=$("matchGame").value,title=clean($("matchTitle").value);
    if(competitors.length<2){$("matchMsg").textContent="Selecciona al menos dos participantes.";return;}
    const m={id:C.uid(),gameId,title:title||C.game(gameId).name,createdAt:new Date().toISOString(),
      closedAt:null,status:"ready",competitorIds:competitors,entries:competitors.map(id=>({competitorId:id,rawScore:0})),
      results:[],source:"manual"};
    S.change(ev=>{ev.matches.push(m);C.audit(ev,"match_created","Creada: "+m.title,m.id);});
    $("matchTitle").value="";$("matchMsg").textContent="";
    render(true);
    editMatch=m.id;matches();
    document.querySelector('[data-match="'+m.id+'"]')?.scrollIntoView({behavior:"smooth",block:"center"});
  }
  function importScore(m){
    if(!canEdit())return;
    let snapshot;
    try{snapshot=JSON.parse((m.gameId==="clave"?localStorage.getItem("games-olimpiada:clave:"+m.id):null)||localStorage.getItem("games-score-v1:"+m.gameId+":match:"+m.id)||"null");}catch{}
    if(!snapshot||!Array.isArray(snapshot.players)||!snapshot.players.length){
      notify("No hay marcador de esta prueba guardado en este navegador.");return;
    }
    let count=0;
    const inputs=[...document.querySelectorAll('[data-match="'+m.id+'"] [data-match-score]')];
    for(const input of inputs){
      const p=findCompetitor(input.dataset.matchScore);
      const source=snapshot.players.find(x=>C.norm(x.name)===C.norm(p?.name));
      if(source){input.value=Math.max(0,Math.floor(Number(source.score)||0));count++;}
    }
    if(!count){notify("Los nombres no coinciden. Ajusta manualmente las puntuaciones.");return;}
    const note=$("matchEditNote");
    if(note)note.textContent=count+" puntuaciones precargadas por nombre. Revísalas y confirma; todavía no se han guardado.";
    notify(count+" puntuaciones importadas para revisión.");
  }
  async function editMatchAction(event){
    const button=event.target.closest("[data-match-action]");
    if(!button||!canEdit())return;
    const m=findMatch(button.dataset.id);if(!m)return;
    const action=button.dataset.matchAction;
    if(action==="edit"){editMatch=m.id;matches();return;}
    if(action==="cancel"){editMatch=null;matches();return;}
    if(action==="import"){importScore(m);return;}
    if(action==="delete"){
      if(!await GamesUI.confirm("¿Eliminar esta prueba sin resultados confirmados?"))return;
      S.change(ev=>{ev.matches=ev.matches.filter(x=>x.id!==m.id);C.audit(ev,"match_deleted","Eliminada: "+m.title,m.id);});
      editMatch=null;render(true);return;
    }
    if(action==="reopen"){
      if(!await GamesUI.confirm("¿Reabrir esta prueba? Dejará de contar en la clasificación hasta confirmar el resultado nuevamente."))return;
      S.change(ev=>{
        const prev=JSON.parse(JSON.stringify(m.results||[]));
        m.status="ready";m.closedAt=null;m.results=[];
        C.audit(ev,"match_reopened","Reabierta: "+m.title,m.id,prev,null);
      });
      editMatch=m.id;render(true);return;
    }
    if(action==="save"||action==="close"){
      const area=button.closest("[data-match]");
      const inputs=[...area.querySelectorAll("[data-match-score]")];
      if(inputs.length!==m.competitorIds.length){notify("Faltan resultados para esta prueba.");return;}
      const entries=inputs.map(input=>({competitorId:input.dataset.matchScore,rawScore:Number(input.value)}));
      if(entries.some(x=>!Number.isInteger(x.rawScore)||x.rawScore<0||x.rawScore>1000000)){
        notify("Escribe puntos enteros entre 0 y 1.000.000.");return;
      }
      const closing=action==="close";
      if(closing&&!await GamesUI.confirm("¿Confirmar estos resultados e incorporarlos a la clasificación?"))return;
      S.change(ev=>{
        const prev=m.status==="closed"?JSON.parse(JSON.stringify(m.results)):null;
        m.entries=entries;
        m.source=area.querySelector("#matchEditNote")?.textContent.includes("precargadas")?"marcador":m.source||"manual";
        if(closing){m.status="closed";m.closedAt=new Date().toISOString();}
        if(m.status==="closed")m.results=C.scoreMatch(ev,m);
        const snapshot=m.status==="closed"?JSON.parse(JSON.stringify(m.results)):JSON.parse(JSON.stringify(m.entries));
        C.audit(ev,closing?"match_closed":prev?"match_corrected":"match_scores_saved",
          (closing?"Confirmado: ":prev?"Corregido: ":"Puntuaciones guardadas: ")+m.title,m.id,prev,snapshot);
      });
      editMatch=null;render(true);
      notify(closing?"Resultado confirmado y clasificado.":"Puntuaciones guardadas.");
    }
  }
  function ranking(){
    const ev=state();
    const standings=C.standings(ev);
    const sorted=standings.slice();
    if(sort!=="points")sorted.sort((a,b)=>b[sort]-a[sort]||b.points-a.points||a.name.localeCompare(b.name,"es"));
    let row=0,prev=null;
    const lines=sorted.map((p,i)=>{
      const key=[p.points,p.wins,p.percentage,p.losses].join("/");
      if(key!==prev){row=i+1;prev=key;}
      const percent=Math.round(p.percentage);
      return `<tr><td class="${row===1?"oly-first":""}">${row}</td>
      <td><strong>${esc(p.name)}</strong><small>${p.type==="team"?"Equipo":"Persona"}${p.active?"":" · archivado"}</small></td>
      <td>${p.played}</td><td>${p.wins}</td><td>${p.draws}</td><td>${p.losses}</td>
      <td>${percent}%</td><td><strong>${p.points}</strong></td></tr>`;
    }).join("");
    $("rankingTable").innerHTML=`<thead><tr><th>#</th><th>Participante</th><th>PJ</th><th>V</th><th>E</th><th>D</th><th>Rend.</th><th>Puntos</th></tr></thead><tbody>${lines||'<tr><td colspan="8">Sin participantes registrados.</td></tr>'}</tbody>`;
  }
  function historyPanel(){
    const log=state().history||[];
    $("historyList").innerHTML=log.length?log.slice(0,250).map(item=>`<div class="oly-history-item">
      <strong>${esc(item.detail||item.action)}</strong><small>${date(item.at)} · ${esc(item.author||"Anfitrión")}</small>
      ${item.before||item.after?`<details><summary class="secondary">Ver datos anteriores y nuevos</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px;color:#c5d0dc">${esc(JSON.stringify({anterior:item.before,nuevo:item.after},null,2))}</pre></details>`:""}
    </div>`).join(""):'<p class="oly-muted">Los cambios y resultados confirmados aparecerán aquí.</p>';
  }
  function settings(){
    const ev=state(),enabled=canEdit()||ev.status==="closed"&&!S.readonly&&!S.conflict;
    $("settingsName").value=ev.name;
    $("settingsDescription").value=ev.description||"";
    $("settingsStatus").value=ev.status;
    $("scoreWin").value=ev.scoring.win;
    $("scoreDraw").value=ev.scoring.draw;
    $("scoreLoss").value=ev.scoring.loss;
    [...$("eventSettingsForm").elements].forEach(el=>{el.disabled=!enabled;});
  }
  async function saveSettings(event){
    event.preventDefault();
    if(S.readonly||S.conflict)return;
    const name=clean($("settingsName").value),description=clean($("settingsDescription").value);
    if(!name){$("settingsMsg").textContent="Indica un nombre.";return;}
    const score={win:number($("scoreWin").value),draw:number($("scoreDraw").value),loss:number($("scoreLoss").value)};
    if(Object.values(score).some(x=>!Number.isInteger(x)||x<0||x>100)){notify("Los puntos deben ser enteros entre 0 y 100.");return;}
    const status=$("settingsStatus").value;
    if(status==="closed"&&state().status!=="closed"&&!await GamesUI.confirm("¿Cerrar la olimpiada? Se bloqueará la edición de resultados hasta que la reabras."))return;
    S.change(ev=>{
      const prev={name:ev.name,description:ev.description,status:ev.status,scoring:ev.scoring};
      ev.name=name;ev.description=description;ev.status=status;ev.scoring=score;
      for(const m of ev.matches)if(m.status==="closed")m.results=C.scoreMatch(ev,m);
      C.audit(ev,"event_settings","Actualizada la configuración",null,prev,{name,description,status,scoring:score});
    });
    render(true);notify("Configuración guardada.");
  }
  function jsonDownload(name,value,type){
    if(window.GamesExport){window.GamesExport.save(name,value);return;}
    const blob=new Blob([value],{type:type||"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1200);
  }
  function exportJson(){
    if(!state())return;
    const e=state();
    jsonDownload("games-olimpiada-"+C.norm(e.name).replace(/[^a-z0-9]+/g,"-")+".json",JSON.stringify(e,null,2));
    notify("Copia de seguridad exportada.");
  }
  function exportCSV(){
    const e=state();if(!e)return;
    const rows=[["Posición","Participante","Modalidad","Pruebas","Victorias","Empates","Derrotas","Porcentaje","Puntos de torneo"]];
    C.standings(e).forEach((p,i)=>rows.push([i+1,p.name,p.type,p.played,p.wins,p.draws,p.losses,Math.round(p.percentage)+"%",p.points]));
    jsonDownload("games-clasificacion.csv","\ufeff"+C.csv(rows),"text/csv;charset=utf-8");
  }
  async function loadBackup(event){
    const file=event.target.files?.[0];event.target.value="";
    if(!file)return;
    if(file.size>300000){notify("Archivo demasiado grande.");return;}
    try{
      const data=JSON.parse(await file.text());
      await S.importEvent(data);
      editMatch=null;updateUrl();render(true);navigate("resumen");
      notify("Copia importada como nueva olimpiada.");
    }catch(error){notify(error.message||"No se pudo importar el archivo.");}
  }
  function share(){
    if(!state())return;
    $("sharePublishSection").hidden=/^[a-f0-9]{20}$/.test(S.id);
    const available=!$("sharePublishSection").hidden;
    $("viewerLink").value=available?"Se requiere publicar la olimpiada":S.viewerUrl();
    $("copyViewer").disabled=available;
    const owner=S.editorUrl();
    $("editShareSection").hidden=available||!owner;
    $("editorLink").value=owner;
    $("shareNote").textContent=available?"Esta olimpiada solo está guardada en este navegador. Publícala para obtener un enlace compartido.":"Comparte el enlace de consulta para ver la tabla. El enlace de edición contiene una clave privada.";
    $("shareDialog").showModal();
  }
  async function copyFrom(id){
    const field=$(id);
    try{await navigator.clipboard.writeText(field.value);notify("Enlace copiado.");}
    catch{field.select();notify("Selecciona y copia el enlace.");}
  }
  async function publishCurrent(){
    const ready=await S.publish();
    if(ready){updateUrl();render(true);share();notify("Olimpiada publicada y lista para compartir.");}
    else notify("No se pudo publicar. Sigue disponible en este dispositivo.");
  }
  function bind(){
    $("newEvent").addEventListener("click",()=>{$("newEventDialog").showModal();$("newEventName").focus();});
    $("emptyNew").addEventListener("click",()=>$("newEvent").click());
    $("closeNew").addEventListener("click",()=>$("newEventDialog").close());
    $("newEventForm").addEventListener("submit",async e=>{
      e.preventDefault();
      const name=clean($("newEventName").value);
      if(!name)return;
      $("newEventForm").querySelector('button[type="submit"]').disabled=true;
      try{
        await S.create(name);
        updateUrl();render(true);navigate("participantes");
        $("newEventDialog").close();$("newEventForm").reset();
        notify(S.error?"Creada localmente. Puedes publicarla después.":"Olimpiada creada.");
      }finally{$("newEventForm").querySelector('button[type="submit"]').disabled=false;}
    });
    $("eventSelect").addEventListener("change",async e=>{editMatch=null;editCompetitor=null;previousState="";await S.load(e.target.value);updateUrl();render(true);navigate("resumen");});
    $("shareEvent").addEventListener("click",share);
    $("closeShare").addEventListener("click",()=>$("shareDialog").close());
    $("sharePublish").addEventListener("click",publishCurrent);
    $("copyViewer").addEventListener("click",()=>copyFrom("viewerLink"));
    $("copyEditor").addEventListener("click",()=>copyFrom("editorLink"));
    $("exportEvent").addEventListener("click",exportJson);
    $("helpButton").addEventListener("click",()=>$("helpDialog").showModal());
    $("closeHelp").addEventListener("click",()=>$("helpDialog").close());
    document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.tab)));
    document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
    $("overviewAddPlayer").addEventListener("click",()=>navigate("participantes"));
    $("overviewAddMatch").addEventListener("click",()=>navigate("pruebas"));
    $("competitorType").addEventListener("change",()=>{$("membersLabel").hidden=$("competitorType").value!=="team";});
    $("competitorForm").addEventListener("submit",addPlayer);
    $("competitorCancel").addEventListener("click",()=>{
      editCompetitor=null;$("competitorForm").reset();$("membersLabel").hidden=true;
      $("competitorSave").textContent="Añadir participante";$("competitorCancel").hidden=true;
    });
    $("competitorList").addEventListener("click",participantAction);
    $("matchForm").addEventListener("submit",createMatch);
    $("matchList").addEventListener("click",editMatchAction);
    $("matchFilter").addEventListener("change",matches);
    $("rankingSort").addEventListener("change",e=>{sort=e.target.value;ranking();});
    $("eventSettingsForm").addEventListener("submit",saveSettings);
    $("exportBackup").addEventListener("click",exportJson);
    $("exportCsv").addEventListener("click",exportCSV);
    $("importBackup").addEventListener("click",()=>$("jsonFile").click());
    $("jsonFile").addEventListener("change",loadBackup);
    $("conflictExport").addEventListener("click",exportJson);
    $("conflictReload").addEventListener("click",async()=>{
      if(!await GamesUI.confirm("¿Descartar cambios locales sin sincronizar y cargar la versión de Cloudflare? Exporta una copia antes si deseas conservarlos."))return;
      await S.reloadRemote();previousState="";render(true);notify("Se cargó la versión remota.");
    });
    S.subscribe(()=>render());
    for(const id of ["shareDialog","helpDialog","newEventDialog"]){
      $(id).addEventListener("click",e=>{if(e.target===$(id))$(id).close();});
    }
  }
  async function init(){
    $("matchGame").innerHTML=gameOptions();
    bind();navigate("resumen");
    const params=new URLSearchParams(location.search);
    const id=params.get("id")||S.id||S.index[0]?.id;
    if(id){
      await S.load(id);previousState="";render(true);
      if(params.get("partida")){
        navigate("pruebas");
        const match=findMatch(params.get("partida"));
        if(match&&match.status!=="closed"&&canEdit()){
          editMatch=match.id;matches();
          if(params.get("import")===match.gameId)importScore(match);
        }
      }
    }else render(true);
  }
  init().catch(error=>{console.error(error);notify("No se pudo iniciar la olimpiada.");});
})();
