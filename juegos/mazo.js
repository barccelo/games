(() => {
  const key=value=>String(value??"").toLocaleLowerCase("es").normalize("NFD")
    .replace(/n\u0303/g,"ñ").replace(/[\u0300-\u036f]/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  function mix(list){
    const a=[...list];
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  // El historial solo necesita identificadores. No copia los textos privados.
  function id(value){
    let a=2166136261,b=5381;
    for(const c of key(value)){
      a=Math.imul(a^c.codePointAt(0),16777619);
      b=Math.imul(b,33)^c.codePointAt(0);
    }
    return (a>>>0).toString(36)+"."+(b>>>0).toString(36);
  }
  const decks=new Map();
  function deck(mode){
    if(decks.has(mode))return decks.get(mode);
    const storage="games:seen:1:"+mode;
    let seen=new Set(),memoryOnly=false;
    function read(){
      if(memoryOnly)return;
      try{
        const data=JSON.parse(localStorage.getItem(storage)||"[]");
        if(Array.isArray(data))seen=new Set(data);
      }catch{}
    }
    read();
    window.addEventListener("storage",e=>{if(!e.key||e.key===storage)read();});
    function save(){
      try{localStorage.setItem(storage,JSON.stringify([...seen]));}
      catch{memoryOnly=true;}
    }
    const used=value=>seen.has(id(value));
    function mark(...words){
      read();
      for(const word of words)if(key(word))seen.add(id(word));
      save();
    }
    function fresh(list,limit=Infinity){
      const unique=new Set(),result=[];
      for(const item of list){
        const value=typeof item==="string"?item:item?.word;
        const k=key(value);
        if(!k||unique.has(k)||used(value))continue;
        unique.add(k);
        result.push(item);
        if(result.length>=limit)break;
      }
      return result;
    }
    async function reset(){
      if(!await GamesUI.confirm("¿Borrar las palabras usadas en este juego? Podrán volver a salir para cualquier equipo."))return false;
      seen.clear();save();return true;
    }
    const api={used,mark,fresh,reset};
    decks.set(mode,api);
    return api;
  }
  window.Mazo={deck,key,mix};
})();