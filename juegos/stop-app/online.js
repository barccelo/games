'use strict';
// Room state is event driven. Drawings stay local until the review opens.
const endpoint='wss://stop-online.mbckp-at.workers.dev/room/';
const inviteBase='https://barccelo.github.io/stop/online.html';
const sessionKey='stop-online-session-v1';
const core=StopRoomCore;
let commandSerial=0,session=null,room=null,me=null,socket=null,connected=false,tries=0,reconnectTimer=null,manuallyClosed=false,pending=false,errorText='',entryMode='join';
let sharedAnswers={},reviewIndex=0,answerPublishError='',reviewDialog=null,proposedLetter='',cachedOwn=null;
let scoreInFlight=null,scoreSeq=0,scoreAckKey=null,scoreError='',scoreTimer=null,scoreAckTimer=null;
let reviewNavInFlight=null,reviewNavWanted=null,reviewNavSeq=0,reviewNavTimer=null,reviewLockPending=null,reviewLockTimer=null;
function resetReviewNavigation(){clearTimeout(reviewNavTimer);clearTimeout(reviewLockTimer);reviewNavInFlight=null;reviewNavWanted=null;reviewLockPending=null}
function reviewLockIcon(locked){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="'+(locked?'M8 10V7a4 4 0 0 1 8 0v3':'M8 10V7a4 4 0 0 1 7.7-1.5')+'"/><path d="M12 14v3"/></svg>';
}
function revealReviewCategory(){
  const strip=document.querySelector('.reviewcategories'),active=strip?.querySelector('.reviewcat.active');
  if(!strip||!active)return;
  const a=active.getBoundingClientRect(),r=strip.getBoundingClientRect();
  if(a.left<r.left)strip.scrollLeft-=r.left-a.left+4;
  else if(a.right>r.right)strip.scrollLeft+=a.right-r.right+4;
}
function flushReviewNavigation(){
  if(reviewNavInFlight||reviewNavWanted===null||!connected||!host()||room?.phase!=='review'||!room.reviewLocked||socket?.readyState!==WebSocket.OPEN)return;
  if(reviewNavWanted===room.reviewIndex){reviewNavWanted=null;return}
  const seq=++reviewNavSeq;reviewNavInFlight={seq,round:room.round,index:reviewNavWanted};
  socket.send(JSON.stringify({type:'reviewNavigate',round:room.round,seq,index:reviewNavWanted}));
  clearTimeout(reviewNavTimer);reviewNavTimer=setTimeout(()=>{if(reviewNavInFlight?.seq===seq&&socket?.readyState===WebSocket.OPEN)socket.close()},7000);
}
function goReviewCategory(index){
  if(!room||room.phase!=='review'||!Number.isInteger(index)||index<0||index>=room.cats.length||index===reviewIndex||reviewLockPending!==null)return;
  if(room.reviewLocked&&!host())return;
  if(reviewDialog!==null)closeMenu();
  reviewIndex=index;updateReviewOnline();revealReviewCategory();
  if(room.reviewLocked){reviewNavWanted=index;flushReviewNavigation();updateReviewOnline()}
}
function toggleReviewLock(){
  if(!host()||room?.phase!=='review'||room.protocol<6||reviewNavInFlight||reviewNavWanted!==null||reviewLockPending!==null)return;
  const locked=!room.reviewLocked;
  if(!command('reviewLock',{locked,index:reviewIndex}))return;
  reviewLockPending=locked;clearTimeout(reviewLockTimer);
  reviewLockTimer=setTimeout(()=>{reviewLockPending=null;if(state.screen==='review')updateReviewOnline()},5200);
  updateReviewOnline();
}
// Swipe only the review surface. The category strip keeps its native horizontal
// scrolling, and scoring/lock buttons keep their normal tap behaviour.
let reviewGesture=null,reviewClickUntil=0;
function clearReviewGesture(){
  if(reviewGesture?.zone?.hasPointerCapture?.(reviewGesture.id)){
    try{reviewGesture.zone.releasePointerCapture(reviewGesture.id)}catch{}
  }
  reviewGesture=null;document.body.classList.remove('review-swiping');
}
document.addEventListener('pointerdown',e=>{
  reviewClickUntil=0;
  if(!e.isPrimary){clearReviewGesture();return}
  clearReviewGesture();
  if(e.button!==0||state.screen!=='review'||room?.phase!=='review'||!e.target.closest)return;
  const zone=e.target.closest('#reviewContent, .live-review .reviewtop');
  if(!zone||!zone.closest('.live-review')||e.target.closest('a,input,textarea,select,[contenteditable],.review-lock'))return;
  if(zone.classList.contains('reviewtop')&&e.target.closest('button'))return;
  reviewGesture={id:e.pointerId,x:e.clientX,y:e.clientY,zone,index:reviewIndex,round:room.round,axis:null};
},true);
document.addEventListener('pointermove',e=>{
  const g=reviewGesture;if(!g||g.id!==e.pointerId)return;
  if(!g.zone.isConnected||state.screen!=='review'){clearReviewGesture();return}
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.axis&&Math.max(Math.abs(dx),Math.abs(dy))>=12){
    if(Math.abs(dy)>Math.abs(dx)*1.2){g.axis='vertical';return}
    if(Math.abs(dx)>Math.abs(dy)*1.2){
      g.axis='horizontal';document.body.classList.add('review-swiping');
      try{g.zone.setPointerCapture(g.id)}catch{}
    }
  }
  if(g.axis==='horizontal'&&e.cancelable)e.preventDefault();
},{capture:true,passive:false});
document.addEventListener('pointerup',e=>{
  const g=reviewGesture;if(!g||g.id!==e.pointerId)return;
  const step=g.axis==='horizontal'?core.reviewSwipeStep(e.clientX-g.x,e.clientY-g.y):0;
  const same=state.screen==='review'&&room?.phase==='review'&&room.round===g.round&&reviewIndex===g.index;
  if(g.axis==='horizontal')reviewClickUntil=performance.now()+400;
  clearReviewGesture();
  if(step&&same)goReviewCategory(g.index+step); // enforces the host lock
},true);
document.addEventListener('pointercancel',e=>{if(reviewGesture?.id===e.pointerId)clearReviewGesture()},true);
document.addEventListener('click',e=>{
  if(e.detail!==0&&performance.now()<reviewClickUntil&&e.target.closest?.('.live-review')){
    e.preventDefault();e.stopImmediatePropagation();reviewClickUntil=0;
  }
},true);
const params=new URLSearchParams(location.search),inviteOnly=params.has('room');
const queryRoom=(params.get('room')||'').toUpperCase();
if(!inviteOnly&&params.get('host')==='1')entryMode='create';
let announcedStop='',announcementTimer=null;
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
function page(inner,heading=''){
  resetScreen();state.screen='online-room';
  const back='<a href="index.html" id="offlineBack" aria-label="Volver a STOP local" title="Volver a STOP local">'+icon('back')+(heading?'':'<span>STOP local</span>')+'</a>';
  // The entry title already says “en línea”; do not repeat it in a badge.
  const header=heading?'<header class="online-entry-head">'+(!inviteOnly?back:'')+'<h1>'+esc(heading)+'</h1></header>':
    (inviteOnly?'':'<div class="top online-back-row">'+back+'</div>');
  app.innerHTML='<div class="page onlinepage">'+header+inner+'</div>';
  bind('offlineBack',e=>{if(session){e.preventDefault();leaveRoom()}});
}
const deviceKey='stop-host-device-v1';
function deviceToken(){return read(deviceKey)||''}
try{sessionStorage.removeItem('stop-host-key')}catch{}
function entry(){
  const initialName=read('stop-online-name')||'',creating=!inviteOnly&&entryMode==='create',badInvite=inviteOnly&&!validCode(queryRoom);
  if(inviteOnly)entryMode='join';
  page('<p>'+(inviteOnly?'Únete a la sala de esta invitación.':'Una sala, la misma letra y las mismas rondas.')+'</p>'+
    (inviteOnly?'':'<div class="segment"><button id="modeJoin" class="'+(!creating?'active':'')+'">Unirse a una sala</button><button id="modeCreate" class="'+(creating?'active':'')+'">Crear sala</button></div>')+
    '<form id="entryForm"><label for="playerName">Tu nombre</label><input id="playerName" required maxlength="24" autocomplete="nickname" placeholder="Nombre" value="'+esc(initialName)+'">'+
    (creating?(!deviceToken()?'<p class="hostactivationnote">Este navegador o app aún no está activado como anfitrión. Abre tu enlace privado de activación una sola vez.</p>':'<p class="hostactivated">Anfitrión activado en este dispositivo.</p>')+'<label for="catInput">Categorías (una por línea)</label><textarea id="catInput" maxlength="720">'+esc(defaultCats.join('\n'))+'</textarea>':
      '<label for="codeInput">Código de sala</label><input id="codeInput" required maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="8 caracteres" value="'+esc(validCode(queryRoom)?queryRoom:'')+'" '+(inviteOnly?'readonly':'')+'>')+
    '<div class="actions"><button class="primary" type="submit" '+(badInvite||(creating&&!deviceToken())?'disabled':'')+'>'+(creating?'Crear sala':'Entrar')+'</button></div></form><p id="entryError" class="onlineerror" role="alert">'+esc(badInvite?'La invitación no contiene un código válido. Pide un enlace nuevo.':errorText)+'</p><p class="footnote">Hasta 20 participantes · Los dibujos solo se comparten al abrir la revisión.</p>',inviteOnly?'Entrar a STOP':'STOP en línea');
  bind('modeJoin',()=>{entryMode='join';errorText='';entry()});bind('modeCreate',()=>{if(!inviteOnly){entryMode='create';errorText='';entry()}});
  el('entryForm').onsubmit=e=>{e.preventDefault();const name=el('playerName').value.trim();if(!name||badInvite||(creating&&!deviceToken()))return;
    const mode=creating?'create':'join',code=creating?makeCode():el('codeInput').value.trim().toUpperCase();
    if(!validCode(code)||(inviteOnly&&code!==queryRoom)){el('entryError').textContent='La invitación no contiene un código válido.';return}
    const cats=creating?el('catInput').value.split('\n').map(x=>x.trim()).filter(Boolean):[];
    if(creating&&(!cats.length||cats.length>20||cats.some(x=>x.length>35)||new Set(cats.map(x=>x.toLowerCase())).size!==cats.length)){el('entryError').textContent='Elige de 1 a 20 categorías distintas (máximo 35 caracteres).';return}
    put('stop-online-name',name);session={code,name,token:makeToken(),mode,cats};remember();tries=0;manuallyClosed=false;errorText='';connect();
  };
}
function connect(){
  if(!session||manuallyClosed)return;
  clearTimeout(reconnectTimer);if(socket){socket.onclose=null;socket.close()}
  connected=false;pending=false;scoreInFlight=null;scoreAckKey=null;scoreError='';resetReviewNavigation();clearTimeout(scoreTimer);clearTimeout(scoreAckTimer);renderOnline();
  const ws=new WebSocket(endpoint+session.code);socket=ws;
  ws.onopen=()=>{if(ws!==socket)return;ws.send(JSON.stringify({type:session.joined?'resumeConnection':session.mode==='create'?'create':'join',protocol:6,name:session.name,token:session.token,cats:session.cats,...(session.mode==='create'&&!session.joined?{deviceToken:deviceToken()}:{})}))};
  ws.onmessage=e=>{if(ws!==socket)return;let m;try{m=JSON.parse(e.data)}catch{return}
    if(m.type==='welcome'){connected=true;pending=false;tries=0;errorText='';me=m.id;session.joined=true;remember();scoreAckKey=JSON.stringify(m.state.scoreDetails?.[me]??null);applyRoom(m.state,true)}
    else if(m.type==='state'){pending=false;applyRoom(m.state,false)}
    else if(m.type==='reviewNavAck'){
      if(reviewNavInFlight?.seq===m.seq&&reviewNavInFlight.round===m.round){
        clearTimeout(reviewNavTimer);reviewNavInFlight=null;
        if(room?.round===m.round&&room.phase==='review'&&room.reviewLocked){
          room.reviewIndex=m.index;
          if(reviewNavWanted===m.index)reviewNavWanted=null;
          flushReviewNavigation();updateReviewOnline();
        }
      }
    }
    else if(m.type==='reviewNavError'){
      if(reviewNavInFlight?.seq===m.seq&&reviewNavInFlight.round===m.round){
        clearTimeout(reviewNavTimer);reviewNavInFlight=null;reviewNavWanted=null;
        if(room?.phase==='review'&&room.reviewLocked){reviewIndex=room.reviewIndex;updateReviewOnline();revealReviewCategory()}
        toast(m.message);
      }
    }
    else if(m.type==='scoreAck'){
      if(scoreInFlight&&scoreInFlight.seq===m.seq&&scoreInFlight.round===m.round){
        clearTimeout(scoreAckTimer);scoreAckKey=scoreInFlight.key;scoreInFlight=null;scoreError='';
        if(state.screen==='review')updateReviewOnline();
      }
    }
    else if(m.type==='scoreError'){
      if(scoreInFlight&&scoreInFlight.seq===m.seq){clearTimeout(scoreAckTimer);scoreInFlight=null;scoreError=m.message;toast(m.message);if(state.screen==='review')updateReviewOnline()}
    }
    else if(m.type==='answers'){if(room?.round===m.round&&room.phase==='review'){sharedAnswers[m.id]=m.data;if(state.screen==='review')updateReviewOnline()}}
    else if(m.type==='error'){pending=false;errorText=m.message;if(reviewLockPending!==null){clearTimeout(reviewLockTimer);reviewLockPending=null;}if(!connected){if(session?.mode==='create'&&/no está activado/i.test(m.message))del(deviceKey);endSession(m.message);return}
      if(/respuestas|dibujo|categorías/i.test(m.message)&&room?.phase==='review')answerPublishError=m.message;
      toast(m.message);if(state.screen==='review')updateReviewOnline();else renderOnline()}
    else if(['closed','left','replaced'].includes(m.type))endSession(m.type==='closed'?'La sala se cerró.':m.type==='replaced'?'La sesión se abrió en otra pestaña.':'Saliste de la sala.',m.type==='replaced');
  };
  ws.onclose=()=>{if(ws!==socket||manuallyClosed||!session)return;connected=false;pending=false;scoreInFlight=null;scoreAckKey=null;resetReviewNavigation();clearTimeout(scoreTimer);clearTimeout(scoreAckTimer);finishStroke();draftSave();renderOnline();if(tries<6){const delay=Math.min(1000*2**tries++,30000);reconnectTimer=setTimeout(connect,delay)}};
}
function applyRoom(next,force){
  if(room&&!force&&next.rev<=room.rev)return;
  const prior=room;room=next;state.cats=[...room.cats];
  if(prior?.phase==='playing'&&['paused','review'].includes(room.phase)&&room.stoppedBy)announceStop(room);
  if(room.phase==='playing')announcedStop='';
  if(['lobby','between'].includes(room.phase)&&(!prior||prior.phase!==room.phase))proposedLetter=room.nextLetter||'A';
  if(!prior||prior.round!==room.round||(prior.phase==='review'&&room.phase!=='review')){sharedAnswers={};answerPublishError='';reviewIndex=0;reviewDialog=null;cachedOwn=null;scoreInFlight=null;scoreAckKey=JSON.stringify(next.scoreDetails?.[me]??null);scoreError='';clearTimeout(scoreTimer);clearTimeout(scoreAckTimer)}
  if(prior?.phase!=='review'&&room.phase==='review'){cachedOwn=null;scoreAckKey=JSON.stringify(room.scoreDetails?.[me]??null);scoreError=''}
  if(room.phase!=='review'||(prior&&prior.round!==room.round)){resetReviewNavigation()}
  if(room.phase==='review'){
    if(reviewLockPending!==null&&room.reviewLocked===reviewLockPending){clearTimeout(reviewLockTimer);reviewLockPending=null}
    if(force||prior?.phase!=='review'||prior?.round!==room.round){
      resetReviewNavigation();reviewIndex=room.reviewLocked?room.reviewIndex:0;
    }else if(room.reviewLocked&&(!host()||(!reviewNavInFlight&&reviewNavWanted===null))){
      const target=room.reviewIndex;
      if(reviewIndex!==target){if(reviewDialog!==null)closeMenu();reviewIndex=target;requestAnimationFrame(revealReviewCategory)}
    }
    if(!room.reviewLocked&&prior?.reviewLocked){clearTimeout(reviewNavTimer);reviewNavInFlight=null;reviewNavWanted=null}
  }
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
function announceStop(stateNow){
  const key=stateNow.round+':'+stateNow.stoppedBy;if(announcedStop===key)return;
  const player=stateNow.players.find(p=>p.id===stateNow.stoppedBy);if(!player)return;
  announcedStop=key;clearTimeout(announcementTimer);el('stopAnnouncement')?.remove();
  const panel=document.createElement('div');panel.id='stopAnnouncement';panel.className='stop-announcement';panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');
  const label=document.createElement('strong');label.textContent='¡STOP!';
  const name=document.createElement('span');name.textContent=player.name+' hizo STOP';
  panel.append(label,name);document.body.append(panel);
  announcementTimer=setTimeout(()=>panel.remove(),1500);
}
function command(type,more={}){
  if(!connected||socket?.readyState!==WebSocket.OPEN||pending){toast('Espera a que se sincronice la sala.');return false}
  pending=true;const serial=++commandSerial;
  socket.send(JSON.stringify({type,round:room?.round||0,...more}));
  setTimeout(()=>{if(pending&&serial===commandSerial){pending=false;toast('No se recibió confirmación. Comprueba tu conexión.')}},5000);return true;
}
function endSession(message,preserve=false){
  manuallyClosed=true;clearTimeout(reconnectTimer);if(socket){socket.onclose=null;socket.close();socket=null}
  clearTimeout(announcementTimer);el('stopAnnouncement')?.remove();announcedStop='';
  if(session&&!preserve){del(draftKey());del(sessionKey)}session=null;room=null;me=null;connected=false;pending=false;scoreInFlight=null;scoreAckKey=null;scoreError='';clearTimeout(scoreTimer);clearTimeout(scoreAckTimer);state.current=null;state.onlineRound=0;sharedAnswers={};resetReviewNavigation();errorText=message;entry();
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
  if(!missing.length){closeMenu();command('stop',{emptyCount:0,...(!host()?{answers:core.pack(state.current,room.cats.length)}:{})});return}
  if(!host()){closeMenu();return toast('Solo el anfitrión puede hacer STOP con casillas vacías.')}
  sheet('<div class="handle"></div><div class="row"><h2>¿Hacer STOP?</h2>'+ib('sheetClose','x','Cerrar')+'</div><p>Quedan '+missing.length+' '+(missing.length===1?'casilla vacía':'casillas vacías')+'. Si terminas, podrás puntuarlas con 0.</p><div class="onlinepair"><button id="keepWriting" class="secondary">Seguir escribiendo</button><button id="confirmStop" class="stop-confirm">Terminar STOP</button></div>');
  bind('keepWriting',closeMenu);bind('confirmStop',()=>{closeMenu();command('stop',{emptyCount:missing.length})});
}
stopRound=stopOnline;
openMenu=function(){
  gameMenu();bind('stop',stopOnline);bind('emptyStop',stopOnline);
  if(!host()&&el('emptyStop')){el('emptyStop').hidden=true;const note=document.createElement('p');note.className='footnote';note.textContent='Solo el anfitrión puede terminar con casillas vacías.';el('emptyStop').after(note)}
};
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
function answerMarkup(data,c){if(!data)return '<span class="empty">Sin compartir</span>';return inkSVG(core.unpack(data),c)}
function scoreLabel(v){return v===0?'No válida':v===50?'Repetida':v===100?'Única':'Sin puntuar'}
function scoreTag(v){return '<span class="livescore score-'+scoreClass(v)+'">'+(v===null||v===undefined?'<span class="score-long">Sin puntuar</span><span class="score-short" aria-hidden="true">—</span>':v+' pts')+'</span>'}
function scoreButtons(score,empty,detail=false){
  return [0,50,100].map(v=>'<button type="button" '+(detail?'data-detail-score':'data-score-value')+'="'+v+'" class="score-'+scoreClass(v)+(score===v?' selected':'')+'" aria-pressed="'+(score===v)+'" '+(empty&&v!==0?'disabled':'')+'>'+v+'<small>'+scoreLabel(v)+'</small></button>').join('');
}
// One acknowledged update at a time; rapid changes coalesce into the latest draft.
// No polling or handwriting is sent while playing.
function queueScores(){
  clearTimeout(scoreTimer);
  if(!connected||room?.phase!=='review'||!room.ready?.includes(me)||!state.current||scoreInFlight||scoreError)return;
  const key=JSON.stringify(state.current.scores);
  if(key===scoreAckKey)return;
  scoreTimer=setTimeout(()=>{
    if(!connected||room?.phase!=='review'||!room.ready?.includes(me)||!state.current||scoreInFlight||scoreError||socket?.readyState!==WebSocket.OPEN)return;
    const scores=[...state.current.scores],key=JSON.stringify(scores);
    if(key===scoreAckKey)return;
    const seq=++scoreSeq;scoreInFlight={seq,round:room.round,key};
    socket.send(JSON.stringify({type:'scoreDraft',round:room.round,seq,scores}));
    clearTimeout(scoreAckTimer);
    scoreAckTimer=setTimeout(()=>{if(scoreInFlight?.seq===seq&&socket?.readyState===WebSocket.OPEN)socket.close()},7000);
  },60);
}
function setMyScore(v){
  if(!state.current||!room||room.phase!=='review'||![0,50,100].includes(v))return;
  if(!core.hasAnswer(allAnswers()[me]?.[reviewIndex])&&v!==0)return toast('Una casilla vacía vale 0.');
  state.current.scores[reviewIndex]=v;scoreError='';draftSave();updateReviewOnline();
}
function reviewOnline(){
  if(!state.current){page('<h1>Revisión</h1><p>Esperando la ronda…</p>');return}
  state.screen='review';ensureText(state.current);
  const remote=room.scoreDetails?.[me];
  if(remote)for(let i=0;i<room.cats.length;i++)if(state.current.scores[i]==null&&[0,50,100].includes(remote[i]))state.current.scores[i]=remote[i];
  for(const i of emptyAnswers(state.current))if(state.current.scores[i]===null)state.current.scores[i]=0;
  reviewIndex=Math.max(0,Math.min(reviewIndex,room.cats.length-1));draftSave();
  app.innerHTML='<section class="review online-review live-review"><div class="reviewtop"><div><h1>Puntuar ronda '+room.round+'</h1><div class="eyebrow">Letra '+esc(room.letter)+' · Puntuación en vivo</div></div><div class="reviewheadtools"><span class="onlinebadge">En línea</span><span id="reviewLockSlot"></span></div></div>'+
    '<nav class="reviewcategories" aria-label="Categorías de la ronda"></nav><div id="reviewContent"></div>'+
    '<div class="liveactions"><div class="livecontrols"><div class="livescorehead"><div><strong>Tu puntuación</strong><span id="myScoreHint" class="eyebrow"></span></div><span id="myCurrentScore"></span></div><div class="scorebuttons" role="group" aria-label="Puntuar tu respuesta" id="myScoreButtons"></div></div>'+
    '<div class="onlineReviewPanel"><div id="onlineReviewStatus" role="status"></div><button id="retryScores" class="textaction" hidden>Reintentar sincronización</button>'+
    '<button id="nextReviewBottom" class="review-next-bottom">Siguiente categoría'+icon('right')+'</button>'+
    (host()?'<div class="onlinepair"><button id="resumeReview" class="secondary">Reanudar</button><button id="finishRound" class="primary">Cerrar ronda</button></div>':'')+'</div></div></section>';
  bind('nextReviewBottom',()=>{if(reviewIndex<room.cats.length-1&&(!room.reviewLocked||host())){goReviewCategory(reviewIndex+1);window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}});
  bind('resumeReview',()=>{if(confirm('¿Reanudar la misma letra? Se conservarán las respuestas y se anularán los puntos provisionales.'))command('resume')});
  bind('finishRound',()=>{const all=room.players.every(p=>Object.hasOwn(room.scores,p.id));if(all||confirm('Faltan puntuaciones. ¿Cerrar y asignar 0 a quienes no terminaron?'))command('finish',{force:!all})});
  bind('retryScores',()=>{scoreError='';scoreAckKey=null;updateReviewOnline()});
  updateReviewOnline();queuePublishAnswers();
}
function updateReviewOnline(){
  if(state.screen!=='review'||!el('reviewContent')||!state.current)return;
  const c=reviewIndex,answers=allAnswers(),score=state.current.scores[c],content=el('reviewContent');
  const restricted=!!room.reviewLocked&&!host(),navBusy=reviewLockPending!==null;
  const slot=el('reviewLockSlot');
  if(slot&&room.protocol>=6){
    const locked=!!room.reviewLocked,label=host()?(locked?'Desbloquear navegación':'Bloquear navegación al anfitrión'):(locked?'Navegación guiada por el anfitrión':'Navegación libre');
    // Keep the same control across score updates so keyboard focus is not lost.
    if(!slot.firstElementChild)slot.innerHTML=host()?'<button type="button" id="reviewLock" class="review-lock"></button>':'<span class="review-lock" role="img"></span>';
    const lock=slot.firstElementChild;
    if(lock.dataset.locked!==String(locked)){lock.innerHTML=reviewLockIcon(locked);lock.dataset.locked=String(locked)}
    lock.title=label;lock.setAttribute('aria-label',label);
    if(host()){lock.setAttribute('aria-pressed',String(locked));lock.disabled=navBusy||!!reviewNavInFlight||reviewNavWanted!==null;lock.onclick=toggleReviewLock}
  }
  const strip=document.querySelector('.reviewcategories'),left=strip.scrollLeft;
  strip.innerHTML=room.cats.map((name,i)=>'<button class="reviewcat '+(i===c?'active':'')+'" data-review-cat="'+i+'" aria-current="'+(i===c?'step':'false')+'" '+(restricted||navBusy?'disabled':'')+'><span>'+esc(name)+'</span>'+(state.current.scores[i]!==null?'<small class="score-'+scoreClass(state.current.scores[i])+'">'+state.current.scores[i]+'</small>':'')+'</button>').join('');
  strip.scrollLeft=left;
  strip.querySelectorAll('[data-review-cat]').forEach(b=>b.onclick=()=>goReviewCategory(+b.dataset.reviewCat));
  const focused=content.contains(document.activeElement)?document.activeElement?.dataset?.player:null;
  content.innerHTML='<div class="review-category-head"><button id="catPrev" class="icon" aria-label="Categoría anterior" '+(c===0||restricted||navBusy?'disabled':'')+'>'+icon('left')+'</button><div><h2>'+esc(room.cats[c])+'</h2><span class="eyebrow">'+(c+1)+' de '+room.cats.length+' · Respuestas en vivo</span></div><button id="catNext" class="icon" aria-label="Categoría siguiente" '+(c===room.cats.length-1||restricted||navBusy?'disabled':'')+'>'+icon('right')+'</button></div>'+
    '<div class="livecards" data-count="'+room.players.length+'" data-density="'+(room.players.length<=4?'normal':room.players.length<=8?'compact':'dense')+'">'+room.players.map(p=>{
      const a=answers[p.id],v=p.id===me?score:room.scoreDetails?.[p.id]?.[c];
      return '<button class="livecard live-'+scoreClass(v)+(p.id===me?' is-mine':'')+'" data-player="'+esc(p.id)+'" aria-label="'+esc(p.name)+' · '+scoreLabel(v)+'. Ver respuesta"><span class="livecardhead"><span class="livecardname">'+esc(p.name)+(p.id===me?' · Tú':'')+'</span>'+scoreTag(v)+'</span><span class="livepreview">'+answerMarkup(a,c)+'</span></button>';
    }).join('')+'</div>';
  if(focused)content.querySelector('[data-player="'+CSS.escape(focused)+'"]')?.focus({preventScroll:true});
  bind('catPrev',()=>goReviewCategory(reviewIndex-1));
  bind('catNext',()=>goReviewCategory(reviewIndex+1));
  content.querySelectorAll('[data-player]').forEach(b=>b.onclick=()=>showPlayerDetail(b.dataset.player));
  const next=el('nextReviewBottom');next.disabled=c===room.cats.length-1||restricted||navBusy;next.hidden=restricted;next.innerHTML=(next.disabled?'Última categoría':'Siguiente categoría')+icon('right');
  el('myScoreHint').textContent=room.cats[c]+' · Se guarda al tocar';
  el('myCurrentScore').innerHTML=scoreTag(score);
  const buttons=el('myScoreButtons');buttons.innerHTML=scoreButtons(score,!core.hasAnswer(answers[me]?.[c]));
  buttons.querySelectorAll('[data-score-value]').forEach(b=>b.onclick=()=>setMyScore(+b.dataset.scoreValue));
  const count=room.players.filter(p=>Object.hasOwn(room.scores,p.id)).length;
  const syncing=!!scoreInFlight||JSON.stringify(state.current.scores)!==scoreAckKey;
  el('onlineReviewStatus').textContent=count+' de '+room.players.length+' jugadores terminaron · '+state.current.scores.filter(x=>x!==null).length+' de '+room.cats.length+' categorías tuyas'+(scoreError?' · No se pudo sincronizar.':syncing?' · Sincronizando…':' · Sincronizado');
  el('retryScores').hidden=!scoreError;
  if(el('finishRound')){el('finishRound').textContent=count===room.players.length?'Cerrar ronda':'Cerrar con pendientes';el('finishRound').disabled=syncing||!room.ready?.includes(me)}
  refreshPlayerDetail();queueScores();
}
function refreshPlayerDetail(){
  if(!reviewDialog||!el('detailScore'))return;
  const id=reviewDialog,v=id===me?state.current.scores[reviewIndex]:room.scoreDetails?.[id]?.[reviewIndex];
  el('detailScore').innerHTML=scoreTag(v);
  overlay.querySelectorAll('[data-detail-score]').forEach(b=>{const selected=+b.dataset.detailScore===v;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))});
}
function showPlayerDetail(id){
  const p=room.players.find(p=>p.id===id);if(!p)return;reviewDialog=id;
  const c=reviewIndex,answers=allAnswers(),a=answers[id],v=id===me?state.current.scores[c]:room.scoreDetails?.[id]?.[c];
  sheet('<div class="handle"></div><div class="row"><div><h2>'+esc(p.name)+'</h2><span class="eyebrow">'+esc(room.cats[c])+' · Letra '+esc(room.letter)+'</span></div>'+ib('sheetClose','x','Cerrar')+'</div>'+
    '<div class="detailpreview">'+answerMarkup(a,c)+'</div><div id="detailScore" class="detailscore">'+scoreTag(v)+'</div>'+
    (id===me?'<div class="scorebuttons" role="group" aria-label="Puntuar tu respuesta">'+scoreButtons(v,!core.hasAnswer(a?.[c]),true)+'</div>':'')+
    '<div class="onlinepair"><button id="personPrev" class="secondary">Anterior</button><button id="personNext" class="secondary">Siguiente</button></div>');
  const index=room.players.findIndex(x=>x.id===id);
  bind('personPrev',()=>showPlayerDetail(room.players[(index+room.players.length-1)%room.players.length].id));
  bind('personNext',()=>showPlayerDetail(room.players[(index+1)%room.players.length].id));
  overlay.querySelectorAll('[data-detail-score]').forEach(b=>b.onclick=()=>setMyScore(+b.dataset.detailScore));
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
if(savedSession&&validCode(savedSession.code)&&(!inviteOnly||(validCode(queryRoom)&&queryRoom===savedSession.code))){session=savedSession;connect()}else entry();
window.addEventListener('online',()=>{if(session&&!connected){tries=0;connect()}});
