(() => {
  const $=id=>document.getElementById(id);
  let words=GameWords.local("clave",10).map(item=>item.word);
  let position=0,shown=true,revision=0;
  const history=Mazo.deck("clave");
  const recycle=document.createElement("button");
  recycle.className="alt";recycle.textContent="Reiniciar historial de palabras";
  $("clWordStatus").after(recycle);
  recycle.addEventListener("click",async ()=>{if(await history.reset())$("clLocalWord").click();});
  function render(){
    const empty=!words[position];
    recycle.hidden=!empty;
    for(const id of ["clHit","clMiss","clNew","clToggleWord"])$(id).disabled=empty;
    if(empty){
      $("clWord").textContent="Lista terminada";
      $("clWordStatus").textContent="Escribe una clave nueva o reinicia el historial.";
      return;
    }
    $("clWord").textContent=shown?words[position]:"••••••";
    $("clToggleWord").textContent=shown?"Ocultar palabra":"Mostrar palabra";
    $("clToggleWord").setAttribute("aria-pressed",String(shown));
  }
  function next(){
    revision++;do{position++;}while(position<words.length&&history.used(words[position]));
    if(position>=words.length){words=GameWords.local("clave",10).map(item=>item.word);position=0;}
    if(words[position])history.mark(words[position]);
    shown=true;render();
  }
  $("clToggleWord").addEventListener("click",()=>{shown=!shown;render();});
  $("clLocalWord").addEventListener("click",()=>{
    revision++;words=GameWords.local("clave",10).map(item=>item.word);
    position=0;shown=true;if(words[0])history.mark(words[0]);render();
    if(words.length)$("clWordStatus").textContent="Claves incluidas preparadas.";
  });
  $("clGenerateWord").addEventListener("click",async()=>{
    const button=$("clGenerateWord");button.disabled=true;
    $("clWordStatus").textContent="Preparando claves…";
    const request=++revision;
    const result=await GameWords.prepare("clave",10);
    if(revision!==request){button.disabled=false;return;}
    words=history.fresh(result.items).map(item=>item.word);
    position=0;shown=true;if(words[0])history.mark(words[0]);render();
    if(words.length)$("clWordStatus").textContent=result.offline?"Se usaron claves incluidas.":"Nuevas claves preparadas.";
    button.disabled=false;
  });
  $("clUseManual").addEventListener("click",()=>{
    const custom=$("clManualWord").value.trim().toLocaleUpperCase("es");
    if(!custom){$("clWordStatus").textContent="Escribe una clave antes de aplicarla.";return;}
    if(history.used(custom)||!Mazo.key(custom)){$("clWordStatus").textContent="Escribe una clave diferente que no se haya usado.";return;}
    revision++;words=[custom,...history.fresh(words.slice(position+1))];position=0;shown=true;history.mark(custom);
    render();
    $("clWordStatus").textContent="Clave personalizada preparada.";
    document.querySelector(".clave-manual").open=false;
  });
  window.ClaveDeck={
    next,
    snapshot:()=>({words,position,shown}),
    restore(saved){
      revision++;if(!saved)return;
      ({words,position,shown}=saved);
      render();
    }
  };
  if(words[0])history.mark(words[0]);
  render();
})();
