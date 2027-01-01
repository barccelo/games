'use strict';
const token=location.hash.slice(1),inGames=!!(window.GamesExport&&typeof window.GamesExport.isGamesApp==='function'&&window.GamesExport.isGamesApp());
const el=id=>document.getElementById(id);
function targetOf(value){
  try{
    if(!/^[-A-Za-z0-9_]+\.[-A-Za-z0-9_]+$/.test(value)||value.length>1024)return '';
    const p=value.split('.')[0].replace(/-/g,'+').replace(/_/g,'/');
    const data=JSON.parse(atob(p));return ['web','games'].includes(data.target)?data.target:'';
  }catch{return ''}
}
// The displayed target is only a hint. The server verifies the signature.
const target=targetOf(token);
if(!target)el('activationStatus').textContent='Este enlace no es válido. Solicita un enlace privado nuevo.';
else if(target==='games'&&!inGames){
  el('description').textContent='Abre la app Games para guardar allí el acceso de anfitrión.';
  el('openGames').hidden=false;
  el('openGames').onclick=()=>{location.href='games-stop://activate#'+token};
}else if(target==='web'&&inGames){
  el('activationStatus').textContent='Este enlace es para el navegador. Abre el enlace de Games para activar la app.';
}else{
  el('description').textContent=inGames?'Games recordará el acceso de anfitrión en esta instalación.':'Este navegador recordará el acceso de anfitrión.';
  el('activate').hidden=false;
  el('activate').onclick=async()=>{
    const button=el('activate'),status=el('activationStatus');button.disabled=true;status.textContent='Activando…';
    try{
      // Check persistent storage before consuming the one-use link.
      localStorage.setItem('stop-storage-check','1');localStorage.removeItem('stop-storage-check');
      const response=await fetch('https://stop-online.mbckp-at.workers.dev/host/activate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),cache:'no-store',credentials:'omit'});
      const data=await response.json();if(!response.ok||!data.deviceToken)throw Error(data.error||'No se pudo activar.');
      localStorage.setItem('stop-host-device-v1',JSON.stringify(data.deviceToken));
      history.replaceState(null,'',location.pathname);
      button.hidden=true;el('openStop').hidden=false;status.textContent='Anfitrión activado. No tendrás que volver a introducir una clave.';
    }catch(error){status.textContent=error.message||'No se pudo activar. Intenta de nuevo.';button.disabled=false}
  };
}
