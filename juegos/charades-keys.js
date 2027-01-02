// Classify hardware volume gestures. A single volume-up tap is intentionally inert:
// it must not score or skip before a possible double tap.
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;else root.CharadesKeys=api;
})(globalThis,()=>{
  class Gestures{
    constructor(emit,{now=()=>performance.now(),later=(f,t)=>setTimeout(f,t),cancel=t=>clearTimeout(t),hold=500,double=320}={}){
      Object.assign(this,{emit,now,later,cancel,hold,double});this.reset();
    }
    reset(){
      if(this.holdTimer!=null)this.cancel(this.holdTimer);
      if(this.tapTimer!=null)this.cancel(this.tapTimer);
      this.holdTimer=this.tapTimer=null;this.downAt=this.lastTap=null;
      this.second=false;this.held=false;this.downPressed=false;
    }
    key(direction,pressed,cancelled=false){
      if(cancelled){this.reset();return;}
      if(direction==="down"){
        if(pressed&&!this.downPressed){this.downPressed=true;this.clearUp();this.emit("undo");}
        if(!pressed)this.downPressed=false;
        return;
      }
      if(direction!=="up")return;
      if(pressed){
        if(this.downAt!==null)return;
        const t=this.now();
        this.second=this.lastTap!==null&&t-this.lastTap<=this.double;
        if(this.tapTimer!=null)this.cancel(this.tapTimer);
        this.tapTimer=null;this.lastTap=null;this.downAt=t;this.held=false;
        this.holdTimer=this.later(()=>{
          if(this.downAt===null||this.held)return;
          this.held=true;this.emit("pass");
        },this.hold);
      }else{
        if(this.downAt===null)return;
        const elapsed=this.now()-this.downAt;
        if(this.holdTimer!=null)this.cancel(this.holdTimer);
        this.holdTimer=null;this.downAt=null;
        if(this.held){this.held=false;this.second=false;return;}
        if(elapsed>=this.hold){this.second=false;this.emit("pass");return;}
        if(this.second){this.second=false;this.emit("hit");return;}
        this.lastTap=this.now();
        this.tapTimer=this.later(()=>{this.lastTap=null;this.tapTimer=null;},this.double);
      }
    }
    clearUp(){
      if(this.holdTimer!=null)this.cancel(this.holdTimer);
      if(this.tapTimer!=null)this.cancel(this.tapTimer);
      this.holdTimer=this.tapTimer=null;this.downAt=this.lastTap=null;this.held=this.second=false;
    }
  }
  return {Gestures};
});
