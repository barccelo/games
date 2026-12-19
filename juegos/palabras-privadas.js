(() => {
  const eye='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.7-6.5 10-6.5S22 12 22 12s-3.7 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const cross='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const sources=[
    ["paManual","Papelitos","Siguiente papelito","paOwn"],
    ["chManual","Palabras","Siguiente palabra","chUseManual"],
    ["quickManual","Entradas","Siguiente palabra o categoría","quickApply"]
  ];
  const privateFields=[
    {container:"abEditor",title:"Ocultar respuestas mientras se preparan",multiple:true},
    {input:"roCustomWord",title:"Ocultar palabra después de escribirla"},
    {input:"clManualWord",title:"Ocultar palabra después de escribirla"}
  ];
  const areas=new Map();
  function make(tag,className,text){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=text;
    return node;
  }
  function toggleRow(title){
    const label=make("label","pw-toggle");
    const text=make("span","pw-toggle-title",title);
    const input=make("input");
    input.type="checkbox";
    input.setAttribute("role","switch");
    input.setAttribute("aria-label",title);
    input.defaultChecked=false;
    const track=make("span","pw-track");
    track.setAttribute("aria-hidden","true");
    label.append(text,input,track);
    return {label,input};
  }
  function textMask(value){
    const length=[...value].length;
    return "•".repeat(Math.max(4,Math.min(length,18)))+(length>18?"…":"");
  }
  function parse(value){
    return value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  }
  function attachList(id,title,placeholder,applyId){
    const original=document.getElementById(id);
    if(!original)return;
    const row=toggleRow("Ocultar aportes al escribir");
    const panel=make("div","pw-private-list");
    panel.hidden=true;
    const instruction=make("p","pw-explanation","Cada vez que pulses Enter, se guardará y ocultará lo escrito. Pasa el teléfono a la siguiente persona.");
    const entryLine=make("div","pw-entry-line");
    const input=make("input","pw-new-entry");
    input.type="text";
    input.placeholder=placeholder;
    input.autocomplete="off";
    input.enterKeyHint="next";
    input.setAttribute("aria-label",placeholder);
    const add=make("button","pw-add","Añadir");
    add.type="button";
    const count=make("span","pw-count");
    count.setAttribute("aria-live","polite");
    const items=make("ol","pw-list");
    const status=make("span","pw-status");
    status.setAttribute("role","status");
    entryLine.append(input,add);
    panel.append(instruction,entryLine,count,items,status);
    original.before(row.label,panel);
    let entries=[],revealed=new Set(),timeouts=new Map(),enabled=false;
    const clearReveal=()=>{
      for(const timer of timeouts.values())clearTimeout(timer);
      timeouts.clear();revealed.clear();
      if(enabled)render();
    };
    const persist=()=>{
      original.value=entries.join("\n");
      original.dispatchEvent(new Event("input",{bubbles:true}));
      const key=id==="paManual"?"games-papelito-manual":
        id==="chManual"?"games-"+document.body.dataset.game+"-custom":
        id==="quickManual"?"games-custom-"+(document.body.dataset.quick||""):"";
      if(key)try{localStorage.setItem(key,original.value);}catch{}
    };
    function render(){
      items.replaceChildren();
      count.textContent=entries.length+" "+(entries.length===1?"entrada registrada":"entradas registradas");
      entries.forEach((value,i)=>{
        const li=make("li","pw-item");
        const number=make("span","pw-item-number",String(i+1));
        const word=make("span","pw-value",revealed.has(i)?value:textMask(value));
        if(revealed.has(i))word.classList.add("is-visible");
        const peek=make("button","pw-eye");
        peek.type="button";
        peek.innerHTML=eye;
        peek.title=revealed.has(i)?"Ocultar":"Mostrar brevemente";
        peek.setAttribute("aria-label",(revealed.has(i)?"Ocultar":"Mostrar brevemente")+" entrada "+(i+1));
        peek.setAttribute("aria-pressed",String(revealed.has(i)));
        peek.addEventListener("click",()=>{
          if(revealed.has(i)){
            const current=timeouts.get(i);
            if(current)clearTimeout(current);
            timeouts.delete(i);revealed.delete(i);render();return;
          }
          revealed.add(i);render();
          const timer=setTimeout(()=>{revealed.delete(i);timeouts.delete(i);if(enabled)render();},3000);
          timeouts.set(i,timer);
        });
        const remove=make("button","pw-remove");
        remove.type="button";remove.innerHTML=cross;
        remove.title="Quitar entrada "+(i+1);
        remove.setAttribute("aria-label","Quitar entrada "+(i+1));
        remove.addEventListener("click",()=>{
          clearReveal();
          entries.splice(i,1);
          persist();render();
          status.textContent="Entrada retirada.";
          input.focus();
        });
        li.append(number,word,peek,remove);
        items.append(li);
      });
    }
    function commit(raw=input.value){
      if(typeof raw!=="string")raw=input.value;
      if(!enabled)return false;
      const values=parse(raw);
      if(!values.length)return false;
      entries.push(...values);
      input.value="";
      clearReveal();
      persist();render();
      status.textContent=values.length===1?"Entrada guardada y oculta.":"Entradas guardadas y ocultas.";
      input.focus();
      return true;
    }
    function sync(){
      if(!enabled)return;
      clearReveal();
      entries=parse(original.value);
      render();
      if(!document.getElementById(id)?.hidden)original.hidden=true;
    }
    function setEnabled(value){
      if(!value&&enabled)commit();
      enabled=value;
      row.input.checked=value;
      original.hidden=value;
      panel.hidden=!value;
      clearReveal();
      if(value){
        entries=parse(original.value);
        render();
        input.focus();
      }else{
        commit();
        original.value=entries.join("\n");
        original.dispatchEvent(new Event("input",{bubbles:true}));
      }
    }
    row.input.addEventListener("change",()=>setEnabled(row.input.checked));
    input.addEventListener("keydown",event=>{
      if(event.key!=="Enter"||event.isComposing)return;
      event.preventDefault();commit();
    });
    input.addEventListener("paste",event=>{
      const text=event.clipboardData?.getData("text")||"";
      if(!/\r|\n/.test(text))return;
      event.preventDefault();
      commit(input.value.slice(0,input.selectionStart)+text+input.value.slice(input.selectionEnd));
    });
    add.addEventListener("click",()=>commit());
    const apply=document.getElementById(applyId);
    apply?.addEventListener("click",()=>{if(enabled)commit();},{capture:true});
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden&&enabled)clearReveal();
    });
    if(id==="paManual"){
      const edit=document.getElementById("paEdit");
      edit?.addEventListener("click",()=>setTimeout(()=>{
        if(enabled){sync();input.focus();}
      },0));
    }
    areas.set(id,{sync,commit,isEnabled:()=>enabled});
  }
  function attachFields(spec){
    const parent=spec.container?document.getElementById(spec.container):document.getElementById(spec.input)?.closest(".col");
    if(!parent)return;
    const control=toggleRow(spec.title);
    if(spec.multiple)parent.before(control.label);
    else parent.parentElement?.before(control.label);
    let active=false,observer=null;
    const timers=new WeakMap();
    function hide(input){
      if(!active)return;
      input.type="password";
      input.autocomplete="off";
      input.spellcheck=false;
      const btn=input.parentElement?.querySelector(".pw-field-eye");
      if(btn)btn.setAttribute("aria-pressed","false");
    }
    function decorate(input){
      if(input.closest(".pw-field-wrap"))return;
      const wrap=make("span","pw-field-wrap");
      input.parentElement.insertBefore(wrap,input);
      wrap.append(input);
      const button=make("button","pw-field-eye");
      button.type="button";
      button.innerHTML=eye;
      button.title="Ver palabra brevemente";
      button.setAttribute("aria-label","Mostrar palabra brevemente");
      button.setAttribute("aria-pressed","false");
      button.addEventListener("click",()=>{
        if(!active)return;
        if(timers.has(input))clearTimeout(timers.get(input));
        if(input.type==="text"&&document.activeElement!==input){
          hide(input);return;
        }
        input.type="text";
        button.setAttribute("aria-pressed","true");
        timers.set(input,setTimeout(()=>{if(active)hide(input);},3000));
      });
      wrap.append(button);
      wrap.classList.toggle("pw-field-active",active);
      if(active)hide(input);
    }
    const fields=()=>spec.multiple?[...parent.querySelectorAll("input[data-slot]")]:[document.getElementById(spec.input)].filter(Boolean);
    function sync(){
      for(const input of fields()){
        decorate(input);
        input.closest(".pw-field-wrap")?.classList.toggle("pw-field-active",active);
        if(active&&document.activeElement!==input)hide(input);
        if(!active)input.type="text";
      }
    }
    control.input.addEventListener("change",()=>{
      active=control.input.checked;
      sync();
    });
    parent.addEventListener("focusin",event=>{
      const input=event.target;
      if(active&&fields().includes(input))input.type="text";
    });
    parent.addEventListener("focusout",event=>{
      if(active&&fields().includes(event.target))hide(event.target);
    });
    parent.addEventListener("keydown",event=>{
      if(!active||event.key!=="Enter"||event.isComposing)return;
      const list=fields(),index=list.indexOf(event.target);
      if(index===-1)return;
      event.preventDefault();
      hide(event.target);
      const next=list[index+1]||(spec.input==="roCustomWord"?document.getElementById("roCustomClue"):null);
      if(next)next.focus();else event.target.blur();
    });
    sync();
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden&&active)for(const input of fields())hide(input);
    });
    if(spec.multiple){
      observer=new MutationObserver(()=>sync());
      observer.observe(parent,{childList:true,subtree:true});
    }
    if(spec.input==="roCustomWord"){
      document.getElementById("roSaveCustom")?.addEventListener("click",()=>{if(active)hide(document.getElementById("roCustomWord"));});
    }
    if(spec.input==="clManualWord"){
      document.getElementById("clUseManual")?.addEventListener("click",()=>{if(active)hide(document.getElementById("clManualWord"));});
    }
  }
  function init(){
    for(const source of sources)attachList(...source);
    for(const spec of privateFields)attachFields(spec);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
  window.PrivateWords={sync:id=>areas.get(id)?.sync(),commit:id=>areas.get(id)?.commit()};
})();
