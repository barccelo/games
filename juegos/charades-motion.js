// Adapted from Party Flutter / Zgadula, enableRotationControl in
// lib/ui/screens/game_play.dart (Apache-2.0). See licenses/party_flutter/NOTICE.
// Modified: filtered, debounced navigation; a return to neutral re-arms it.
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;else root.CharadesMotion=api;
})(globalThis,()=>{
  class Detector{
    constructor(){this.reset();}
    reset(){this.z=null;this.last=null;this.neutralSince=null;this.extremeSince=null;this.side=0;this.armed=false;this.coolUntil=0;}
    sample(z,now){
      if(!Number.isFinite(z)||!Number.isFinite(now))return 0;
      if(this.last!==null&&now-this.last>1000)this.reset();
      const dt=this.last===null?50:Math.max(1,Math.min(250,now-this.last));
      this.z=this.z===null?z:this.z+(z-this.z)*(1-Math.exp(-dt/100));
      this.last=now;
      const value=this.z,abs=Math.abs(value);
      if(abs<3.5){
        this.extremeSince=null;this.side=0;
        if(this.neutralSince===null)this.neutralSince=now;
        if(now-this.neutralSince>=160&&now>=this.coolUntil)this.armed=true;
        return 0;
      }
      this.neutralSince=null;
      if(!this.armed||abs<7.5){this.extremeSince=null;this.side=0;return 0;}
      const side=value<0?1:-1; // face down: next; face up: previous
      if(this.side!==side){this.side=side;this.extremeSince=now;return 0;}
      if(now-this.extremeSince<120)return 0;
      this.armed=false;this.extremeSince=null;this.side=0;this.coolUntil=now+700;
      return side;
    }
  }
  return {Detector};
});
