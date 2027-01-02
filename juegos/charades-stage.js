// Full-screen presentation for Charadas. The native bridge is optional on the web.
(() => {
  const $=id=>document.getElementById(id);
  const icons={
    exit:'<path d="m6 6 12 12M18 6 6 18"/>',
    prev:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',
    hit:'<path d="m4 12 5 5L20 6"/>',pause:'<path d="M8 5v14M16 5v14"/>'
  };
  const svg=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>';
  function create(callbacks){
    const el=$("chPresentation"),word=$("chStageWord"),fit=$("chStageFit"),clock=$("chStageClock"),
      dock=$("chStageDock");
    if(!el||!word||!window.CharadesKeys)return null;
    const countView=$("chStageCount"),feedbackView=$("chStageFeedback");
    let inputReady=false,feedbackTimer=null,completed=false;
    const gestures=new CharadesKeys.Gestures(action=>{
      if(!active||!inputReady)return;
      if(action==="hit")callbacks.hit();
      else if(action==="pass")callbacks.next();
      else if(action==="undo")callbacks.previous();
    });
    const native=window.GamesCharadesHost||null;
    let active=false,usingNative=false,hadFullscreen=false,hideTimer=null,
      fitFrame=0,previousFocus=null,previousInert=false,main=document.querySelector("main"),keyboardFocus=false;
    $("chStageExit").innerHTML=svg("exit");
    $("chStagePrev").innerHTML=svg("prev")+"<span>Deshacer</span>";
    $("chStageHit").innerHTML=svg("hit")+"<span>Acertó +1</span>";
    $("chStagePass").innerHTML="<span>Pasar</span>"+svg("next");
    $("chStageFinish").onclick=()=>{if(active&&inputReady)callbacks.pause();};
    function fitWord(){
      cancelAnimationFrame(fitFrame);
      fitFrame=requestAnimationFrame(()=>{
        if(!active)return;
        const w=fit.clientWidth,h=fit.clientHeight;
        if(!w||!h)return;
        let lo=8,hi=Math.min(240,Math.max(42,h*0.8)),best=lo;
        while(lo<=hi){
          const mid=Math.floor((lo+hi)/2);word.style.fontSize=mid+"px";
          if(word.scrollHeight<=h&&word.scrollWidth<=w){best=mid;lo=mid+1}else hi=mid-1;
        }
        word.style.fontSize=best+"px";
      });
    }
    const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(fitWord):null;
    function controls(show=true){
      if(!active)return;
      clearTimeout(hideTimer);
      if(completed)show=true;
      el.dataset.controls=show?"visible":"hidden";
      dock.inert=!show;
      if(show&&!completed)hideTimer=setTimeout(()=>{if(!keyboardFocus)controls(false)},3500);
    }
    function close(){
      if(!active)return;
      active=false;inputReady=false;completed=false;gestures.reset();clearTimeout(feedbackTimer);
      el.removeAttribute("data-feedback");el.removeAttribute("data-countdown");el.removeAttribute("data-volume-only");feedbackView.hidden=true;countView.hidden=true;
      clearTimeout(hideTimer);observer?.disconnect();
      el.hidden=true;document.body.classList.remove("ch-presenting");
      if(main)main.inert=previousInert;
      if(usingNative){try{native.leave()}catch{}usingNative=false;}
      else{
        if(document.fullscreenElement===el)document.exitFullscreen().catch(()=>{});
        try{screen.orientation?.unlock?.()}catch{}
      }
      hadFullscreen=false;
      if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
    }
    function exit(){if(active){close();callbacks.pause();}}
    function open(){
      if(active)return;
      active=true;previousFocus=document.activeElement;el.hidden=false;
      document.body.classList.add("ch-presenting");
      if(main){previousInert=main.inert;main.inert=true;}
      try{usingNative=!!native?.enter()}catch{usingNative=false;}
      if(!usingNative&&el.requestFullscreen){
        try{Promise.resolve(el.requestFullscreen({navigationUI:"hide"})).then(()=>{
          if(!active){if(document.fullscreenElement===el)document.exitFullscreen().catch(()=>{});return;}
          try{screen.orientation?.lock?.("landscape")?.catch(()=>{})}catch{}
        }).catch(()=>{});}catch{}
      }
      el.dataset.volumeOnly=String(usingNative);dock.hidden=usingNative;
      controls(inputReady);observer?.observe(fit);fitWord();
      el.focus({preventScroll:true});
    }
    function countdown(n){
      inputReady=false;gestures.reset();
      word.textContent="";countView.hidden=false;countView.querySelector("strong").textContent=String(n);
      el.dataset.countdown="true";if(active)controls(false);
    }
    function feedback(kind){
      if(!active||!inputReady)return;
      if(kind==="hit"||kind==="pass"){
        window.CuentaSonora?.effect(kind);
        try{
          if(usingNative&&typeof native.haptic==="function")native.haptic(kind==="pass");
          else navigator.vibrate?.(kind==="pass"?110:20);
        }catch{}
      }
      clearTimeout(feedbackTimer);
      el.dataset.feedback=kind;
      feedbackView.textContent=kind==="hit"?"✓ Acertó +1":kind==="pass"?"Pasó":"Acción deshecha";
      feedbackView.hidden=false;
      feedbackTimer=setTimeout(()=>{el.removeAttribute("data-feedback");feedbackView.hidden=true;},550);
    }
    function update({text,time,previous,scored,complete=false}){
      if(!active)return;
      if(!inputReady){
        inputReady=true;countView.hidden=true;el.removeAttribute("data-countdown");
        gestures.reset();controls(true);
      }
      completed=complete;dock.hidden=usingNative&&!complete;
      $("chStagePrev").hidden=usingNative;
      $("chStageFinish").hidden=!complete;
      if(complete){clearTimeout(hideTimer);el.dataset.controls="visible";dock.inert=false;}
      $("chStageHit").hidden=complete;$("chStagePass").hidden=complete;
      if(word.textContent!==text){word.textContent=text;fitWord();}
      clock.textContent=time;
      $("chStagePrev").disabled=!previous;$("chStageHit").disabled=!!scored;
      $("chStageHit").setAttribute("aria-label",scored?"Ya puntuado":"Acertó, sumar un punto");
    }
    const action=(fn)=>()=>{if(active){controls(true);fn();}};
    $("chStageExit").onclick=exit;
    $("chStagePrev").onclick=action(callbacks.previous);
    $("chStageHit").onclick=action(callbacks.hit);
    $("chStagePass").onclick=action(callbacks.next);
    el.addEventListener("click",e=>{if(!e.target.closest("button"))controls(el.dataset.controls==="hidden")});
    el.addEventListener("focusin",e=>{if(e.target!==el)controls(true)});
    document.addEventListener("pointerdown",()=>{keyboardFocus=false;},{passive:true});
    document.addEventListener("keydown",e=>{
      if(e.key==="Tab")keyboardFocus=true;
      if(!active||e.altKey||e.ctrlKey||e.metaKey)return;
      const volume=e.key==="AudioVolumeUp"||e.key==="VolumeUp"||e.code==="AudioVolumeUp"?"up":
        e.key==="AudioVolumeDown"||e.key==="VolumeDown"||e.code==="AudioVolumeDown"?"down":null;
      if(volume){e.preventDefault();if(!e.repeat&&inputReady)gestures.key(volume,true);return;}
      if(usingNative){if(e.key==="Escape"){e.preventDefault();exit();}return;}
      if(!inputReady&&e.key!=="Escape")return;
      const action=e.key==="ArrowRight"?callbacks.next:e.key==="ArrowLeft"?callbacks.previous:e.key==="ArrowUp"?callbacks.hit:null;
      if(action){e.preventDefault();if(!e.repeat)action();}
      else if(e.key==="Escape"){e.preventDefault();exit();}
    });
    document.addEventListener("keyup",e=>{
      if(!active)return;
      const direction=e.key==="AudioVolumeUp"||e.key==="VolumeUp"||e.code==="AudioVolumeUp"?"up":
        e.key==="AudioVolumeDown"||e.key==="VolumeDown"||e.code==="AudioVolumeDown"?"down":null;
      if(direction){e.preventDefault();if(inputReady)gestures.key(direction,false);}
    });
    window.addEventListener("blur",()=>gestures.reset());
    document.addEventListener("fullscreenchange",()=>{
      if(document.fullscreenElement===el)hadFullscreen=true;
      else if(hadFullscreen&&active&&!usingNative)exit();
    });
    window.CharadesHardware={
      key:(direction,pressed,cancelled=false)=>{if(active&&inputReady)gestures.key(direction,pressed,cancelled);},
      cancel:()=>gestures.reset(),exit
    };
    return {open,close,update,countdown,feedback};
  }
  window.CharadesStage={create};
})();
