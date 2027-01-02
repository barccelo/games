// Full-screen presentation for Charadas. The native bridge is optional on the web.
(() => {
  const $=id=>document.getElementById(id);
  const icons={
    exit:'<path d="m6 6 12 12M18 6 6 18"/>',
    motion:'<path d="M8 4h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM10 17h4M2 9l2 3-2 3m20-6-2 3 2 3"/>',
    prev:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',
    hit:'<path d="m4 12 5 5L20 6"/>',pause:'<path d="M8 5v14M16 5v14"/>'
  };
  const svg=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>';
  const pref="games-charades-motion-v1";
  const read=()=>{try{return localStorage.getItem(pref)==="1"}catch{return false}};
  const save=v=>{try{localStorage.setItem(pref,v?"1":"0")}catch{}};
  function create(callbacks){
    const el=$("chPresentation"),word=$("chStageWord"),fit=$("chStageFit"),clock=$("chStageClock"),
      dock=$("chStageDock"),motionButton=$("chStageMotion"),setting=$("chMotionSetting"),status=$("chMotionStatus");
    if(!el||!word||!window.CharadesMotion)return null;
    const detector=new CharadesMotion.Detector(),stageNotice=$("chStageNotice");
    const native=window.GamesCharadesHost||null;
    const nativeMotion=()=>{try{return !!native?.hasMotion()}catch{return false}};
    const webMotion=()=>typeof window.DeviceMotionEvent!=="undefined"&&window.isSecureContext;
    let enabled=read(),active=false,usingNative=false,hadFullscreen=false,hideTimer=null,watchTimer=null,
      fitFrame=0,previousFocus=null,previousInert=false,main=document.querySelector("main"),webListening=false,motionReceived=false,keyboardFocus=false;
    const supported=()=>native?nativeMotion():webMotion();
    if(!supported())enabled=false;
    $("chStageExit").innerHTML=svg("exit");
    motionButton.innerHTML=svg("motion");
    $("chStagePrev").innerHTML=svg("prev")+"<span>Anterior</span>";
    $("chStageHit").innerHTML=svg("hit")+"<span>Acertó +1</span>";
    $("chStagePass").innerHTML="<span>Pasar</span>"+svg("next");
    const updateMotionUI=(message="")=>{
      if(setting){setting.checked=enabled;setting.disabled=!supported();}
      motionButton.setAttribute("aria-pressed",String(enabled));
      motionButton.disabled=!supported();
      motionButton.title=enabled?"Desactivar inclinación":"Activar inclinación";
      motionButton.setAttribute("aria-label",motionButton.title);
      if(status)status.textContent=message||(!supported()?"Sensor no disponible en este dispositivo o navegador.":
        enabled?"Inclinación activa: baja la pantalla para avanzar y súbela para retroceder.":"Opcional. Inclina para navegar sin sumar puntos.");
    };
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
      el.dataset.controls=show?"visible":"hidden";
      dock.inert=!show;
      if(show)hideTimer=setTimeout(()=>{if(!keyboardFocus)controls(false)},3500);
    }
    function motionSample(z){
      if(!active||!enabled)return;
      motionReceived=true;clearTimeout(watchTimer);stageNotice.hidden=true;
      const step=detector.sample(z,performance.now());
      if(step){step>0?callbacks.next():callbacks.previous();}
    }
    const webSample=e=>{if(e.accelerationIncludingGravity)motionSample(e.accelerationIncludingGravity.z)};
    function stopSensor(){
      clearTimeout(watchTimer);detector.reset();stageNotice.hidden=true;
      if(webListening){window.removeEventListener("devicemotion",webSample);webListening=false;}
      if(usingNative)try{native.motion(false)}catch{}
    }
    function startSensor(){
      detector.reset();motionReceived=false;
      if(!active||!enabled)return;
      if(usingNative){try{native.motion(true)}catch{}}else if(!webListening){
        window.addEventListener("devicemotion",webSample,{passive:true});webListening=true;
      }
      clearTimeout(watchTimer);watchTimer=setTimeout(()=>{
        if(active&&enabled&&!motionReceived){
          if(status)status.textContent="No se recibieron datos del sensor. Usa los controles táctiles.";
          el.setAttribute("data-motion-warning","true");
          stageNotice.textContent="No se recibieron datos del sensor. Usa los controles táctiles.";
          stageNotice.hidden=false;
        }
      },2500);
    }
    async function setMotion(wanted){
      if(!supported()){enabled=false;updateMotionUI();return;}
      if(wanted&&!native&&typeof DeviceMotionEvent.requestPermission==="function"){
        try{if(await DeviceMotionEvent.requestPermission()!=="granted")throw Error();}
        catch{enabled=false;save(false);updateMotionUI("Permiso de movimiento denegado. Usa los controles táctiles.");return;}
      }
      enabled=!!wanted;save(enabled);el.removeAttribute("data-motion-warning");
      stopSensor();if(enabled&&active)startSensor();updateMotionUI();
    }
    function close(){
      if(!active)return;
      active=false;clearTimeout(hideTimer);stopSensor();observer?.disconnect();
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
      updateMotionUI();controls(true);observer?.observe(fit);fitWord();startSensor();
      el.focus({preventScroll:true});
    }
    function update({text,time,previous,scored}){
      if(!active)return;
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
    motionButton.onclick=()=>{setMotion(!enabled);controls(true)};
    if(setting)setting.onchange=()=>setMotion(setting.checked);
    el.addEventListener("click",e=>{if(!e.target.closest("button"))controls(el.dataset.controls==="hidden")});
    el.addEventListener("focusin",e=>{if(e.target!==el)controls(true)});
    document.addEventListener("pointerdown",()=>{keyboardFocus=false;},{passive:true});
    document.addEventListener("keydown",e=>{
      if(e.key==="Tab")keyboardFocus=true;
      if(!active||e.altKey||e.ctrlKey||e.metaKey)return;
      const next=["ArrowRight","AudioVolumeUp","VolumeUp"].includes(e.key)||e.code==="AudioVolumeUp";
      const prev=["ArrowLeft","AudioVolumeDown","VolumeDown"].includes(e.key)||e.code==="AudioVolumeDown";
      if(next||prev){e.preventDefault();if(!e.repeat)(next?callbacks.next:callbacks.previous)();}
      else if(e.key==="Escape"){e.preventDefault();exit();}
    });
    document.addEventListener("fullscreenchange",()=>{
      if(document.fullscreenElement===el)hadFullscreen=true;
      else if(hadFullscreen&&active&&!usingNative)exit();
    });
    window.CharadesHardware={
      volume:direction=>{if(active)(direction>0?callbacks.next:callbacks.previous)();},
      motion:motionSample,exit
    };
    updateMotionUI();
    return {open,close,update};
  }
  window.CharadesStage={create};
})();
