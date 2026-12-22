(() => {
  const kind = document.body.dataset.duel;
  const first = document.getElementById("first");
  const second = document.getElementById("second");
  const examples=kind==="letras"?[...new Set(window.Vocabulario.filter(w=>/^[a-záéíóúüñ]+$/i.test(w))
    .map(w=>Mazo.key(w).toUpperCase()).map(w=>w[0]+w.at(-1)))]:[];
  const pick = n => Math.floor(Math.random() * n);
  let previous = "";
  async function next() {
    let a,b,key;
    do {
      if(kind === "letras"){
        const history=Mazo.deck("letras");
        let [word]=history.fresh(Mazo.mix(examples),1);
        if(!word){
          if(!await history.reset())return;
          word=Mazo.mix(examples).find(w=>w[0]+":"+w[1]!==previous);
        }
        history.mark(word);
        a=word[0];b=word[word.length-1];
      } else {
        a=pick(99)+1;b=pick(99)+1;
      }
      key=a+":"+b;
    } while(key===previous);
    previous=key;
    first.textContent=a;second.textContent=b;
    const sum=document.getElementById("sum");
    if(sum)sum.textContent="";
  }
  document.getElementById("newPair").addEventListener("click",next);
  document.getElementById("showSum")?.addEventListener("click",()=>{
    document.getElementById("sum").textContent=Number(first.textContent)+Number(second.textContent);
  });
  document.getElementById("applyPair").addEventListener("click",()=>{
    const rawA=document.getElementById("customFirst").value.trim().toLocaleUpperCase("es");
    const rawB=document.getElementById("customSecond").value.trim().toLocaleUpperCase("es");
    let a=rawA,b=rawB;
    if(kind==="letras"){
      if(!/^[A-ZÁÉÍÓÚÜÑ]$/.test(a)||!/^[A-ZÁÉÍÓÚÜÑ]$/.test(b)){
        document.getElementById("pairStatus").textContent="Escribe una sola letra en cada campo.";return;
      }
    } else {
      a=Number(a);b=Number(b);
      if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<1||a>999||b>999){
        document.getElementById("pairStatus").textContent="Escribe dos números enteros entre 1 y 999.";return;
      }
    }
    first.textContent=a;second.textContent=b;previous=a+":"+b;
    const sum=document.getElementById("sum");if(sum)sum.textContent="";
    document.getElementById("pairStatus").textContent="Combinación preparada.";
    document.querySelector(".duel-custom").open=false;
  });
  if(window.ScoreCounter)window.ScoreCounter.mount({game:kind,defaults:["Equipo A","Equipo B"]});
  next();
})();
