(() => {
  const Core=window.OlympiadCore;
  const API="https://games-olimpiada.mbckp-at.workers.dev";
  const INDEX="games-olympiads:index:v1";
  const ACTIVE="games-olympiads:active:v1";
  const itemKey=id=>"games-olympiads:event:"+id;
  const ownerKey=id=>"games-olympiads:owner:"+id;
  const metaKey=id=>"games-olympiads:revision:"+id;
  const pendingKey=id=>"games-olympiads:pending:"+id;
  const read=(key,fallback=null)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
  const copy=value=>JSON.parse(JSON.stringify(value));
  const remoteId=id=>/^[a-f0-9]{20}$/.test(id||"");
  class Store {
    constructor(){
      this.index=read(INDEX,[]);
      if(!Array.isArray(this.index))this.index=[];
      this.id=read(ACTIVE,"");
      this.event=null;
      this.revision=0;
      this.busy=false;
      this.conflict=false;
      this.error="";
      this.saving=0;
      this.dirty=false;
      this.queue=Promise.resolve();
      this.listeners=new Set();
      this.timer=null;
      this.onStorage=e=>{
        if(e.key===INDEX){this.index=read(INDEX,[]);this.emit();}
        if(e.key===itemKey(this.id)&&!this.saving&&!this.conflict){
          const incoming=read(itemKey(this.id));
          if(incoming){this.event=incoming;this.emit();}
        }
      };
      window.addEventListener("storage",this.onStorage);
      document.addEventListener("visibilitychange",()=>{
        this.schedule();
        if(!document.hidden)this.refresh();
      });
    }
    get readonly(){return Boolean(this.event&&remoteId(this.event.id)&&!localStorage.getItem(ownerKey(this.event.id)));}
    get status(){return this.conflict?"Conflicto de edición":this.busy?"Sincronizando":this.error?this.error:this.dirty?"Pendiente de sincronizar":
      !this.event?"Sin olimpiada":!remoteId(this.event.id)?"Solo en este navegador":this.readonly?"Vista de consulta":"Sincronizada";}
    emit(){for(const callback of this.listeners)callback(this);}
    subscribe(callback){this.listeners.add(callback);return ()=>this.listeners.delete(callback);}
    updateIndex(){
      if(this.event){
        const e=this.event,i=this.index.findIndex(x=>x.id===e.id);
        const row={id:e.id,name:e.name,status:e.status};
        if(i===-1)this.index.unshift(row);else this.index[i]=row;
      }
      write(INDEX,this.index);
      write(ACTIVE,this.id);
    }
    local(){
      if(!this.event)return;
      this.event.updatedAt=new Date().toISOString();
      write(itemKey(this.event.id),this.event);
      this.updateIndex();
      this.emit();
    }
    async request(path,method="GET",body=null,key=""){
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),10000);
      try{
        const response=await fetch(API+path,{
          method,headers:{"Content-Type":"application/json",...(key?{"X-Olympiad-Key":key}:{})},
          body:body?JSON.stringify(body):undefined,signal:controller.signal,cache:"no-store"
        });
        const data=await response.json().catch(()=>({error:"Respuesta no válida del servidor"}));
        if(!response.ok){
          const error=new Error(data.error||"Error de conexión");
          error.status=response.status;error.revision=data.revision;
          throw error;
        }
        return data;
      }finally{clearTimeout(timeout);}
    }
    async create(name){
      const event=Core.event(name);
      this.event=event;this.id=event.id;this.revision=0;this.conflict=false;this.error="";
      this.local();this.schedule();
      await this.publish();
      return this.event;
    }
    async load(id){
      if(!id)return;
      this.stop();
      this.id=id;this.event=read(itemKey(id));this.revision=read(metaKey(id),0)||0;
      this.error="";this.conflict=false;this.saving=0;this.queue=Promise.resolve();
      this.dirty=read(pendingKey(id),false)===true;
      write(ACTIVE,id);
      const hash=location.hash.match(/^#key=([a-f0-9]{64})$/);
      if(hash&&remoteId(id)){
        try{localStorage.setItem(ownerKey(id),hash[1]);}catch{}
        history.replaceState(null,"",location.pathname+location.search);
      }
      this.updateIndex();
      this.emit();
      if(remoteId(id)){
        if(this.dirty&&this.event&&!this.readonly)this.enqueue();
        else await this.refresh(true);
      }
      this.schedule();
    }
    async publish(){
      if(!this.event||remoteId(this.event.id))return Boolean(this.event&&remoteId(this.event.id));
      this.busy=true;this.error="";this.emit();
      const oldId=this.event.id;
      try{
        const response=await this.request("/api/events","POST",{data:copy(this.event)});
        this.event.id=response.id;this.id=response.id;this.revision=response.revision;
        localStorage.setItem(ownerKey(this.id),response.ownerKey);
        write(metaKey(this.id),this.revision);
        this.index=this.index.filter(x=>x.id!==oldId);
        localStorage.removeItem(itemKey(oldId));
        this.local();this.schedule();
        return true;
      }catch(error){
        this.error="Solo local · sin conexión";
        this.emit();
        return false;
      }finally{this.busy=false;this.emit();}
    }
    change(action){
      if(!this.event||this.readonly||this.conflict||this.busy&&this.saving===0)return false;
      action(this.event);
      this.local();
      if(remoteId(this.id))this.enqueue();
      return true;
    }
    enqueue(){
      if(this.readonly||this.conflict||!remoteId(this.id))return;
      this.saving++;
      this.dirty=true;
      write(pendingKey(this.id),true);
      this.busy=true;this.emit();
      this.queue=this.queue.then(async()=>{
        if(this.conflict)return;
        const id=this.id,secret=localStorage.getItem(ownerKey(id));
        if(!secret)return;
        const snapshot=copy(this.event);
        const response=await this.request("/api/events/"+id,"PUT",{revision:this.revision,data:snapshot},secret);
        this.revision=response.revision;
        write(metaKey(id),this.revision);
        this.error="";
      }).catch(error=>{
        if(error.status===409){this.conflict=true;this.error="Cambios simultáneos detectados";}
        else this.error="Sin sincronizar · comprueba la conexión";
      }).finally(()=>{
        this.saving=Math.max(0,this.saving-1);
        this.busy=this.saving>0;
        if(!this.busy&&!this.error&&!this.conflict){
          this.dirty=false;
          write(pendingKey(this.id),false);
        }
        this.emit();
      });
    }
    async refresh(force=false){
      if(!remoteId(this.id)||this.saving||this.conflict||this.dirty)return;
      if(!force&&document.hidden)return;
      if(!force&&document.activeElement?.closest?.("form"))return;
      const id=this.id;
      try{
        const response=await this.request("/api/events/"+id);
        if(this.id!==id)return;
        if(!this.event||response.revision>this.revision||force&&this.revision===0){
          this.event=response.data;
          this.revision=response.revision;
          write(metaKey(id),this.revision);
          write(itemKey(id),this.event);
          this.updateIndex();this.emit();
        }
        this.error="";
      }catch(error){
        if(!this.event)this.error=error.status===404?"Olimpiada no encontrada":"No se pudo cargar la olimpiada";
        else this.error="Sin conexión · versión local";
        this.emit();
      }
    }
    schedule(){
      this.stop();
      if(!this.event||!remoteId(this.event.id)||this.event.status==="closed"||document.hidden)return;
      this.timer=setInterval(()=>{
        if(this.dirty&&!this.saving&&!this.conflict&&!this.readonly)this.enqueue();
        else this.refresh();
      },12000);
    }
    stop(){if(this.timer){clearInterval(this.timer);this.timer=null;}}
    async reloadRemote(){
      if(!remoteId(this.id))return;
      this.conflict=false;this.revision=0;this.saving=0;this.queue=Promise.resolve();
      this.dirty=false;write(pendingKey(this.id),false);
      await this.refresh(true);
      this.schedule();this.emit();
    }
    async importEvent(raw){
      if(!raw||typeof raw!=="object"||typeof raw.name!=="string"||
        !Array.isArray(raw.competitors)||!Array.isArray(raw.matches))throw Error("El archivo no contiene una olimpiada válida");
      const fresh=Core.event(raw.name.slice(0,100));
      const ev={...raw,id:fresh.id,status:["draft","active","closed"].includes(raw.status)?raw.status:"draft",
        history:Array.isArray(raw.history)?raw.history.slice(0,1500):[],
        scoring:{...Core.scoring(),...(raw.scoring||{})},
        matches:raw.matches.slice(0,1000),competitors:raw.competitors.slice(0,120),updatedAt:fresh.createdAt};
      ev.history.unshift({id:Core.uid(),at:fresh.createdAt,action:"import",detail:"Copia importada",author:"Anfitrión"});
      this.event=ev;this.id=ev.id;this.revision=0;this.conflict=false;this.error="";this.dirty=false;
      this.local();
      await this.publish();
      return ev;
    }
    viewerUrl(){
      const url=new URL("./olimpiada.html",location.href);
      url.searchParams.set("id",this.id);return url.href;
    }
    editorUrl(){
      const url=this.viewerUrl();
      const key=localStorage.getItem(ownerKey(this.id));
      return key?url+"#key="+key:"";
    }
  }
  window.OlympiadStore=new Store();
})();
