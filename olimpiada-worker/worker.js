const ORIGINS=new Set(["https://barccelo.github.io","http://localhost:8000","http://127.0.0.1:8000"]);
const MAX_BYTES=300000;
function headers(request){
  const origin=request.headers.get("Origin");
  return {
    "Access-Control-Allow-Origin":ORIGINS.has(origin)?origin:"https://barccelo.github.io",
    "Access-Control-Allow-Methods":"GET,POST,PUT,OPTIONS",
    "Access-Control-Allow-Headers":"Content-Type,X-Olympiad-Key",
    "Access-Control-Max-Age":"86400",
    "Vary":"Origin",
    "Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff"
  };
}
function json(request,data,status=200){
  return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8",...headers(request)}});
}
function error(request,status,message){return json(request,{error:message},status);}
function secret(bytes=24){
  const data=crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(data,x=>x.toString(16).padStart(2,"0")).join("");
}
async function hash(value){
  const bytes=new TextEncoder().encode(value);
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
}
async function payload(request){
  if(Number(request.headers.get("Content-Length")||0)>MAX_BYTES)throw new Error("Contenido demasiado grande");
  const raw=await request.text();
  if(raw.length>MAX_BYTES)throw new Error("Contenido demasiado grande");
  return JSON.parse(raw);
}
function check(data){
  if(!data||typeof data!=="object"||Array.isArray(data))return false;
  if(typeof data.name!=="string"||!data.name.trim()||data.name.length>110)return false;
  if(!["draft","active","closed"].includes(data.status))return false;
  if(!Array.isArray(data.competitors)||data.competitors.length>128)return false;
  if(!Array.isArray(data.matches)||data.matches.length>1500)return false;
  if(!Array.isArray(data.history)||data.history.length>5000)return false;
  return true;
}
export default {
  async fetch(request,env){
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers:headers(request)});
    const url=new URL(request.url);
    const path=url.pathname;
    if(path==="/health"&&request.method==="GET")return json(request,{ok:true,service:"games-olimpiada"});
    try{
      if(path==="/api/events"&&request.method==="POST"){
        const body=await payload(request);
        const data=body?.data;
        if(!check(data))return error(request,400,"Datos de olimpiada inválidos");
        const id=secret(10),ownerKey=secret(32),ownerHash=await hash(ownerKey);
        data.id=id;
        const now=new Date().toISOString();
        await env.DB.prepare("INSERT INTO olympiads(id,owner_hash,revision,data,created_at,updated_at) VALUES(?,?,1,?,?,?)")
          .bind(id,ownerHash,JSON.stringify(data),now,now).run();
        return json(request,{id,ownerKey,revision:1,data},201);
      }
      const m=path.match(/^\/api\/events\/([a-f0-9]{20})$/);
      if(!m)return error(request,404,"Ruta inexistente");
      const id=m[1];
      if(request.method==="GET"){
        const row=await env.DB.prepare("SELECT revision,data,updated_at FROM olympiads WHERE id=?")
          .bind(id).first();
        if(!row)return error(request,404,"Olimpiada inexistente");
        return json(request,{id,revision:row.revision,data:JSON.parse(row.data),updatedAt:row.updated_at});
      }
      if(request.method==="PUT"){
        const key=request.headers.get("X-Olympiad-Key");
        if(!key||!/^[a-f0-9]{64}$/.test(key))return error(request,403,"Clave de edición requerida");
        const body=await payload(request);
        if(!check(body?.data)||body.data.id!==id)return error(request,400,"Datos de olimpiada inválidos");
        if(!Number.isSafeInteger(body.revision)||body.revision<1)return error(request,400,"Revisión requerida");
        const ownerHash=await hash(key),now=new Date().toISOString();
        const result=await env.DB.prepare("UPDATE olympiads SET revision=revision+1,data=?,updated_at=? WHERE id=? AND owner_hash=? AND revision=?")
          .bind(JSON.stringify(body.data),now,id,ownerHash,body.revision).run();
        if(result.meta?.changes===1)return json(request,{id,revision:body.revision+1,updatedAt:now});
        const found=await env.DB.prepare("SELECT owner_hash,revision FROM olympiads WHERE id=?").bind(id).first();
        if(!found)return error(request,404,"Olimpiada inexistente");
        if(found.owner_hash!==ownerHash)return error(request,403,"La clave de edición no es válida");
        return json(request,{error:"La olimpiada cambió en otro dispositivo",revision:found.revision},409);
      }
      return error(request,405,"Método no permitido");
    }catch(e){
      if(e instanceof SyntaxError)return error(request,400,"JSON inválido");
      if(e?.message==="Contenido demasiado grande")return error(request,413,e.message);
      return error(request,500,"No se pudo completar la operación");
    }
  }
};
