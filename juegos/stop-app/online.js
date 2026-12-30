'use strict';
// The original STOP canvas, keyboard and scoring stay local. Only room events and final scores travel.
const endpoint='wss://stop-online.mbckp-at.workers.dev/room/';
const inviteBase='https://barccelo.github.io/stop/online.html';
const sessionKey='stop-online-session-v1';
let commandSerial=0;
let session=null, room=null, me=null, socket=null, connected=false, tries=0, reconnectTimer=null, manuallyClosed=false, pending=false, errorText='', entryMode='join';
const queryRoom=(new URLSearchParams(location.search).get('room')||'').toUpperCase();
const validCode=v=>/^[A-HJ-NP-Z2-9]{8}$/.test(v);
const defaultCats=[...state.cats];
const letters='ABCDEFGHIJLMNOPRSTUV';
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function put(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function del(key){try{localStorage.removeItem(key)}catch{}}
const draftKey=()=>session?'stop-online-draft-'+session.token:null;
function makeToken(){return [...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('')}
function makeCode(){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return [...crypto.getRandomValues(new Uint8Array(8))].map(n=>chars[n&31]).join('')}
function host(){return room&&me===room.host}
function roomLink(){return inviteBase+'?room='+encodeURIComponent(session.code)}
function remember(){put(sessionKey,session)}
function draftSave(){if(session&&state.current)put(draftKey(),{round:state.onlineRound,current:state.current,index:state.index,inputMode:state.inputMode,showCategorySidebar:state.showCategorySidebar})}
const localSave=save;
save=function(){draftSave();updateWritingTools()};
const gameRender=render,gameReview=renderReview,gamePlay=renderPlay,gameMenu=openMenu;
function resetScreen(){finishStroke();closeMenu();if(observer)observer.disconnect();canvas=null;ctx=null;activeStroke=null;activePointer=null;document.body.classList.remove('is-writing')}
function page(inner){resetScreen();state.screen='online-room';app.innerHTML='<div class="page onlinepage"><div class="top"><a href="index.html" id="offlineBack">'+icon('back')+' STOP local</a><span class="onlinebadge">En línea</span></div>'+inner+'</div>';bind('offlineBack',e=>{if(session){e.preventDefault();leaveRoom()}})}
function entry(){
  const initialName=read('stop-online-name')||'';
  page('<h1>STOP en línea</h1><p>Una sala, la misma letra y las mismas rondas. Las respuestas quedan en tu teléfono.</p><div class="segment"><button id="modeJoin" class="'+(entryMode==='join'?'active':'')+'">Unirse a una sala</button><button id="modeCreate" class="'+(entryMode==='create'?'active':'')+'">Crear sala</button></div><form id="entryForm"><label for="playerName">Tu nombre</label><input id="playerName" required maxlength="24" autocomplete="nickname" placeholder="Nombre" value="'+esc(initialName)+'">'+(entryMode==='join'?'<label for="codeInput">Código de sala</label><input id="codeInput" required maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="8 caracteres" value="'+esc(validCode(queryRoom)?queryRoom:'')+'">':'<label for="catInput">Categorías (una por línea)</label><textarea id="catInput" maxlength="720">'+esc(defaultCats.join('\n'))+'</textarea>')+'<div class="actions"><button class="primary" type="submit">'+(entryMode==='join'?'Entrar':'Crear sala')+'</button></div></form><p id="entryError" class="onlineerror" role="alert">'+esc(errorText)+'</p><p class="footnote">Hasta 20 participantes · Sin consultas en segundo plano mientras escribes.</p>');
  bind('modeJoin',()=>{entryMode='join';errorText='';entry()});bind('modeCreate',()=>{entryMode='create';errorText='';entry()});
  el('entryForm').onsubmit=e=>{e.preventDefault();const name=el('playerName').value.trim();if(!name)return;
    const mode=entryMode;const code=mode==='create'?makeCode():el('codeInput').value.trim().toUpperCase();if(!validCode(code)){el('entryError').textContent='Introduce los 8 caracteres del código.';return}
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
  ws.onopen=()=>{if(ws!==socket)return;ws.send(JSON.stringify({type:session.joined?'resumeConnection':session.mode==='create'?'create':'join',name:session.name,token:session.token,cats:session.cats}))};
  ws.onmessage=e=>{if(ws!==socket)return;let m;try{m=JSON.parse(e.data)}catch{return}
    if(m.type==='welcome'){connected=true;pending=false;tries=0;errorText='';me=m.id;session.joined=true;remember();applyRoom(m.state,true)}
    else if(m.type==='state'){pending=false;applyRoom(m.state,false)}
    else if(m.type==='error'){pending=false;errorText=m.message;if(!connected&&!session.joined){endSession(m.message);return}if(!connected){endSession(m.message);return}toast(m.message);renderOnline()}
    else if(m.type==='closed'||m.type==='left'||m.type==='replaced')endSession(m.type==='closed'?'La sala se cerró.':m.type==='replaced'?'La sesión se abrió en otra pestaña.':'Saliste de la sala.',m.type==='replaced');
  };
  ws.onclose=()=>{if(ws!==socket||manuallyClosed||!session)return;connected=false;pending=false;finishStroke();draftSave();renderOnline();if(tries<6){const delay=Math.min(1000*2**tries++,30000);reconnectTimer=setTimeout(connect,delay)}};
}
function applyRoom(next,force){
  if(room&&!force&&next.rev<=room.rev)return;
  const prior=room;room=next;state.cats=[...room.cats];
  if(room.round&&state.onlineRound!==room.round){
    const d=read(draftKey());
    state.onlineRound=room.round;state.current=d?.round===room.round?d.current:{letter:room.letter,cats:[...room.cats],answers:room.cats.map(()=>[]),sizes:room.cats.map(()=>null),scores:room.cats.map(()=>null)};
    state.index=d?.round===room.round?d.index:0;state.inputMode=d?.inputMode||state.inputMode||'pen';state.showCategorySidebar=d?.showCategorySidebar||false;state.rounds=[];reviewRound=-1;reviewMode='overview';draftSave();
  }
  if(prior?.phase==='review'&&room.phase==='playing'&&state.current){state.current.scores=state.current.scores.map(()=>null);draftSave()}
  if(!force&&prior?.phase===room.phase&&prior?.round===room.round&&state.screen==='play')return;
  if(!force&&prior?.phase===room.phase&&room.phase==='review'&&state.screen==='review'){updateReviewOnline();return}
  renderOnline();
}
function command(type,more={}){
  if(!connected||socket?.readyState!==WebSocket.OPEN||pending){toast('Espera a que se sincronice la sala.');return}
  pending=true;const serial=++commandSerial;socket.send(JSON.stringify({type,round:room?.round||0,...more}));setTimeout(()=>{if(pending&&serial===commandSerial){pending=false;toast('No se recibió confirmación. Comprueba tu conexión.')}},4000);
}
function endSession(message,preserve=false){manuallyClosed=true;clearTimeout(reconnectTimer);if(socket){socket.onclose=null;socket.close();socket=null}if(session&&!preserve){del(draftKey());del(sessionKey)}session=null;room=null;me=null;connected=false;pending=false;state.current=null;state.onlineRound=0;errorText=message;entry()}
function leaveRoom(){if(!session)return;if(!confirm(host()?'¿Cerrar la sala para todos?':'¿Salir de esta sala?'))return;if(connected){command(host()?'close':'leave')}else endSession('Saliste de la sala.')}
async function shareRoom(){const url=roomLink();if(navigator.share){try{await navigator.share({title:'STOP',text:'Únete a mi sala de STOP. Código: '+session.code,url});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(url);toast('Enlace copiado')}catch{prompt('Copia el enlace de la sala',url)}}
function scoreTable(){
  if(!room.history.length)return '<p class="footnote">Las puntuaciones aparecerán al cerrar la primera ronda.</p>';
  const names=new Map(room.players.map(p=>[p.id,p.name]));room.history.forEach(r=>r.results.forEach(p=>names.set(p.id,p.name)));
  const rows=[...names].map(([id,name])=>{const rounds=room.history.map(r=>r.results.find(x=>x.id===id)?.total);return {name,rounds,total:rounds.reduce((a,v)=>a+(v??0),0)}}).sort((a,b)=>b.total-a.total);
  return '<div class="onlineboard"><table><thead><tr><th>Jugador</th>'+room.history.map(r=>'<th>R'+r.round+' · '+esc(r.letter)+'</th>').join('')+'<th>Total</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.name)+'</td>'+r.rounds.map(v=>'<td>'+(v??'—')+'</td>').join('')+'<td>'+r.total+'</td></tr>').join('')+'</tbody></table></div>';
}
function roomPage(){
  const phase=room.phase,pause=phase==='paused',between=['lobby','between'].includes(phase),isHost=host();
  const stopper=room.players.find(p=>p.id===room.stoppedBy);
  const title=pause?(stopper?'¡STOP!':'Ronda pausada'):phase==='between'?'Ronda terminada':'Sala de STOP';
  const controls=pause?(isHost?'<div class="onlinepair"><button id="resumeRound" class="primary">Reanudar</button><button id="reviewRound" class="secondary">Puntuar ronda</button></div>':'<p>Espera a que el anfitrión reanude o abra la puntuación.</p>'):between&&isHost?(room.round>=30?'<p>Se alcanzaron las 30 rondas.</p>':'<div class="letterbox"><label for="roundLetter">Letra de la ronda '+(room.round+1)+'</label><input id="roundLetter" class="letterinput" maxlength="1" value="'+letters[Math.floor(Math.random()*letters.length)]+'" autocomplete="off" autocapitalize="characters" spellcheck="false"></div><div class="onlinepair"><button id="randomLetter" class="secondary">Sortear letra</button><button id="startRound" class="primary">Iniciar ronda</button></div>'):'<p>El anfitrión elegirá la letra e iniciará para todos.</p>';
  page('<h1>'+title+'</h1>'+(pause?'<div class="onlineletter">'+esc(room.letter)+'</div>'+(stopper?'<p>'+esc(stopper.name)+' hizo STOP. El anfitrión puede reanudar sin borrar respuestas.</p>':'<p>Las respuestas quedaron guardadas en cada teléfono.</p>'):'')+'<div class="onlinecard"><div class="row"><div><span class="eyebrow">Código</span><div class="onlinecode">'+esc(session.code)+'</div></div><button id="shareRoom" class="secondary">Compartir</button></div><div class="eyebrow">'+room.players.length+' participantes · '+(isHost?'Eres anfitrión':'Invitado')+'</div></div>'+controls+'<div class="onlinecard"><h2>Participantes</h2>'+room.players.map(p=>'<div class="onlineplayer"><span>'+esc(p.name)+(p.id===me?' (tú)':'')+'</span><span class="eyebrow">'+(p.id===room.host?'Anfitrión':'Jugador')+'</span></div>').join('')+'</div><div class="onlinecard"><h2>Clasificación</h2>'+scoreTable()+'</div><button id="leaveRoom" class="onlinequit">'+(isHost?'Cerrar sala':'Salir de la sala')+'</button>');
  bind('shareRoom',shareRoom);bind('leaveRoom',leaveRoom);bind('resumeRound',()=>command('resume'));bind('reviewRound',()=>command('review'));bind('randomLetter',()=>{el('roundLetter').value=letters[Math.floor(Math.random()*letters.length)]});bind('startRound',()=>{const letter=el('roundLetter').value.trim().toUpperCase();if(!/^[A-ZÑ]$/.test(letter))return toast('Elige una letra válida.');command('start',{letter})});
}
function stopOnline(){if(emptyAnswers(state.current).length)return;finishStroke();closeMenu();command('stop')}
stopRound=stopOnline;
confirmEmptyStop=function(){toast('Puedes pedir al anfitrión que pause la ronda.');closeMenu()};
openMenu=function(){gameMenu();bind('stop',stopOnline);el('emptyStop')?.remove()};
function playOnline(){
  state.screen='play';gameRender();bind('writeStop',stopOnline);bind('exitLetter',()=>{finishStroke();if(host())command('pause');else toast('El anfitrión controla la ronda.')});
  const status=document.createElement('div');status.className='onlinestatus';status.innerHTML='<span>Ronda '+room.round+' · Sala '+esc(session.code)+'</span>'+(host()?'<button id="pauseRound">Pausar</button>':'<span>En juego</span>');document.querySelector('.writing header').after(status);
  bind('pauseRound',()=>{finishStroke();command('pause')});el('exitLetter').title=host()?'Pausar ronda':'Ronda en línea';el('exitLetter').setAttribute('aria-label',el('exitLetter').title);
}
function updateReviewOnline(){
  if(!el('onlineReviewStatus'))return;
  const count=room.players.filter(p=>Object.hasOwn(room.scores,p.id)).length,submitted=Object.hasOwn(room.scores,me);
  el('onlineReviewStatus').textContent=count+' de '+room.players.length+' puntuaciones enviadas'+(submitted?' · Tus puntos: '+room.scores[me]:'');
  const live=el('liveScores');if(live)live.textContent=room.players.filter(p=>Object.hasOwn(room.scores,p.id)).map(p=>p.name+': '+room.scores[p.id]).join(' · ');
  const status=el('finishRound');if(status)status.textContent=count===room.players.length?'Cerrar ronda':'Cerrar con pendientes';
  const saveButton=el('saveRound');if(saveButton)saveButton.textContent=submitted?'Actualizar puntos':'Enviar puntos';
}
function reviewOnline(){
  state.screen='review';reviewRound=-1;gameRender();
  const footer=document.querySelector('.reviewfooter'),panel=document.createElement('div');panel.className='onlineReviewPanel';panel.innerHTML='<div id="onlineReviewStatus" role="status"></div><div id="liveScores" aria-label="Puntuaciones recibidas"></div>'+(host()?'<div class="onlinepair"><button id="resumeReview" class="secondary">Reanudar ronda</button><button id="finishRound" class="primary">Cerrar ronda</button></div>':'<p class="footnote">El anfitrión cerrará la ronda cuando estén listos.</p>');footer.before(panel);
  bind('reviewback',()=>toast('La ronda está en revisión.'));const back=el('reviewback');if(back)back.remove();
  const table=document.querySelector('.overview table');if(table)table.style.minWidth=Math.max(260,128*room.cats.length+128)+'px';
  bind('saveRound',()=>{if(state.current.scores.some(x=>x===null))return;command('score',{scores:state.current.scores})});
  bind('resumeReview',()=>{if(confirm('¿Reanudar la misma letra? Se anularán los puntos enviados, pero se conservarán las respuestas.'))command('resume')});
  bind('finishRound',()=>{const all=room.players.every(p=>Object.hasOwn(room.scores,p.id));if(all||confirm('Faltan puntuaciones. ¿Cerrar y asignar 0 a quienes no enviaron?'))command('finish',{force:!all})});updateReviewOnline();
}
function renderOnline(){
  if(!session){entry();return}
  if(!connected||!room){page('<h1>'+ (tries?'Reconectando…':'Conectando…')+'</h1><p>Sala '+esc(session.code)+'. Tus respuestas se conservan en este teléfono.</p><div class="onlinepair"><button id="retryConnection" class="primary">Reintentar</button><button id="cancelConnection" class="secondary">Salir</button></div>');bind('retryConnection',()=>{tries=0;connect()});bind('cancelConnection',()=>endSession('Conexión cancelada.'));return}
  if(room.phase==='playing'){playOnline();return}
  if(room.phase==='review'){reviewOnline();return}
  roomPage();
}
render=renderOnline;
// Local engine navigation uses render(), which now restores the online controls.
state={screen:'online-room',cats:defaultCats,rounds:[],current:null,index:0,inputMode:state.inputMode||'pen'};
const savedSession=read(sessionKey);
if(savedSession&&validCode(savedSession.code)&&(!validCode(queryRoom)||queryRoom===savedSession.code)){session=savedSession;connect()}else entry();
window.addEventListener('online',()=>{if(session&&!connected){tries=0;connect()}});
