(() => {
  const svg = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>';
  document.querySelectorAll(".back").forEach(back => {
    back.textContent = "";
    back.insertAdjacentHTML("afterbegin",svg);
    back.append(document.createTextNode("Games"));
  });
  document.querySelectorAll("[data-settings-target]").forEach(button => {
    const panel = document.getElementById(button.dataset.settingsTarget);
    if (!panel) return;
    const sync = () => button.setAttribute("aria-expanded",String(panel.open || !panel.hidden && panel.tagName!=="DETAILS"));
    button.addEventListener("click",() => {
      if(panel.tagName==="DETAILS"){
        panel.open = !panel.open;
        if(panel.open) panel.scrollIntoView({behavior:"smooth",block:"start"});
      } else if(panel.hidden){
        if(panel.id==="paSetup")document.getElementById("paEdit")?.click();
        else document.getElementById("contactSetup")?.scrollIntoView({behavior:"smooth",block:"start"});
      } else {
        panel.scrollIntoView({behavior:"smooth",block:"start"});
      }
      sync();
    });
    panel.addEventListener("toggle",sync);
    sync();
  });
  const check = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
  document.querySelectorAll("button").forEach(button => {
    const node=button.firstChild;
    if(node?.nodeType===Node.TEXT_NODE && /^\s*✓/.test(node.textContent)){
      node.textContent=node.textContent.replace("✓","");
      button.insertAdjacentHTML("afterbegin",check);
    }
  });
  const matchParams=new URLSearchParams(location.search);
  if(matchParams.has("olimpiada")&&matchParams.has("partida")){
    const link=document.createElement("a");
    const isScore=["charadas","invertidas","papelito","clave","cancion","prohibida","antifaz","dobles","stop","letras","numeros","coctel"].includes(location.pathname.split("/").pop()?.replace(".html",""));
    const target=new URL("./olimpiada.html",location.href);
    target.searchParams.set("id",matchParams.get("olimpiada"));
    target.searchParams.set("partida",matchParams.get("partida"));
    if(isScore)target.searchParams.set("import",location.pathname.split("/").pop().replace(".html",""));
    link.href=target.href;
    link.className="olymp-return";
    link.textContent="Partida de Olimpiada · Volver a registrar resultado";
    const top=document.querySelector("main .top");
    if(top)top.insertAdjacentElement("afterend",link);
  }
  const reload = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7M3 3v5h5"/></svg>';
  document.querySelectorAll('[data-icon="rotate-ccw"]').forEach(el=>el.innerHTML=reload);

  const gameRules = {"contacto":{"title":"Contacto","objective":"Adivinar la palabra secreta a través de pistas y asociaciones antes de que el Guardián logre bloquear los contactos.","steps":["El Guardián elige una palabra y anuncia únicamente su primera letra.","Los demás proponen pistas de palabras que empiecen por esa letra. Cuando dos jugadores creen haber pensado la misma palabra, dicen «¡Contacto!».","Ambos cuentan «1, 2, 3» y dicen la palabra al mismo tiempo.","Si coinciden, el Guardián revela una letra más. Si el Guardián dice antes esa palabra, bloquea el contacto y no revela ninguna letra.","La partida termina cuando se adivina la palabra secreta; quien la adivina puede ser el siguiente Guardián."],"tool":"En esta pantalla, toca la siguiente casilla para revelar una letra. Toca otra vez una letra para ocultarla si fue accidental. El reloj registra la duración y los toques alrededor suman bloqueos."},"charadas":{"title":"Charadas Pro Max","objective":"Conseguir que tu equipo adivine palabras o conceptos mediante mímica antes de que se agote el tiempo.","steps":["Divídanse en equipos y preparen conceptos de películas o programas de televisión, personas o personajes y lugares.","Quien representa dispone de 60 segundos por turno.","Se permiten gestos y movimientos. No se puede hablar, hacer sonidos, deletrear ni utilizar accesorios.","Pueden usar señales gestuales para indicar el número de palabras, sílabas, películas, programas o animaciones.","Cada respuesta acertada suma un punto al equipo que está jugando."],"tool":"La palabra se muestra en grande. «Acertó» suma un punto y avanza; «Pasar» cambia de concepto. Los nombres, las palabras y la duración se ajustan en Configuración."},"clave":{"title":"La clave es","objective":"Acumular puntos logrando que una pareja adivine la palabra secreta mediante pistas de una sola palabra.","steps":["Jueguen por parejas: una persona da pistas y la otra intenta adivinar.","Quienes dan las pistas ven la palabra secreta. En su turno, cada persona solo puede pronunciar una palabra como pista.","No se permiten gestos, mímica, rimas directas ni partes de la palabra secreta.","Si el compañero falla, el turno pasa al otro equipo y recibe una nueva pista.","La ronda comienza con 6 puntos: por cada pista adicional baja un punto.","Opcionalmente, «Disparar a la Luna» permite intentar ganar 8 puntos en la primera pista; si falla, la oportunidad pasa al rival."],"tool":"Usa «Acertó» o «Falló» para registrar el resultado y actualizar el marcador. La palabra secreta puede ocultarse."},"alphabetics":{"title":"Alphabetics","objective":"Adivinar diez palabras consecutivas en orden alfabético utilizando pistas de una sola palabra.","steps":["Se prepara una secuencia de diez letras consecutivas, con una respuesta por letra.","La persona que da las pistas dispone de 60 segundos, divididos en dos bloques de 30.","Durante la primera mitad juega con un adivinador; al llegar a 30 segundos, el reloj se pausa y entra el segundo adivinador.","Solo quien da pistas puede decidir «pasar». El adivinador puede pedir otra pista.","Si una pista incumple las reglas, se descarta esa palabra y se sustituye por otra que empiece con la misma letra."],"tool":"La fila de diez casillas muestra las letras acertadas y pasadas. Desde Configuración puedes comenzar desde A o desde otra letra aleatoria y editar las respuestas."},"papelito":{"title":"Papelito","objective":"Adivinar más papelitos que el equipo rival a través de tres rondas que reutilizan exactamente los mismos conceptos.","steps":["Participan al menos cuatro personas, organizadas en dos o más equipos. Cada persona escribe de tres a cinco palabras, personajes, objetos o frases y los mezcla en un recipiente.","Cada turno dura un minuto, o el tiempo acordado. Al terminar el turno, juega el otro equipo.","Ronda 1 · Descripción libre: explica sin decir la palabra ni partes o derivados de ella.","Ronda 2 · Una sola palabra: da una única palabra como pista; si no aciertan, puedes devolver el papelito y tomar otro.","Ronda 3 · Mímica: comunica solo con gestos y movimientos, sin hablar ni hacer sonidos.","Cuando se agota el recipiente, se recuperan todos los mismos papelitos para la siguiente ronda. Al terminar las tres, gana el equipo con más aciertos."],"tool":"Prepara los papelitos antes de empezar. «Acertó» retira ese papelito y suma un punto. El marcador acumula los aciertos de las tres rondas."},"letras":{"title":"Letras cruzadas","objective":"Ser el primero en decir una palabra que comience y termine por las dos letras indicadas.","steps":["Dos jugadores dicen una letra al mismo tiempo.","La primera letra debe ser la inicial de la palabra y la segunda su letra final.","Quien diga primero una palabra válida gana el punto."],"tool":"La pantalla muestra el par de letras. Puedes sortear otro par o escribir uno propio."},"numeros":{"title":"Números cruzados","objective":"Calcular y decir antes que el rival la suma de dos números.","steps":["Dos jugadores dicen un número al mismo tiempo.","Ambos intentan sumar mentalmente los dos números.","Quien diga primero la suma correcta gana el punto."],"tool":"La pantalla presenta los números; puedes sustituirlos o mostrar la solución."},"rosco":{"title":"Pasapalabras · Preparar rosco","objective":"Preparar palabras y definiciones para que los jugadores adivinen respuestas asociadas a cada letra del abecedario en un tiempo límite.","steps":["Prepara una respuesta y su definición para cada letra del rosco.","Durante la partida, el jugador intenta resolver tantas definiciones como pueda antes de que finalice el tiempo.","Las respuestas se asocian a las letras correspondientes del abecedario."],"tool":"Esta pantalla es un preparador: selecciona una letra, consulta su definición, muestra u oculta la respuesta y edita el contenido. El juego Pasapalabras se abre por separado."},"cancion":{"title":"Adivina la canción","objective":"Ser el primero en cantar una canción que contenga la palabra anunciada.","steps":["Muestra o anuncia una palabra elegida al azar.","Los participantes intentan recordar una canción que contenga esa palabra.","Quien cante primero una canción válida gana el punto."],"tool":"Usa «Otra palabra» para continuar y registra los puntos de los participantes o equipos en el marcador."},"prohibida":{"title":"Palabra prohibida","objective":"Evitar pronunciar una palabra mientras los demás intentan hacer que el jugador la diga.","steps":["Una persona se venda los ojos y sostiene una tarjeta con la palabra secreta visible para el resto.","Los demás formulan preguntas continuas y sutiles para provocar que pronuncie esa palabra.","La persona vendada debe evitar decirla durante el tiempo acordado, normalmente entre uno y dos minutos."],"tool":"Utiliza «Pantalla completa» para mostrar únicamente la palabra y el tiempo. El reloj y la palabra pueden configurarse antes de jugar."},"antifaz":{"title":"Antifaz","objective":"Conseguir que una persona con los ojos vendados adivine la palabra mediante una pista muy breve.","steps":["Una persona se venda los ojos y su compañero ve la palabra secreta.","El compañero tiene diez segundos u ocho palabras para dar la pista. El tiempo se puede ajustar.","La persona vendada intenta adivinar el concepto."],"tool":"Toca la zona central por cada palabra de la pista. Al llegar a cero, deja de dar pistas. La flecha corrige el último toque."},"dobles":{"title":"Dobles y triples","objective":"Nombrar más conjuntos de dos o tres elementos válidos que el equipo rival dentro del tiempo.","steps":["Se elige una categoría, por ejemplo, personajes o alimentos.","Al comenzar la ronda, los jugadores cuentan «1, 2, 3» y muestran uno o dos dedos.","Si la suma de dedos es par, deben responder con parejas (Dobles); si es impar, con tríos (Triples).","Gana el equipo que mencione más asociaciones válidas de la categoría durante el tiempo."],"tool":"Selecciona Dobles o Triples, muestra la categoría, inicia el tiempo y suma los puntos de los equipos."},"stop":{"title":"Stop rodado","objective":"Completar categorías temáticas con palabras que comiencen por una letra dada antes de que se termine el tiempo.","steps":["Se establece una letra para la ronda.","Cada participante intenta completar las categorías con palabras que comiencen por esa letra.","La ronda se juega contrarreloj."],"tool":"En la pantalla se muestra la letra, las categorías y el reloj. Puedes cambiar la letra, editar categorías y ajustar la duración."}};
  const page=location.pathname.split("/").pop()?.replace(/\.html$/,"");
  gameRules.invertidas={
    title:"Charadas invertidas",
    objective:"Adivina qué representas siguiendo únicamente instrucciones de movimiento.",
    steps:["Ponte de espaldas a la pantalla. Tu equipo sostiene el teléfono e inicia el turno.","El equipo describe movimientos sin nombrar la respuesta ni dar pistas sobre su significado.","Por ejemplo, «junta los pies y salta con los codos doblados» puede representar un canguro.","Cada acierto vale un punto. Al terminar el tiempo, cambien de equipo y de adivinador."],
    tool:"Pausar oculta la palabra. Puedes elegir categorías o preparar tu propia lista en Configuración."
  };
  gameRules.coctel={
    title:"Cóctel de Letras",
    objective:"Ser el primero en decir una palabra válida que contenga todas las letras de la ronda y llegar a cinco puntos.",
    steps:["Jueguen tres o más personas. Cada participante aporta una letra por turno.","El primero en decir una palabra que incluya todas las letras, en cualquier orden, gana un punto.","El primer jugador en llegar a cinco puntos gana la partida."],
    tool:"Añade las letras propuestas, pulsa Jugar ronda y suma el punto al ganador. Las letras repetidas se conservan. Inicia una nueva ronda para recoger otras letras; el panel del marcador permite editar nombres o reiniciar la partida."
  };
  const help=gameRules[page];
  const toolbar=document.querySelector(".top-right");
  if(help && toolbar){
    const button=document.createElement("button");
    button.type="button";
    button.className="game-info-toggle";
    button.setAttribute("aria-label","Cómo se juega");
    button.setAttribute("title","Cómo se juega");
    button.setAttribute("aria-haspopup","dialog");
    button.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none"/></svg>';
    toolbar.insertBefore(button,toolbar.querySelector(".settings-toggle"));

    const modal=document.createElement("dialog");
    modal.id="gameRulesDialog";
    modal.className="game-rules-dialog";
    modal.setAttribute("aria-labelledby","gameRulesTitle");
    modal.setAttribute("aria-describedby","gameRulesObjective");
    const header=document.createElement("div");
    header.className="game-rules-header";
    const heading=document.createElement("div");
    const eyebrow=document.createElement("span");
    eyebrow.className="game-rules-eyebrow";
    eyebrow.textContent="Cómo se juega";
    const title=document.createElement("h2");
    title.id="gameRulesTitle";
    title.textContent=help.title;
    heading.append(eyebrow,title);
    const close=document.createElement("button");
    close.type="button";
    close.className="game-rules-close";
    close.setAttribute("aria-label","Cerrar instrucciones");
    close.setAttribute("title","Cerrar");
    close.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    header.append(heading,close);
    const body=document.createElement("div");
    body.className="game-rules-body";
    const label=document.createElement("h3");
    label.textContent="Objetivo";
    const objective=document.createElement("p");
    objective.id="gameRulesObjective";
    objective.textContent=help.objective;
    const how=document.createElement("h3");
    how.textContent="Reglas";
    const steps=document.createElement("ol");
    for(const instruction of help.steps){
      const item=document.createElement("li");
      item.textContent=instruction;
      steps.append(item);
    }
    const useLabel=document.createElement("h3");
    useLabel.textContent="En esta interfaz";
    const useText=document.createElement("p");
    useText.textContent=help.tool;
    body.append(label,objective,how,steps,useLabel,useText);
    modal.append(header,body);
    document.body.append(modal);
    button.setAttribute("aria-controls",modal.id);
    button.addEventListener("click",()=>modal.showModal());
    close.addEventListener("click",()=>modal.close());
    modal.addEventListener("click",event=>{if(event.target===modal)modal.close();});
    modal.addEventListener("close",()=>button.focus({preventScroll:true}));
  }
})();
