(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const goal=5;
  const match=new URLSearchParams(location.search).get("partida")||"";
  const key="games-coctel-round-v1"+(match?":match:"+match:"");
  let round={number:1,letters:[],phase:"collecting",award:null};
  try{
    const saved=JSON.parse(localStorage.getItem(key)||"null");
    if(saved&&Number.isInteger(saved.number)&&saved.number>0&&Array.isArray(saved.letters)&&saved.letters.length<=32&&saved.letters.every(x=>/^[A-ZÑ]$/.test(x))&&["collecting","playing","scored"].includes(saved.phase)){
      round=saved;
      if(round.letters.length<3){round.phase="collecting";round.award=null}
    }
  }catch{}
  function persist(){try{localStorage.setItem(key,JSON.stringify(round))}catch{}}
  const winning=state=>state.players.find(p=>p.score>=goal);
  let score;
  function render(){
    const state=score.get(), winner=winning(state);
    const collecting=round.phase==="collecting";
    const tiles=$("letterTiles");
    tiles.replaceChildren();
    round.letters.forEach((letter,index)=>{
      const tile=document.createElement(collecting?"button":"span");
      tile.className="coctel-tile";tile.textContent=letter;
      if(collecting){tile.type="button";tile.setAttribute("aria-label","Quitar letra "+letter);tile.onclick=()=>{round.letters.splice(index,1);persist();render()}}
      tiles.append(tile);
    });
    if(!round.letters.length){
      const empty=document.createElement("span");
      empty.className="coctel-placeholder";empty.textContent="Las letras aparecerán aquí";tiles.append(empty);
    }
    $("roundNumber").textContent="Ronda "+round.number;
    $("letterCount").textContent=round.letters.length+" "+(round.letters.length===1?"letra":"letras");
    $("letterForm").hidden=!collecting||!!winner;
    $("startRound").hidden=!collecting||!!winner;
    $("startRound").disabled=round.letters.length<3;
    $("newRound").hidden=!!winner||collecting;
    $("newRound").textContent=round.phase==="playing"?"Cambiar letras":"Nueva ronda";
    $("roundStatus").textContent=winner?"Partida finalizada. Reinicia el marcador para volver a jugar.":collecting?(round.letters.length<3?"Añade al menos tres letras.":"Toca una letra para quitarla o inicia la ronda."):round.phase==="playing"?"Di una palabra con todas estas letras. Registra el punto del primero que acierte.":"Punto registrado. Prepara la siguiente ronda.";
    $("winner").hidden=!winner;
    $("winner").textContent=winner?winner.name+" gana con "+winner.score+" puntos.":"";
    score.refresh();
  }
  score=ScoreCounter.mount({
    game:"coctel",mode:"individual",defaults:["Persona 1","Persona 2","Persona 3"],
    targetScore:goal,
    onReset:()=>{round={number:1,letters:[],phase:"collecting",award:null};persist()},
    canAward:()=>round.phase==="playing",
    onAward:(id,points)=>{round.phase="scored";round.award={id,points};persist()},
    onChange:state=>{
      if(round.award&&round.phase==="scored"){
        const awarded=state.players.find(p=>p.id===round.award.id);
        if(!awarded||awarded.score<round.award.points){
          round.phase="playing";
          round.award=null;persist();
        }
      }
      render();
    }
  });
  $("letterForm").addEventListener("submit",event=>{
    event.preventDefault();
    if(round.phase!=="collecting"||winning(score.get()))return;
    const raw=$("letterInput").value.toLocaleUpperCase("es").replace(/[\s,;]+/g,"");
    if(!raw||!/^[A-ZÁÉÍÓÚÜÑ]+$/.test(raw)){
      $("roundStatus").textContent="Introduce solamente letras, separadas por espacios si quieres.";return;
    }
    const letters=Array.from(raw.replace(/[ÁÉÍÓÚÜ]/g,x=>({Á:"A",É:"E",Í:"I",Ó:"O",Ú:"U",Ü:"U"}[x])));
    if(round.letters.length+letters.length>32){$("roundStatus").textContent="Puedes añadir hasta 32 letras por ronda.";return}
    round.letters.push(...letters);$("letterInput").value="";persist();render();$("letterInput").focus();
  });
  $("startRound").onclick=()=>{
    if(round.letters.length<3||round.phase!=="collecting"||winning(score.get()))return;
    round.phase="playing";round.award=null;persist();$("letterInput").blur();render();
  };
  $("newRound").onclick=()=>{
    if(winning(score.get())||round.phase==="collecting")return;
    round.number++;round.letters=[];round.phase="collecting";round.award=null;persist();render();$("letterInput").focus();
  };
  render();
})();
