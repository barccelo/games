(() => {
  const query=new URLSearchParams(location.search);
  let game="libre";
  try{
    const olympiad=JSON.parse(localStorage.getItem("games-olympiads:event:"+query.get("olimpiada"))||"null");
    const match=olympiad?.matches?.find(m=>m.id===query.get("partida"));
    if(match)game=match.gameId;
  }catch{}
  const counter=window.ScoreCounter.mount({game,inlineId:"gameScoreboard",defaults:["Equipo A","Equipo B"]});
  document.getElementById("manageScores").addEventListener("click",()=>counter.open());
})();
