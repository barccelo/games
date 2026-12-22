(() => {
  "use strict";
  const paths = {
    info:"M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 11v5m0-9v.3",
    trophy:"M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4M12 15v5m-5 1h10",
    plus:"M12 4v16M4 12h16",
    close:"M6 6l12 12M18 6 6 18",
    back:"M15 5l-7 7 7 7",
    check:"M4 12l5 5L20 6",
    star:"M12 3l3 6 6.5 1-4.8 4.7 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.5 10 9 9z",
    open:"M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3M11 13l9-9m-7 0h7v7",
    choose:"M8 9l4-4 4 4M8 15l4 4 4-4",
    find:"M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21",
    medal:"M4 3h6l5 8M20 3h-6l-2 4M4 3l5 8M20 3l-5 8M18 16a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM12 14v4",
    score:"M4 5h16a2 2 0 0 1 2 2v11H2V7a2 2 0 0 1 2-2ZM12 5v13M7 3v4m10-4v4M6 11h2v3H6zM17 11v3",
    shuffle:"M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"
  };
  const icon = name => '<svg class="g-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg>';
  function sheet(title, onClose){
    const dialog=document.createElement("dialog");
    dialog.className="g-sheet";
    dialog.setAttribute("aria-label",title);
    dialog.innerHTML='<div class="g-heading"><h2></h2><button type="button" aria-label="Cerrar">'+icon("close")+'</button></div>';
    dialog.querySelector("h2").textContent=title;
    dialog.querySelector("button").onclick=()=>dialog.close();
    dialog.onclick=e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    };
    dialog.onclose=()=>{dialog.remove();onClose(dialog.returnValue)};
    document.body.append(dialog);
    return dialog;
  }
  function confirm(message){
    return new Promise(resolve=>{
      const d=sheet("Confirmar acción",value=>resolve(value==="ok"));
      const p=document.createElement("p");
      p.textContent=message;
      d.append(p);
      d.insertAdjacentHTML("beforeend",'<div class="g-buttons"><button type="button" autofocus>Cancelar</button><button type="button">Confirmar</button></div>');
      const [cancel,accept]=d.querySelectorAll(".g-buttons button");
      cancel.onclick=()=>d.close();
      accept.onclick=()=>d.close("ok");
      d.showModal();
    });
  }
  function enhance(select){
    const label=select.labels?.[0];
    const title=select.getAttribute("aria-label")||label?.firstChild?.textContent.trim()||"Seleccionar";
    const trigger=document.createElement("button");
    trigger.type="button";
    trigger.className="g-select";
    trigger.setAttribute("aria-haspopup","dialog");
    trigger.innerHTML="<span></span>"+icon("choose");
    select.after(trigger);
    if(label?.htmlFor===select.id&&select.id){
      trigger.id=select.id+"Picker";
      label.htmlFor=trigger.id;
    }
    select.classList.add("g-source");
    function sync(){
      const value=select.selectedOptions[0]?.label||"Seleccionar";
      trigger.disabled=select.disabled||!select.options.length;
      trigger.hidden=select.hidden;
      if(trigger.firstChild.textContent!==value)trigger.firstChild.textContent=value;
      trigger.setAttribute("aria-label",title+" · "+value);
    }
    select.addEventListener("change",sync);
    select.addEventListener("invalid",event=>{event.preventDefault();trigger.focus();trigger.click()});
    new MutationObserver(sync).observe(select,{attributes:true,childList:true,subtree:true,characterData:true});
    select.form?.addEventListener("reset",()=>requestAnimationFrame(sync));
    trigger.onclick=()=>{
      const d=sheet(title,value=>{
        if(!value)return;
        const option=select.options[Number(value)];
        if(!option||option.disabled||select.disabled||option.selected)return;
        option.selected=true;
        select.dispatchEvent(new Event("input",{bubbles:true}));
        select.dispatchEvent(new Event("change",{bubbles:true}));
      });
      const list=document.createElement("div");
      list.className="g-options";
      for(const option of select.options){
        if(option.hidden)continue;
        const b=document.createElement("button");
        b.type="button";
        b.disabled=option.disabled;
        b.setAttribute("aria-pressed",String(option.selected));
        b.append(option.label);
        if(option.selected)b.insertAdjacentHTML("beforeend",icon("check"));
        b.onclick=()=>d.close(String(option.index));
        list.append(b);
      }
      d.append(list);
      const buttons=[...list.querySelectorAll("button:enabled")];
      list.onkeydown=e=>{
        const i=buttons.indexOf(e.target);
        const next={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:buttons.length-1}[e.key];
        if(next===undefined)return;
        e.preventDefault();
        buttons[(next+buttons.length)%buttons.length]?.focus();
      };
      d.showModal();
      (list.querySelector('[aria-pressed=true]:enabled')||buttons[0])?.focus();
    };
    sync();
    return sync;
  }
  window.GamesUI={icon,confirm};
  document.addEventListener("DOMContentLoaded",()=>{
    if(typeof HTMLDialogElement==="undefined"||!HTMLDialogElement.prototype.showModal){
      window.GamesUI.confirm=message=>Promise.resolve(window.confirm(message));
      return;
    }
    const sync=[...document.querySelectorAll("select:not([multiple])")].map(enhance);
    const refresh=()=>sync.forEach(fn=>fn());
    for(const name of ["click","change","toggle","pageshow"])window.addEventListener(name,()=>requestAnimationFrame(refresh),true);
    document.querySelectorAll("[data-g-icon]").forEach(el=>el.insertAdjacentHTML("afterbegin",icon(el.dataset.gIcon)));
    document.querySelectorAll(".oly-icon,.quick-exit,#close").forEach(el=>{
      if(el.textContent.trim()==="×")el.innerHTML=icon("close");
    });
    document.querySelectorAll(".back, a.brand[href='../']").forEach(el=>el.innerHTML=icon("back")+"Games");
  });
})();