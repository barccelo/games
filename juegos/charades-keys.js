// A short volume press acts on release; holding either key undoes once.
// Ignore key repeats and overlapping presses to avoid accidental actions.
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;else root.CharadesKeys=api;
})(globalThis,()=>{
  class Gestures{
    constructor(emit,{now=()=>performance.now(),later=(f,t)=>setTimeout(f,t),cancel=t=>clearTimeout(t),hold=500}={}){
      Object.assign(this,{emit,now,later,cancel,hold});this.reset();
    }
    reset(){
      if(this.timer!=null)this.cancel(this.timer);
      this.timer=null;this.direction=null;this.started=null;this.held=false;
    }
    key(direction,pressed,cancelled=false){
      if(cancelled){this.reset();return;}
      if(direction!=="up"&&direction!=="down")return;
      if(pressed){
        if(this.direction!==null)return;
        this.direction=direction;this.started=this.now();this.held=false;
        this.timer=this.later(()=>{
          if(this.direction!==direction||this.held)return;
          this.held=true;this.emit("undo");
        },this.hold);
      }else{
        if(this.direction!==direction)return;
        const elapsed=this.now()-this.started,alreadyHeld=this.held;
        this.reset();
        if(!alreadyHeld)this.emit(elapsed>=this.hold?"undo":direction==="up"?"hit":"pass");
      }
    }
  }
  return {Gestures};
});
