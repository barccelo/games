(() => {
  const games=[
    ["coctel","Cóctel de Letras","./coctel.html"],
    ["contacto","Contacto","./contacto.html"],["cadena","Cadena silábica",""],
    ["invertidas","Charadas invertidas","./invertidas.html"],
    ["mescla","MESCLA","https://play.google.com/store/apps/details?id=com.gartic.mescla"],
    ["amigos","Amigos de Mierda","https://amigos-de-mierda.mbckp-at.workers.dev/"],
    ["charadas","Charadas Pro Max","./charadas.html"],["clave","La clave es","./clave.html"],
    ["conecta","Conecta 8","https://conectaocho.mbckp-at.workers.dev"],
    ["ia","Lo dice la IA",""],["stop-app","STOP","./stop-app/index.html"],["stop","Stop rodado","./stop.html"],
    ["dark","Dark stories",""],["mentiroso","Mentiroso",""],
    ["papelito","Papelito","./papelito.html"],["letras","Letras cruzadas","./letras.html"],
    ["numeros","Números cruzados","./numeros.html"],["alphabetics","Alphabetics","./alphabetics.html"],
    ["pasapalabras","Pasapalabras","https://pasapalabras.mbckp-at.workers.dev"],
    ["cancion","Adivina la canción","./cancion.html"],["prohibida","Palabra prohibida","./prohibida.html"],
    ["antifaz","Antifaz","./antifaz.html"],["dobles","Dobles y triples","./dobles.html"],
    ["buzzer","Buzzer","https://barccelo.github.io/buzzerforgames/"],
    ["stuno","Stuno","https://stuno.mbckp-at.workers.dev"],
    ["basta","Basta","../basta/index.html"]
  ].map(([id,name,url])=>({id,name,url}));
  const colors=["#386be9","#e2534c","#56ae70","#f3a137","#9b4ac8","#12b9d1","#ee6f9e","#788ea9","#80bd5e","#ce7660"];
  const uid=()=>globalThis.crypto?.randomUUID?.()||"id-"+Math.random().toString(36).slice(2);
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const norm=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/\s+/g," ");
  const date=value=>value?new Date(value).toLocaleString("es",{dateStyle:"medium",timeStyle:"short"}):"—";
  const game=id=>games.find(g=>g.id===id)||{id,name:id,url:""};
  const scoring=()=>({win:3,draw:1,loss:0});
  function event(name){
    return {id:"local-"+uid(),name:name.trim(),description:"",status:"draft",createdAt:new Date().toISOString(),
      updatedAt:new Date().toISOString(),scoring:scoring(),competitors:[],matches:[],history:[]};
  }
  function rankMatch(match,rules){
    const sorted=(match.entries||[]).filter(x=>match.competitorIds.includes(x.competitorId))
      .map(x=>({...x,rawScore:Number(x.rawScore)||0}))
      .sort((a,b)=>b.rawScore-a.rawScore);
    let place=0,previous=null;
    return sorted.map((entry,i)=>{
      if(entry.rawScore!==previous){place=i+1;previous=entry.rawScore;}
      const topCount=sorted.filter(x=>x.rawScore===sorted[0]?.rawScore).length;
      const outcome=place===1?(topCount>1?"draw":"win"):"loss";
      return {competitorId:entry.competitorId,rawScore:entry.rawScore,position:place,outcome,
        tournamentPoints:Number(rules[outcome])||0,source:match.source||"manual"};
    });
  }
  function standings(ev){
    const map=new Map((ev.competitors||[]).map(x=>[x.id,{
      id:x.id,name:x.name,type:x.type,color:x.color,members:x.members||[],
      active:x.active!==false,played:0,wins:0,draws:0,losses:0,points:0,percentage:0
    }]));
    for(const match of ev.matches||[]){
      if(match.status!=="closed")continue;
      for(const row of rankMatch(match,ev.scoring)){
        const value=map.get(row.competitorId);if(!value)continue;
        value.played++;
        value[row.outcome==="win"?"wins":row.outcome==="draw"?"draws":"losses"]++;
        value.points+=row.tournamentPoints;
      }
    }
    const rows=[...map.values()].filter(x=>x.active||x.played);
    rows.forEach(x=>{x.percentage=x.played?(x.wins+x.draws/2)/x.played*100:0;});
    return rows.sort((a,b)=>b.points-a.points||b.wins-a.wins||b.percentage-a.percentage||a.losses-b.losses||a.name.localeCompare(b.name,"es"));
  }
  const scoreMatch=(ev,match)=>rankMatch(match,ev.scoring);
  function audit(ev,action,detail,matchId=null,before=null,after=null,author="Anfitrión"){
    ev.history=Array.isArray(ev.history)?ev.history:[];
    ev.history.unshift({id:uid(),at:new Date().toISOString(),action,detail,matchId,
      author:author||"Anfitrión",before,after});
    ev.history=ev.history.slice(0,2000);
    ev.updatedAt=new Date().toISOString();
  }
  function csv(rows){
    const quote=s=>'"'+String(s??"").replace(/"/g,'""')+'"';
    return rows.map(row=>row.map(quote).join(",")).join("\r\n");
  }
  window.OlympiadCore={games,colors,uid,esc,norm,date,game,event,scoring,rankMatch,scoreMatch,standings,audit,csv};
})();
