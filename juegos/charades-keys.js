// One short volume-up press scores. Holding it passes once, without scoring.
// Volume-down undoes once per physical press (key repeats are ignored).
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;else root.CharadesKeys=api;
})(globalThis,()=>{
  class Gestures{
    constructor(emit,{now=()=>performance.now(),later=(f,t)=>setTimeout(f,t),cancel=t=>clearTimeout(t),hold=500}={}){
      Object.assign(this,{emit,now,later,cancel,hold});this.reset();
    }
    reset(){
      this.clearUp();this.downPressed=false;
    }
    clearUp(){
      if(this.holdTimer!=null)this.cancel(this.holdTimer);
      this.holdTimer=this.downAt=null;this.held=false;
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
        this.downAt=this.now();this.held=false;
        this.holdTimer=this.later(()=>{
          if(this.downAt===null||this.held)return;
          this.held=true;this.emit("pass");
        },this.hold);
      }else{
        if(this.downAt===null)return;
        const elapsed=this.now()-this.downAt,alreadyPassed=this.held;
        this.clearUp();
        if(!alreadyPassed)this.emit(elapsed>=this.hold?"pass":"hit");
      }
    }
  }
  return {Gestures};
});
