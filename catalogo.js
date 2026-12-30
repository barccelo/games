const games=[
{id:"coctel",name:"Cóctel de Letras",icon:"🔠",type:"assist",desc:"Encuentra una palabra que contenga todas las letras aportadas. El primero en llegar a cinco puntos gana.",rules:["Jueguen tres o más personas. Cada participante propone una letra por turno.","El primero en decir una palabra válida que contenga todas las letras, en cualquier orden, gana un punto.","El primer jugador en conseguir cinco puntos gana la partida."]},
{id:"invertidas",name:"Charadas invertidas",icon:"🤸",type:"assist",desc:"Sigue las instrucciones de tu equipo y adivina qué estás representando.",rules:["Una persona se coloca de espaldas a la pantalla. El equipo sostiene el teléfono y pulsa Iniciar turno.","Den solo instrucciones de movimiento, como «estira los brazos» o «salta dos veces». No digan la respuesta ni imiten la acción.","Quien se mueve intenta adivinar. Cada acierto suma un punto. Pueden pasar y cambiar de equipo cuando termine el tiempo."]},
{id:"mescla",name:"MESCLA",icon:"📲",type:"android",url:"https://play.google.com/store/apps/details?id=com.gartic.mescla",desc:"Busca tu color o símbolo en los teléfonos de la mesa y tócalo antes que los demás.",rules:["Abre MESCLA de Gartic en Android. Si ya está instalada, toca Abrir en Google Play.","Crea una sala y comparte el QR o el código con el grupo.","Recuerda tu objetivo, coloca el teléfono en la mesa y sigue las indicaciones del modo elegido."]},
{id:"amigos",name:"Amigos de Mierda",icon:"🗳️",type:"external",url:"https://amigos-de-mierda.mbckp-at.workers.dev/",desc:"Voten en secreto por la persona del grupo que mejor encaje con cada pregunta.",rules:["Entren a la misma sala desde sus teléfonos.","Lean la pregunta y voten en secreto. Se permite votar por uno mismo.","Revisen el resultado de la ronda. Gana quien reúna cinco cartas."]},
{id:"contacto",name:"Contacto",icon:"🔤",type:"assist",desc:"Revela una palabra secreta letra a letra mediante pistas y contactos.",rules:["Un Guardián piensa una palabra y anuncia su primera letra.","Los demás dan pistas de palabras que comiencen con las letras reveladas.","Si alguien reconoce una pista, dice «¡Contacto!»; ambos cuentan hasta tres e intentan decir la misma palabra.","El Guardián puede bloquear el contacto si dice antes la palabra de la pista.","Un contacto válido revela la letra siguiente. Quien adivina la palabra completa pasa a ser Guardián."]},
{id:"cadena",name:"Cadena silábica",icon:"🔗",type:"assist",desc:"Encadena palabras comenzando con la última sílaba de la anterior.",rules:["Un jugador dice una palabra.","El siguiente responde con otra que empiece por la última sílaba de la anterior.","No se permiten repeticiones, nombres propios ni palabras inventadas."]},
{id:"charadas",name:"Charadas Pro Max",icon:"🎭",type:"assist",desc:"Mímica en equipos para descubrir películas, personas y lugares.",rules:["Divídanse en equipos y preparen pistas escritas en papeles.","Usen categorías de películas o series, personas o personajes y lugares.","Cada turno dura 60 segundos; únicamente se permiten movimientos corporales, sin hablar ni emitir sonidos.","Pueden indicar número de palabras, sílabas y usar las señas acordadas."]},
{id:"clave",name:"La clave es",icon:"🗝️",type:"assist",desc:"Adivina la palabra con pistas de una sola palabra y gana puntos.",rules:["Formen parejas: una persona da pistas y la otra adivina.","El anfitrión enseña la palabra a quienes dan las pistas.","Cada pista debe ser una sola palabra, sin gestos ni partes de la palabra secreta.","Si se falla, el turno pasa al equipo rival; la ronda inicia con 6 puntos y pierde uno por pista o turno adicional.","Opcional: «Disparar a la Luna» permite intentar 8 puntos con la primera pista."]},
{id:"conecta",name:"Conecta 8",icon:"🧩",type:"external",desc:"Une ocho palabras en una cadena de asociaciones lógicas.",url:"https://conectaocho.mbckp-at.workers.dev",rules:["Relaciona cada palabra con la siguiente para completar una secuencia de ocho términos.","Las conexiones deben seguir un orden lógico."]},
{id:"ia",name:"Lo dice la IA",icon:"🤖",type:"assist",desc:"Logra que la inteligencia artificial diga tu palabra secreta.",rules:["Se asigna una palabra secreta a un participante.","El participante conversa con una IA e intenta conseguir que ella pronuncie la palabra exacta.","No puede decir directamente la palabra secreta."]},
{id:"stop-app",name:"STOP",icon:"📝",type:"assist",desc:"Cada teléfono es una hoja: escribe con el dedo o el teclado y puntúa todas las rondas.",url:"./juegos/stop-app/index.html",rules:["Elijan las categorías y acuerden la letra de la ronda.","Completen una respuesta por categoría en su propio teléfono, escribiendo con el dedo o con el teclado.","Cuando alguien termine, anuncien STOP en voz alta. Revisen las respuestas juntos y asignen los puntos de cada categoría.","Consulten la tabla general y sumen los puntos de todas las rondas."]},
{id:"stop",name:"Stop rodado",icon:"✍️",type:"assist",desc:"Responde categorías con palabras de una misma letra contra reloj.",rules:["Elijan categorías temáticas y una letra.","Completen las categorías con palabras que empiecen por esa letra antes de que termine el tiempo."]},
{id:"dark",name:"Dark stories",icon:"🕯️",type:"assist",desc:"Resuelve historias misteriosas con preguntas de sí o no.",rules:["Un narrador conoce la historia y su solución.","Los demás formulan preguntas que puedan contestarse con «sí» o «no».","Reconstruyan juntos lo sucedido."]},
{id:"mentiroso",name:"Mentiroso",icon:"🃏",type:"assist",desc:"Engaña y descubre las afirmaciones falsas de los demás.",rules:["Los jugadores hacen declaraciones estratégicas sobre cartas, cantidades o hechos.","Los rivales intentan detectar el engaño."],note:"El documento no fija una variante concreta ni una puntuación. Reglas por completar."},
{id:"papelito",name:"Papelito",icon:"📜",type:"assist",desc:"El mismo conjunto de palabras, tres rondas y reglas diferentes.",rules:["Mínimo cuatro participantes en dos o más equipos. Cada persona escribe de 3 a 5 papelitos.","Ronda 1: descripción libre, sin pronunciar la palabra ni sus partes.","Ronda 2: una sola palabra como pista; es posible pasar.","Ronda 3: únicamente mímica, sin hablar ni emitir sonidos.","Cada turno dura un minuto o el tiempo acordado. Se reutilizan los mismos papelitos y se suman los aciertos de las tres rondas."]},
{id:"letras",name:"Letras cruzadas",icon:"🔠",type:"assist",desc:"Encuentra rápidamente una palabra que empiece y termine con las letras elegidas.",rules:["Dos jugadores dicen simultáneamente una letra.","Gana el punto el primero que dice una palabra que empiece por la primera y termine por la segunda."]},
{id:"numeros",name:"Números cruzados",icon:"🔢",type:"assist",desc:"Sé el primero en calcular la suma de los números anunciados.",rules:["Dos jugadores dicen simultáneamente un número.","Gana el punto el primero en decir la suma correcta."]},
{id:"alphabetics",name:"Alphabetics",icon:"🔡",type:"assist",desc:"Diez palabras en orden alfabético, dos fases de treinta segundos.",rules:["El concursante da pistas de una sola palabra para diez respuestas ordenadas alfabéticamente.","Hay 60 segundos divididos en dos fases de 30.","Tras 30 segundos se pausa y cambia la persona que adivina.","Solo quien da pistas puede pasar. Una pista inválida obliga a sustituir la palabra por otra de la misma letra."]},
{id:"pasapalabras",name:"Pasapalabras",icon:"⭕",type:"external",desc:"Resuelve el rosco de definiciones antes de agotar el tiempo.",rules:["Responde a las definiciones relacionadas con cada letra del abecedario.","Consigue el mayor número de aciertos posible dentro del límite de tiempo."],url:"https://pasapalabras.mbckp-at.workers.dev"},
{id:"cancion",name:"Adivina la canción",icon:"🎵",type:"assist",desc:"Canta antes que nadie una canción que contenga la palabra propuesta.",rules:["Se anuncia una palabra al azar.","El primer jugador que cante una canción que contenga esa palabra gana un punto."]},
{id:"prohibida",name:"Palabra prohibida",icon:"🚫",type:"assist",desc:"Haz que el jugador vendado diga la palabra que no debe pronunciar.",rules:["Una persona vendada sostiene una tarjeta con una palabra visible para los demás.","El resto formula preguntas fluidas para conseguir que la pronuncie.","El límite de tiempo es de uno a dos minutos."]},
{id:"antifaz",name:"Antifaz",icon:"🙈",type:"assist",desc:"Adivina una palabra o imagen gracias a una pista muy breve.",rules:["Una persona con los ojos vendados debe adivinar una palabra o imagen.","Su compañero puede dar una pista de hasta diez segundos u ocho palabras. Puedes ajustar el tiempo."]},
{id:"dobles",name:"Dobles y triples",icon:"✌️",type:"assist",desc:"Nombra parejas o tríos relacionados antes que el otro equipo.",rules:["Formen equipos y escojan una categoría y un límite de tiempo.","Los jugadores muestran uno o dos dedos tras contar hasta tres.","Si la suma es par, se juega Dobles; si es impar, Triples.","Gana el equipo con más asociaciones válidas dentro del tiempo."]},
{id:"buzzer",name:"Buzzer",icon:"⚡",type:"external",desc:"Pulsadores táctiles para disputar el turno en juegos y concursos.",url:"https://barccelo.github.io/buzzerforgames/",rules:["Elige el modo individual, dos jugadores o multijugador.","Pulsa tu zona de la pantalla para registrar quién llegó primero.","Utiliza pantalla completa, sonido y reinicio cuando corresponda."]},
{id:"stuno",name:"Stuno",icon:"🎴",type:"external",desc:"Juego de palabras y cartas, con modalidades por turnos y simultáneas.",rules:["Juego multijugador de 2 a 8 personas.","Permite partidas por turnos o simultáneas, en línea o en vivo, con cartas especiales y votaciones."],url:"https://stuno.mbckp-at.workers.dev"},
{id:"basta",name:"Basta",icon:"🎯",type:"assist",desc:"Rueda de letras, categorías, temporizador y marcador.",url:"./basta/index.html",rules:["Configura jugadores, categorías y tiempo.","Di una palabra de la categoría, toca su inicial y confirma con el botón central.","Activa el modo difícil para mezclar las letras disponibles tras cada acierto. Deshacer recupera el movimiento anterior."]}
];
const $ = id => document.getElementById(id);
const labels={assist:"Con teléfono",guide:"Solo reglas",external:"En línea",android:"Android"};
const route=g=>g.url || ((g.type==="assist"||["cadena","ia","dark","mentiroso"].includes(g.id))?"./juegos/"+g.id+".html":"");
const action=g=>g.type==="android"?"Google Play":g.type==="external"?"Abrir":"Jugar";
const normalize=s=>s.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
const icons={
  "coctel": "M3 3h8v8H3zM13 3h8v8h-8zM8 13h8v8H8zM5 8l2-3 2 3M15 5h3l-3 4h3M10 18l2-3 2 3",
  "invertidas": "M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 6l5 5h8l5-5M12 11v4l-6 6m6-6 6 6",
  "mescla": "M3 4h7v7H3zM14 13h7v7h-7zM17 3l4 4-4 4-4-4zM3 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  "amigos": "M5 11 2 15v6h20v-6l-3-4M2 15h20M6 8l7-6 6 7-6 6M10 8l2 2 3-4",
  "contacto": "M9 17H5l-3 3V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3M11 11h11v11l-3-3h-8zM6 7h6",
  "cadena": "M9 15l6-6M6 12l-2 2a4 4 0 0 0 6 6l3-3M18 12l2-2a4 4 0 0 0-6-6l-3 3",
  "charadas": "M3 4q9 4 18 0v7q-1 8-9 11-8-3-9-11zM7 11q1-2 3 0m4 0q2-2 3 0M9 15q3 4 6 0",
  "clave": "M3 8a5 5 0 1 0 10 0A5 5 0 1 0 3 8M12 12l9 9m-4-4 3-3M7 7l1 1",
  "conecta": "M5 4v16m7-16v16m7-16v16M2 8h20M2 16h20M8 12h1m7 0h1",
  "ia": "M4 7h16v12H4zM12 3v4M8 12v2m8-2v2M1 12v3m22-3v3M9 17h6",
  "stop-app": "M5 3h11l3 3v15H5zM8 8h7M8 12h4M8 16h2m3 1 6-6m-1-1 2 2",
  "stop": "M4 8l5-5h6l5 5v8l-5 5H9l-5-5zM9 9v6m6-6v6",
  "dark": "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12M17 3v6m-3-3h6",
  "mentiroso": "M5 6 3 7l4 14 5-1M9 3l12 2-3 15-12-2zM14 8l2 3-3 3-2-3z",
  "papelito": "M4 3h16v11l-7 7H4zM13 21v-7h7M8 8h8M8 12h2",
  "letras": "M2 16 7 4l5 12M4 12h6M15 9h7l-7 11h7",
  "numeros": "M3 8h8M7 4v8m6 3h8m-8 4h8M16 6l3 3m0-3-3 3",
  "alphabetics": "M3 17 9 4l6 13M6 12h6M3 21h18M19 5v10m-2-2 2 2 2-2",
  "pasapalabras": "M12 2a10 10 0 1 1-7 3M3 2v5h5M10 16V8h3a2 2 0 0 1 0 4h-3",
  "cancion": "M9 17V6l12-3v11M9 10l12-3M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  "prohibida": "M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M6 6l12 12",
  "antifaz": "M2 8q10-4 20 0v5q-1 7-9 2l-1-1-1 1q-8 5-9-2zM6 11l3 1m6 0 3-1",
  "dobles": "M3 4h12v12H3zM9 19v2h12V9h-3M7 8h.1M11 12h.1M17 17h.1",
  "buzzer": "M3 19h18v3H3zM6 19v-4a6 6 0 1 1 12 0v4M12 2v3M3 6l2 2m16-2-2 2",
  "stuno": "M4 6 2 7l5 14 4-1M9 3l12 2-3 15-12-2zM14 7l-3 4h4l-3 4",
  "basta": "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 3v5m0 8v5M3 12h5m8 0h5"
};
const symbol=id=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>';
const cards=games.map(game=>{
  const card=document.createElement("article");
  card.className="game";
  card.innerHTML='<div class="game-top"><span class="symbol" aria-hidden="true"></span><span class="kind"></span><button class="favorite"></button></div><h3></h3><p></p><div class="bottom"></div>';
  card.querySelector(".symbol").innerHTML=symbol(game.id);
  card.querySelector(".kind").textContent=labels[game.type];
  card.querySelector(".kind").classList.add(game.type);
  card.querySelector(".favorite").dataset.fav=game.id;
  card.querySelector("h3").textContent=game.name;
  card.querySelector("p").textContent=game.desc;
  const bottom=card.querySelector(".bottom");
  const rules=document.createElement("button");
  rules.className="details";
  rules.dataset.open=game.id;
  rules.textContent="Reglas";
  rules.setAttribute("aria-label","Reglas de "+game.name);
  bottom.append(rules);
  if(game.id==="pasapalabras"){
    const editor=document.createElement("a");
    editor.href="./juegos/rosco.html";
    editor.textContent="Preparar rosco";
    editor.className="card-secondary";
    bottom.append(editor);
  }
  if(route(game)){
    const play=document.createElement("a");
    play.href=route(game);
    play.className="details direct main-action";
    play.textContent=action(game);
    if(game.type==="android"||game.type==="external")play.insertAdjacentHTML("beforeend",GamesUI.icon("open"));
    play.setAttribute("aria-label",action(game)+" · "+game.name);
    bottom.append(play);
  }else{
    rules.textContent="Cómo jugar";
    rules.classList.add("direct","main-action");
  }
  $("games").append(card);
  return card;
});
const saved = (() => {
  try { return new Set(JSON.parse(localStorage.getItem("games-favs") || "[]")); }
  catch { return new Set(); }
})();
let filter = "all";

function refresh() {
  const query = normalize($("search").value);
  let count = 0;

  cards.forEach((card,i) => {
    const game = games[i];
    const matches = !query || normalize(game.name+" "+game.desc+" "+labels[game.type]).includes(query);
    const category = filter === "all" || filter === game.type;
    const favorite = filter === "favorites" && saved.has(game.id);
    card.hidden = !matches || !(category || favorite);
    if (!card.hidden) count++;

    const button = card.querySelector("[data-fav]");
    button.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="'+(saved.has(game.id)?'currentColor':'none')+'" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7"><path d="m12 3 3 6 6 1-4.5 4.5 1 6-5.5-3-5.5 3 1-6L3 10l6-1z"/></svg>';
    button.classList.toggle("saved",saved.has(game.id));
    button.setAttribute("aria-pressed",String(saved.has(game.id)));
    button.setAttribute("aria-label",(saved.has(game.id) ? "Quitar de" : "Añadir a") + " favoritos: " + game.name);
  });

  $("resultCount").textContent = count===1?"1 juego":count+" juegos";
  $("empty").querySelector("p").textContent=filter==="favorites"&&!saved.size?"Toca la estrella de un juego para guardarlo aquí.":"No hay juegos que coincidan con tu búsqueda.";
  $("empty").classList.toggle("hidden",count>0);
}

function openRules(id) {
  const game = games.find(item => item.id === id);
  if (!game) return;

  $("modalTitle").textContent=game.name;
  $("modalDesc").textContent=game.desc;
  $("modalSymbol").innerHTML=symbol(game.id);
  $("modalNote").textContent=game.note || "";
  const rules=$("rules");
  rules.replaceChildren();
  game.rules.forEach(rule => {
    const li=document.createElement("li");
    li.textContent=rule;
    rules.append(li);
  });

  const actions=$("actions");
  actions.replaceChildren();
  if (route(game)) {
    const link=document.createElement("a");
    link.href=route(game);
    link.className="primary";
    link.textContent=action(game);
    if(game.type==="android"||game.type==="external")link.insertAdjacentHTML("beforeend",GamesUI.icon("open"));
    link.rel="noopener noreferrer";
    actions.append(link);
  }
  const close=document.createElement("button");
  close.className="secondary";
  close.textContent="Cerrar";
  close.addEventListener("click",()=>$("dialog").close());
  actions.append(close);
  $("dialog").showModal();
}

document.addEventListener("click",event=>{
  const star=event.target.closest("[data-fav]");
  if (star) {
    const id=star.dataset.fav;
    saved.has(id) ? saved.delete(id) : saved.add(id);
    try { localStorage.setItem("games-favs",JSON.stringify([...saved])); } catch {}
    refresh();
    return;
  }
  const rules=event.target.closest("[data-open]");
  if (rules) return openRules(rules.dataset.open);
  const chip=event.target.closest("[data-filter]");
  if (chip) {
    filter=chip.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(button=>{
      button.classList.toggle("active",button===chip);
      button.setAttribute("aria-pressed",String(button===chip));
    });
    refresh();
    return;
  }
});
$("clear").addEventListener("click",()=>{
  $("search").value="";
  document.querySelector('[data-filter="all"]').click();
  $("search").focus();
});
$("search").addEventListener("input",refresh);
$("close").addEventListener("click",()=>$("dialog").close());
$("dialog").addEventListener("click",event=>{if(event.target===$("dialog"))$("dialog").close()});
refresh();
