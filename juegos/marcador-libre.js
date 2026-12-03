(() => {
  const counter=window.ScoreCounter.mount({game:"libre",inlineId:"gameScoreboard",defaults:["Equipo A","Equipo B"]});
  document.getElementById("manageScores").addEventListener("click",()=>counter.open());
})();
