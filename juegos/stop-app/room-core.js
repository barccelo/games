/* Compact, bounded snapshots. No ink is transmitted while a player is writing. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.StopRoomCore=api;
})(globalThis,function(){
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const MAX_POINTS=160,MAX_LINES=80;
  const clamp=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
  function distance(p,a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;
    const t=d?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d)):0;
    return (p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;
  }
  function simplify(points,tolerance){
    if(points.length<=2)return points;
    const keep=new Uint8Array(points.length);keep[0]=keep[points.length-1]=1;
    const stack=[[0,points.length-1]],threshold=tolerance*tolerance;
    while(stack.length){const [a,b]=stack.pop();let best=threshold,at=-1;
      for(let i=a+1;i<b;i++){const d=distance(points[i],points[a],points[b]);if(d>best){best=d;at=i}}
      if(at!==-1){keep[at]=1;stack.push([a,at],[at,b])}
    }return points.filter((_,i)=>keep[i]);
  }
  function sample(lines){
    let strokes=lines.filter(l=>Array.isArray(l)&&l.length).map(l=>l.filter(p=>Array.isArray(p)&&p.length>=2).map(p=>[clamp(p[0]),clamp(p[1])])).filter(l=>l.length);
    if(strokes.length>MAX_LINES){const step=strokes.length/MAX_LINES;strokes=Array.from({length:MAX_LINES},(_,i)=>strokes[Math.floor(i*step)])}
    let tolerance=.0015,out=strokes.map(l=>simplify(l,tolerance));
    while(out.reduce((n,l)=>n+l.length,0)>MAX_POINTS&&tolerance<2){tolerance*=1.7;out=strokes.map(l=>simplify(l,tolerance))}
    // Even extremely fragmented drawings stay within the network budget.
    if(out.reduce((n,l)=>n+l.length,0)>MAX_POINTS){
      const total=out.reduce((n,l)=>n+l.length,0),ratio=MAX_POINTS/total;
      out=out.map(l=>l.length<=1?l:[l[0],...l.slice(1,-1).filter((_,i)=>Math.floor((i+1)*ratio)>Math.floor(i*ratio)),l[l.length-1]]);
      while(out.reduce((n,l)=>n+l.length,0)>MAX_POINTS){const l=out.reduce((a,b)=>a.length>b.length?a:b);if(l.length<=1)break;l.splice(1,1)}
    }return out;
  }
  function enc(n){const q=Math.round(clamp(n)*4095);return alphabet[q>>6]+alphabet[q&63]}
  function dec(s,i){return ((alphabet.indexOf(s[i])<<6)|alphabet.indexOf(s[i+1]))/4095}
  function pack(round,cats){
    return Array.from({length:cats},(_,i)=>{
      const [w,h]=round.sizes?.[i]||[1000,600];
      const ink=sample(round.answers?.[i]||[]).map(l=>l.map(p=>enc(p[0])+enc(p[1])).join('')).join('.');
      return {t:String(round.texts?.[i]||'').trim().slice(0,100),w:Math.max(1,Math.min(10000,Math.round(w)||1000)),h:Math.max(1,Math.min(10000,Math.round(h)||600)),ink};
    });
  }
  function unpack(data){
    const answers=[],sizes=[],texts=[];
    for(const a of data||[]){const lines=a.ink?a.ink.split('.').map(s=>{const p=[];for(let i=0;i<s.length;i+=4)p.push([dec(s,i),dec(s,i+2)]);return p}):[];
      answers.push(lines);sizes.push([a.w,a.h]);texts.push(a.t);
    }return {answers,sizes,texts};
  }
  function normalize(t){return String(t||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es').replace(/[^a-z0-9]+/g,' ').trim()}
  function hasAnswer(a){return !!a&&(!!a.t?.trim()||!!a.ink)}
  // Deliberate horizontal gestures only; diagonal/vertical scrolling stays native.
  function reviewSwipeStep(dx,dy){
    if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)<48||Math.abs(dx)<Math.abs(dy)*1.4)return 0;
    return dx<0?1:-1;
  }
  // Only exact typed matches are automatic. Handwriting can be linked by the host.
  function groups(players,answers,links,category){
    const ids=players.map(p=>p.id),parent=new Map(ids.map(id=>[id,id]));
    function find(id){while(parent.get(id)!==id){if(!parent.has(id))return null;id=parent.get(id)}return id}
    function union(a,b){const x=find(a),y=find(b);if(x&&y&&x!==y)parent.set(y,x)}
    const seen=new Map();
    for(const id of ids){const t=normalize(answers[id]?.[category]?.t);if(t){if(seen.has(t))union(seen.get(t),id);else seen.set(t,id)}}
    for(const l of links||[])if(l.c===category)union(l.a,l.b);
    const map=new Map();for(const id of ids){const k=find(id);if(!map.has(k))map.set(k,[]);map.get(k).push(id)}
    const out={};let n=0;for(const list of map.values())if(list.length>1){for(const id of list)out[id]=n;n++}return out;
  }
  return {MAX_POINTS,MAX_LINES,pack,unpack,normalize,hasAnswer,groups,reviewSwipeStep};
});
