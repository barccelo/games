'use strict';
// Room state is event driven. Drawings stay local until the review opens.
const endpoint='wss://stop-online.mbckp-at.workers.dev/room/';
const inviteBase='https://barccelo.github.io/stop/online.html';
const sessionKey='stop-online-session-v1';
const core=StopRoomCore;
let commandSerial=0,session=null,room=null,me=null,socket=null,connected=false,tries=0,reconnectTimer=null,manuallyClosed=false,pending=false,errorText='',entryMode='join';
let sharedAnswers={},reviewIndex=0,answerPublishError='',reviewDialog=null,proposedLetter='',cachedOwn=null;
const queryRoom=(new URLSearchParams(location.search).get('room')||'').toUpperCase();
const validCode=v=>/^[A-HJ-NP-Z2-9]{8}$/.test(v);
const defaultCats=[...state.cats],letters='ABCDEFGHIJLMNOPRSTUV';
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function put(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function del(key){try{localStorage.removeItem(key)}catch{}}
const draftKey=()=>session?'stop-online-draft-'+session.token:null;
function makeToken(){return [...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('')}
function makeCode(){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return [...crypto.getRandomValues(new Uint8Array(8))].map(n=>chars[n&31]).join('')}
function host(){return !!room&&me===room.host}
function roomLink(){return inviteBase+'?room='+encodeURIComponent(session.code)}
function remember(){put(sessionKey,session)}
function draftSave(){if(session&&state.current)put(draftKey(),{round:state.onlineRound,current:state.current,index:state.index,inputMode:state.inputMode,showCategorySidebar:state.showCategorySidebar})}
const localSave=save;
save=function(){draftSave();updateWritingTools()};
const gameRender=render,gameMenu=openMenu,gameCloseMenu=closeMenu;
closeMenu=function(){reviewDialog=null;gameCloseMenu()};
function resetScreen(){finishStroke();closeMenu();if(observer)observer.disconnect();canvas=null;ctx=null;activeStroke=null;activePointer=null;document.body.classList.remove('is-writing')}
function page(inner){
  resetScreen();state.screen='online-room';
  app.innerHTML='<div class="page onlinepage"><div class="top"><a href="index.html" id="offlineBack">'+icon('back')+' STOP local</a><span class="onlinebadge">En línea</span></div>'+inner+'</div>';
  bind('offlineBack',e=>{if(session){e.preventDefault();leaveRoom()}});
}
function entry(){
  const initialName=read('stop-online-name')||'';
  page('<h1>STOP en línea</h1><p>Una sala, la misma letra y las mismas rondas.</p><div class="segment"><button id="modeJoin" class="'+(entryMode==='join'?'active':'')+'">Unirse a una sala</button><button id="modeCreate" class="'+(entryMode==='create'?'active':'')+'">Crear sala</button></div><form id="entryForm"><label for="playerName">Tu nombre</label><input id="playerName" required maxlength="24" autocomplete="nickname" placeholder="Nombre" value="'+esc(initialName)+'">'+
    (entryMode==='join'?'<label for="codeInput">Código de sala</label><input id="codeInput" required maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="8 caracteres" value="'+esc(validCode(queryRoom)?queryRoom:'')+'">':'<label for="catInput">Categorías (una por línea)</label><textarea id="catInput" maxlength="720">'+esc(defaultCats.join('\n'))+'</textarea>')+
    '<div class="actions"><button class="primary" type="submit">'+(entryMode==='join'?'Entrar':'Crear sala')+'</button></div></form><p id="entryError" class="onlineerror" role="alert">'+esc(errorText)+'</p><p class="footnote">Hasta 20 participantes · Los dibujos solo se comparten al abrir la revisión.</p>');
  bind('modeJoin',()=>{entryMode='join';errorText='';entry()});bind('modeCreate',()=>{entryMode='create';errorText='';entry()});
  el('entryForm').onsubmit=e=>{e.preventDefault();const name=el('playerName').value.trim();if(!name)return;
    const mode=entryMode,code=mode==='create'?makeCode():el('codeInput').value.trim().toUpperCase();
    if(!validCode(code)){el('entryError').textContent='Introduce los 8 caracteres del código.';return}
    const cats=mode==='create'?el('catInput').value.split('\n').map(x=>x.trim()).filter(Boolean):[];
    if(mode==='create'&&(!cats.length||cats.length>20||cats.some(x=>x.length>35)||new Set(cats.map(x=>x.toLowerCase())).size!==cats.length)){el('entryError').textContent='Elige de 1 a 20 categorías distintas (máximo 35 caracteres).';return}
    put('stop-online-name',name);session={code,name,token:makeToken(),mode,cats};remember();tries=0;manuallyClosed=false;errorText='';connect();
  };
}
function connect(){
  if(!session||manuallyClosed)return;
  clearTimeout(reconnectTimer);if(socket){socket.onclose=null;socket.close()}
  connected=false;pending=false;renderOnline();
  const ws=new WebSocket(endpoint+session.code);socket=ws;
  ws.onopen=()=>{if(ws!==socket)return;ws.send(JSON.stringify({type:session.joined?'resumeConnection':session.mode==='create'?'create':'join',protocol:2,name:session.name,token:session.token,cats:session.cats}))};
  ws.onmessage=e=>{if(ws!==socket)return;let m;try{m=JSON.parse(e.data)}catch{return}
    if(m.type==='welcome'){connected=true;pending=false;tries=0;errorText='';me=m.id;session.joined=true;remember();applyRoom(m.state,true)}
    else if(m.type==='state'){pending=false;applyRoom(m.state,false)}
    else if(m.type==='answers'){if(room?.round===m.round&&room.phase==='review'){sharedAnswers[m.id]=m.data;if(state.screen==='review')updateReviewOnline()}}
    else if(m.type==='error'){pending=false;errorText=m.message;if(!connected){endSession(m.message);return}
      if(/respuestas|dibujo|categorías/i.test(m.message)&&room?.phase==='review')answerPublishError=m.message;
      toast(m.message);if(state.screen==='review')updateReviewOnline();else renderOnline()}
    else if(['closed','left','replaced'].includes(m.type))endSession(m.type==='closed'?'La sala se cerró.':m.type==='replaced'?'La sesión se abrió en otra pestaña.':'Saliste de la sala.',m.type==='replaced');
  };
  ws.onclose=()=>{if(ws!==socket||manuallyClosed||!session)return;connected=false;pending=false;finishStroke();draftSave();renderOnline();if(tries<6){const delay=Math.min(1000*2**tries++,30000);reconnectTimer=setTimeout(connect,delay)}};
}
function applyRoom(next,force){
  if(room&&!force&&next.rev<=room.rev)return;
  const prior=room;room=next;state.cats=[...room.cats];
  if(['lobby','between'].includes(room.phase)&&(!prior||prior.phase!==room.phase))proposedLetter=room.nextLetter||'A';
  if(!prior||prior.round!==room.round||(prior.phase==='review'&&room.phase!=='review')){sharedAnswers={};answerPublishError='';reviewIndex=0;reviewDialog=null;cachedOwn=null}
  if(prior?.phase!=='review'&&room.phase==='review')cachedOwn=null;
  if(room.round&&state.onlineRound!==room.round){
    const d=read(draftKey());state.onlineRound=room.round;
    state.current=d?.round===room.round?d.current:{letter:room.letter,cats:[...room.cats],answers:room.cats.map(()=>[]),sizes:room.cats.map(()=>null),scores:room.cats.map(()=>null)};
    state.index=d?.round===room.round?d.index:0;state.inputMode=d?.inputMode||state.inputMode||'pen';state.showCategorySidebar=d?.showCategorySidebar||false;state.rounds=[];reviewRound=-1;reviewMode='overview';
  }
  if(state.current&&room.letter&&state.current.letter!==room.letter){
    state.current.letter=room.letter;draftSave();
    if(prior?.round===room.round)toast('El anfitrión cambió la letra a '+room.letter+'. Se conservaron las respuestas.');
    const letter=document.querySelector('.playletter');if(letter){letter.textContent=room.letter;letter.setAttribute('aria-label','Letra en juego: '+room.letter)}
    const live=document.querySelector('.liveletter');if(live)live.textContent=room.letter;
    if(el('typed'))el('typed').setAttribute('aria-label','Respuesta para '+room.cats[state.index]+', letra '+room.letter);
  }
  if(prior?.phase==='review'&&room.phase==='playing'&&state.current){state.current.scores=state.current.scores.map(()=>null);draftSave()}
  if(!force&&prior?.phase===room.phase&&prior?.round===room.round&&state.screen==='play')return;
  if(!force&&prior?.phase===room.phase&&room.phase==='review'&&state.screen==='review'){updateReviewOnline();queuePublishAnswers();return}
  renderOnline();
}
function command(type,more={}){
  if(!connected||socket?.readyState!==WebSocket.OPEN||pending){toast('Espera a que se sincronice la sala.');return false}
  pending=true;const serial=++commandSerial;
  socket.send(JSON.stringify({type,round:room?.round||0,...more}));
  setTimeout(()=>{if(pending&&serial===commandSerial){pending=false;toast('No se recibió confirmación. Comprueba tu conexión.')}},5000);return true;
}
function endSession(message,preserve=false){
  manuallyClosed=true;clearTimeout(reconnectTimer);if(socket){socket.onclose=null;socket.close();socket=null}
  if(session&&!preserve){del(draftKey());del(sessionKey)}session=null;room=null;me=null;connected=false;pending=false;state.current=null;state.onlineRound=0;sharedAnswers={};errorText=message;entry();
}
function leaveRoom(){if(!session)return;if(!confirm(host()?'¿Cerrar la sala para todos?':'¿Salir de esta sala?'))return;if(connected)command(host()?'close':'leave');else endSession('Saliste de la sala.')}
async function shareRoom(){const url=roomLink();if(navigator.share){try{await navigator.share({title:'STOP',text:'Únete a mi sala de STOP. Código: '+session.code,url});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(url);toast('Enlace copiado')}catch{prompt('Copia el enlace de la sala',url)}}
function scoreTable(){
  if(!room.history.length)return '<p class="footnote">Las puntuaciones aparecerán al cerrar la primera ronda.</p>';
  const names=new Map(room.players.map(p=>[p.id,p.name]));room.history.forEach(r=>r.results.forEach(p=>names.set(p.id,p.name)));
  const rows=[...names].map(([id,name])=>{const rounds=room.history.map(r=>r.results.find(x=>x.id===id)?.total);return {name,rounds,total:rounds.reduce((a,v)=>a+(v??0),0)}}).sort((a,b)=>b.total-a.total);
  return '<div class="onlineboard" tabindex="0" aria-label="Clasificación desplazable"><table><thead><tr><th>Jugador</th>'+room.history.map(r=>'<th>R'+r.round+' · '+esc(r.letter)+'</th>').join('')+'<th>Total</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><span>'+esc(r.name)+'</span></td>'+r.rounds.map(v=>'<td>'+(v??'—')+'</td>').join('')+'<td>'+r.total+'</td></tr>').join('')+'</tbody></table></div>'+(room.history.length>2?'<p class="boardhint">Desliza a la derecha para ver todas las rondas.</p>':'');
}
function roomPage(){
  const phase=room.phase,paused=phase==='paused',between=['lobby','between'].includes(phase),isHost=host();
  const stopper=room.players.find(p=>p.id===room.stoppedBy);
  let controls='';
  if(paused)controls='<div class="onlineletter">'+esc(room.letter)+'</div><p>'+ (stopper?esc(stopper.name)+' hizo STOP.':'La ronda está pausada.')+'</p>'+
    (isHost?'<div class="onlinepair"><button id="resumeRound" class="primary">Reanudar</button><button id="reviewRound" class="secondary">Puntuar ronda</button></div><button id="changeLetter" class="textaction">Cambiar letra</button>':'<p>Espera a que el anfitrión reanude o abra la puntuación.</p>');
  else if(between){
    const next=proposedLetter||room.nextLetter||'A';
    controls=isHost?(room.round>=30?'<p>Se alcanzaron las 30 rondas.</p>':
      '<div class="letterbox"><label for="roundLetter">Letra de la ronda '+(room.round+1)+'</label><input id="roundLetter" class="letterinput" maxlength="1" value="'+esc(next)+'" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>'+
      '<div class="onlinepair"><button id="randomLetter" class="secondary">Sortear letra</button><button id="startRound" class="primary">Iniciar ronda</button></div>'):
      '<div class="letterbox"><label>Letra elegida por el anfitrión</label><div class="onlineletter">'+esc(next)+'</div></div><p>Espera a que el anfitrión inicie la ronda.</p>';
  }
  page('<h1>'+ (paused?(stopper?'¡STOP!':'Ronda pausada'):phase==='between'?'Ronda terminada':'Sala de STOP')+'</h1>'+controls+
    '<div class="onlinecard"><div class="row"><div><span class="eyebrow">Código</span><div class="onlinecode">'+esc(session.code)+'</div></div><button id="shareRoom" class="secondary">Compartir</button></div><div class="eyebrow">'+room.players.length+' participantes · '+(isHost?'Eres anfitrión':'Invitado')+'</div></div>'+
    '<div class="onlinecard"><h2>Participantes</h2>'+room.players.map(p=>'<div class="onlineplayer"><span>'+esc(p.name)+(p.id===me?' (tú)':'')+'</span><span class="eyebrow">'+(p.id===room.host?'Anfitrión':'Jugador')+'</span></div>').join('')+'</div>'+
    '<div class="onlinecard"><h2>Clasificación</h2>'+scoreTable()+'</div><button id="leaveRoom" class="onlinequit">'+(isHost?'Cerrar sala':'Salir de la sala')+'</button>');
  bind('shareRoom',shareRoom);bind('leaveRoom',leaveRoom);bind('resumeRound',()=>command('resume'));bind('reviewRound',()=>command('review'));bind('changeLetter',()=>letterSheet());
  if(el('roundLetter'))el('roundLetter').oninput=()=>{const l=el('roundLetter').value.trim().toUpperCase();proposedLetter=l;if(/^[A-ZÑ]$/.test(l)&&l!==room.nextLetter)command('nextLetter',{letter:l})};
  bind('randomLetter',()=>{const used=new Set(room.history.map(r=>r.letter)),pool=[...letters].filter(l=>!used.has(l)&&l!==el('roundLetter').value.toUpperCase());const options=pool.length?pool:[...letters].filter(l=>l!==el('roundLetter').value.toUpperCase());const l=options[crypto.getRandomValues(new Uint32Array(1))[0]%options.length];el('roundLetter').value=l;proposedLetter=l;command('nextLetter',{letter:l})});
  bind('startRound',()=>{const l=el('roundLetter').value.trim().toUpperCase();if(!/^[A-ZÑ]$/.test(l))return toast('Elige una letra válida.');if(room.history.some(r=>r.letter===l)&&!confirm('Esa letra ya se jugó. ¿Iniciar igualmente?'))return;command('start',{letter:l})});
}
function sheet(html){finishStroke();menuOpen=true;overlay.innerHTML='<div class="sheetbackdrop" id="onlineBackdrop"><section class="sheet" role="dialog" aria-modal="true">'+html+'</section></div>';el('onlineBackdrop').onclick=e=>{if(e.target===el('onlineBackdrop'))closeMenu()};bind('sheetClose',()=>{reviewDialog=null;closeMenu()})}
function letterSheet(){
  if(!host()||!['playing','paused'].includes(room.phase))return;
  sheet('<div class="handle"></div><div class="row"><h2>Cambiar letra</h2>'+ib('sheetClose','x','Cerrar')+'</div><p>Se conservan las respuestas y las puntuaciones de rondas anteriores. Revisa lo escrito con la nueva letra.</p><label for="newLetter">Nueva letra</label><input id="newLetter" class="letterinput" maxlength="1" value="'+esc(room.letter)+'" autocapitalize="characters"><div class="actions"><button id="confirmLetter" class="primary">Cambiar para todos</button></div>');
  bind('confirmLetter',()=>{const l=el('newLetter').value.trim().toUpperCase();if(!/^[A-ZÑ]$/.test(l))return toast('Elige una letra válida.');if(l===room.letter)return closeMenu();if(room.history.some(r=>r.letter===l)&&!confirm('Esa letra ya se jugó. ¿Usarla igualmente?'))return;if(command('changeLetter',{letter:l}))closeMenu()});
}
function stopOnline(){
  finishStroke();const missing=emptyAnswers(state.current);
  if(!missing.length){closeMenu();command('stop');return}
  sheet('<div class="handle"></div><div class="row"><h2>¿Hacer STOP?</h2>'+ib('sheetClose','x','Cerrar')+'</div><p>Quedan '+missing.length+' '+(missing.length===1?'casilla vacía':'casillas vacías')+'. Si terminas, podrás puntuarlas con 0.</p><div class="onlinepair"><button id="keepWriting" class="secondary">Seguir escribiendo</button><button id="confirmStop" class="primary">Terminar</button></div>');
  bind('keepWriting',closeMenu);bind('confirmStop',()=>{closeMenu();command('stop')});
}
stopRound=stopOnline;
openMenu=function(){gameMenu();bind('stop',stopOnline);bind('emptyStop',stopOnline)};
function playOnline(){
  state.screen='play';gameRender();bind('writeStop',stopOnline);
  bind('exitLetter',()=>{finishStroke();if(host())command('pause');else toast('El anfitrión controla la ronda.')});
  const letter=document.querySelector('.playletter');
  if(letter&&host()){const b=document.createElement('button');b.className='playletter hostletter';b.textContent=room.letter;b.title='Cambiar letra';b.setAttribute('aria-label','Cambiar letra actual, '+room.letter);letter.replaceWith(b);b.onclick=letterSheet}
  const status=document.createElement('div');status.className='onlinestatus';status.innerHTML='<span>Ronda '+room.round+' · Letra <b class="liveletter">'+esc(room.letter)+'</b> · Sala '+esc(session.code)+'</span>'+(host()?'<button id="pauseRound">Pausar</button>':'<span>En juego</span>');document.querySelector('.writing header').after(status);
  bind('pauseRound',()=>{finishStroke();command('pause')});el('exitLetter').title=host()?'Pausar ronda':'Ronda en línea';el('exitLetter').setAttribute('aria-label',el('exitLetter').title);
}
function queuePublishAnswers(){
  if(!connected||room?.phase!=='review'||!state.current||room.ready?.includes(me)||pending||answerPublishError)return;
  setTimeout(()=>{if(!connected||room?.phase!=='review'||room.ready?.includes(me)||pending||answerPublishError||!state.current)return;
    finishStroke();command('answers',{data:myPacked()});
  },0);
}
function myPacked(){return cachedOwn??(cachedOwn=state.current?core.pack(state.current,room.cats.length):[])}
function allAnswers(){return {...sharedAnswers,...(me&&state.current?{[me]:sharedAnswers[me]||myPacked()}:{} )}}
function scoreClass(v){return v===0?'zero':v===50?'repeat':v===100?'unique':'unscored'}
function answerMarkup(data,c){if(!data)return '<span class="empty">Sin compartir</span>';const r=core.unpack(data);return inkSVG(r,c)}
function groupBadge(g,id){if(g[id]===undefined)return '';return '<span class="matchbadge match-'+(g[id]%6)+'">Coincide '+String.fromCharCode(65+g[id]%26)+'</span>'}
function reviewOnline(){
  if(!state.current){page('<h1>Revisión</h1><p>Esperando la ronda…</p>');return}
  state.screen='review';ensureText(state.current);
  for(const i of emptyAnswers(state.current))if(state.current.scores[i]===null)state.current.scores[i]=0;
  reviewIndex=Math.max(0,Math.min(reviewIndex,room.cats.length-1));
  app.innerHTML='<section class="review online-review"><div class="reviewtop"><div><h1>Puntuar ronda '+room.round+'</h1><div class="eyebrow">Letra '+esc(room.letter)+' · Revisión compartida</div></div><span class="onlinebadge">En línea</span></div>'+
    '<nav class="reviewcategories" aria-label="Categorías de la ronda"></nav><div id="reviewContent"></div><div class="onlineReviewPanel"><div id="onlineReviewStatus" role="status"></div><div class="onlinepair"><button id="saveRound" class="primary">Enviar puntos</button>'+(host()?'<button id="resumeReview" class="secondary">Reanudar</button><button id="finishRound" class="secondary">Cerrar ronda</button>':'')+'</div></div></section>';
  bind('saveRound',()=>{if(state.current.scores.some(x=>x===null))return toast('Puntúa todas las categorías.');command('score',{scores:state.current.scores})});
  bind('resumeReview',()=>{if(confirm('¿Reanudar la misma letra? Se conservarán las respuestas y se anularán los puntos provisionales.'))command('resume')});
  bind('finishRound',()=>{const all=room.players.every(p=>Object.hasOwn(room.scores,p.id));if(all||confirm('Faltan puntuaciones. ¿Cerrar y asignar 0 a quienes no enviaron?'))command('finish',{force:!all})});
  updateReviewOnline();queuePublishAnswers();
}
function updateReviewOnline(){
  if(state.screen!=='review'||!el('reviewContent')||!state.current)return;
  const c=reviewIndex,answers=allAnswers(),g=core.groups(room.players,answers,room.links||[],c);
  const strip=document.querySelector('.reviewcategories'),left=strip.scrollLeft;
  strip.innerHTML=room.cats.map((name,i)=>'<button class="reviewcat '+(i===c?'active':'')+'" data-review-cat="'+i+'" aria-current="'+(i===c?'step':'false')+'"><span>'+esc(name)+'</span>'+(state.current.scores[i]!==null?'<small class="score-'+scoreClass(state.current.scores[i])+'">'+state.current.scores[i]+'</small>':'')+'</button>').join('');
  strip.scrollLeft=left;
  strip.querySelectorAll('[data-review-cat]').forEach(b=>b.onclick=()=>{reviewIndex=+b.dataset.reviewCat;updateReviewOnline();document.querySelector('.reviewcat.active')?.scrollIntoView({block:'nearest',inline:'nearest'})});
  const own=answers[me],score=state.current.scores[c],content=el('reviewContent');
  content.innerHTML='<div class="review-category-head"><button id="catPrev" class="icon" aria-label="Categoría anterior" '+(c===0?'disabled':'')+'>'+icon('left')+'</button><div><h2>'+esc(room.cats[c])+'</h2><span class="eyebrow">'+(c+1)+' de '+room.cats.length+'</span></div><button id="catNext" class="icon" aria-label="Categoría siguiente" '+(c===room.cats.length-1?'disabled':'')+'>'+icon('right')+'</button></div>'+
    '<div class="ownreview"><div class="eyebrow">Tu respuesta</div><div class="answer">'+answerMarkup(own,c)+'</div><div class="scorebuttons" role="group" aria-label="Puntuar tu respuesta">'+[0,50,100].map(v=>'<button data-score-value="'+v+'" class="score-'+scoreClass(v)+(score===v?' selected':'')+'" aria-pressed="'+(score===v)+'">'+v+'<small>'+(v===0?'No válida':v===50?'Repetida':'Única')+'</small></button>').join('')+'</div></div>'+
    '<div class="sharedhead"><h2>Respuestas de la sala</h2><span class="eyebrow">Toca para ampliar</span></div><div class="sharedcards">'+room.players.map(p=>{
      const a=answers[p.id],v=p.id===me?score:room.scoreDetails?.[p.id]?.[c];
      return '<button class="sharedcard '+(g[p.id]!==undefined?'match-card-'+(g[p.id]%6):'')+'" data-player="'+esc(p.id)+'"><span class="sharedname">'+esc(p.name)+(p.id===me?' · Tú':'')+'</span><span class="sharedpreview">'+answerMarkup(a,c)+'</span><span class="cardtags">'+groupBadge(g,p.id)+(v===0||v===50||v===100?'<span class="scoretag score-'+scoreClass(v)+'">'+v+' pts</span>':'<span class="scoretag score-unscored">Pendiente</span>')+'</span></button>';
    }).join('')+'</div><p class="reviewnote">Las coincidencias de texto se agrupan automáticamente. En dibujos, el anfitrión puede vincular respuestas iguales.</p>'+
    (host()&&(room.links||[]).some(l=>l.c===c)?'<button id="clearLinks" class="textaction">Quitar vínculos manuales de esta categoría</button>':'');
  bind('catPrev',()=>{reviewIndex--;updateReviewOnline()});bind('catNext',()=>{reviewIndex++;updateReviewOnline()});
  content.querySelectorAll('[data-score-value]').forEach(b=>b.onclick=()=>{const v=+b.dataset.scoreValue;if(!core.hasAnswer(own?.[c])&&v!==0)return toast('Una casilla vacía vale 0.');state.current.scores[c]=v;draftSave();updateReviewOnline()});
  content.querySelectorAll('[data-player]').forEach(b=>b.onclick=()=>showPlayerDetail(b.dataset.player));
  bind('clearLinks',()=>command('clearLinks',{c}));
  const count=room.players.filter(p=>Object.hasOwn(room.scores,p.id)).length,submitted=Object.hasOwn(room.scores,me),done=state.current.scores.every(x=>x!==null),ready=room.ready?.includes(me);
  el('onlineReviewStatus').textContent=count+' de '+room.players.length+' puntuaciones enviadas · '+state.current.scores.filter(x=>x!==null).length+' de '+room.cats.length+' categorías puntuadas'+(answerPublishError?' · '+answerPublishError:'');
  el('saveRound').disabled=!done||!ready;el('saveRound').textContent=submitted?'Actualizar puntos':'Enviar puntos';
  if(el('finishRound'))el('finishRound').textContent=count===room.players.length?'Cerrar ronda':'Cerrar con pendientes';
  if(reviewDialog)showPlayerDetail(reviewDialog);
}
function showPlayerDetail(id){
  const p=room.players.find(p=>p.id===id);if(!p)return;reviewDialog=id;
  const c=reviewIndex,answers=allAnswers(),g=core.groups(room.players,answers,room.links||[],c),a=answers[id];
  const options=room.players.filter(x=>x.id!==id&&room.ready?.includes(x.id)&&core.hasAnswer(answers[x.id]?.[c]));
  sheet('<div class="handle"></div><div class="row"><div><h2>'+esc(p.name)+'</h2><span class="eyebrow">'+esc(room.cats[c])+' · Letra '+esc(room.letter)+'</span></div>'+ib('sheetClose','x','Cerrar')+'</div>'+
    '<div class="detailpreview">'+answerMarkup(a,c)+'</div>'+groupBadge(g,id)+
    '<div class="onlinepair"><button id="personPrev" class="secondary">Anterior</button><button id="personNext" class="secondary">Siguiente</button></div>'+
    (host()&&room.ready?.includes(id)&&core.hasAnswer(a?.[c])&&options.length?'<label for="matchPlayer">Vincular con una respuesta igual</label><select id="matchPlayer">'+options.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</select><button id="linkAnswers" class="primary">Marcar coincidencia</button>':''));
  const index=room.players.findIndex(x=>x.id===id);
  bind('personPrev',()=>showPlayerDetail(room.players[(index+room.players.length-1)%room.players.length].id));bind('personNext',()=>showPlayerDetail(room.players[(index+1)%room.players.length].id));
  bind('linkAnswers',()=>{const b=el('matchPlayer').value;if(command('link',{c,a:id,b})){reviewDialog=null;closeMenu()}});
}
function renderOnline(){
  if(!session){entry();return}
  if(!connected||!room){page('<h1>'+(tries?'Reconectando…':'Conectando…')+'</h1><p>Sala '+esc(session.code)+'. Tus respuestas se conservan en este teléfono.</p><div class="onlinepair"><button id="retryConnection" class="primary">Reintentar</button><button id="cancelConnection" class="secondary">Salir</button></div>');bind('retryConnection',()=>{tries=0;connect()});bind('cancelConnection',()=>endSession('Conexión cancelada.'));return}
  if(room.phase==='playing')return playOnline();
  if(room.phase==='review')return reviewOnline();
  roomPage();
}
render=renderOnline;
state={screen:'online-room',cats:defaultCats,rounds:[],current:null,index:0,inputMode:state.inputMode||'pen'};
const savedSession=read(sessionKey);
if(savedSession&&validCode(savedSession.code)&&(!validCode(queryRoom)||queryRoom===savedSession.code)){session=savedSession;connect()}else entry();
window.addEventListener('online',()=>{if(session&&!connected){tries=0;connect()}});
