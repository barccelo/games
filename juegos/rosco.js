(() => {
  const $=id=>document.getElementById(id);
  const alphabet=[..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];
  const defaults=[{"word":"ÁRBOL","clue":"Planta de tronco leñoso"},{"word":"BARCO","clue":"Medio de transporte que navega"},{"word":"CASA","clue":"Edificio destinado a vivienda"},{"word":"DADO","clue":"Cubo usado en juegos de azar"},{"word":"ELEFANTE","clue":"Mamífero terrestre de gran tamaño"},{"word":"FARO","clue":"Torre que emite luz de señalización"},{"word":"GATO","clue":"Felino doméstico"},{"word":"HELADO","clue":"Postre frío y dulce"},{"word":"IGLESIA","clue":"Templo cristiano"},{"word":"JARDÍN","clue":"Espacio cultivado con plantas"},{"word":"KOALA","clue":"Marsupial australiano"},{"word":"LUNA","clue":"Satélite natural de la Tierra"},{"word":"MONTAÑA","clue":"Gran elevación natural del terreno"},{"word":"NUBE","clue":"Masa visible de gotas de agua"},{"word":"ÑANDÚ","clue":"Ave sudamericana grande que no vuela"},{"word":"OCÉANO","clue":"Gran extensión de agua salada"},{"word":"PUENTE","clue":"Construcción para cruzar un obstáculo"},{"word":"QUESO","clue":"Alimento elaborado con leche"},{"word":"RÍO","clue":"Corriente natural de agua"},{"word":"SOL","clue":"Estrella central del sistema solar"},{"word":"TREN","clue":"Transporte ferroviario"},{"word":"UVA","clue":"Fruto de la vid"},{"word":"VIENTO","clue":"Aire en movimiento"},{"word":"WIFI","clue":"Tecnología de red inalámbrica"},{"word":"XILÓFONO","clue":"Instrumento de percusión con láminas"},{"word":"YATE","clue":"Embarcación recreativa"},{"word":"ZAPATO","clue":"Calzado que cubre el pie"}];
  defaults.push(...[
 {
  "word": "AVIÓN",
  "clue": "Transporte con alas y motores"
 },
 {
  "word": "BICICLETA",
  "clue": "Vehículo de dos ruedas que se mueve con pedales"
 },
 {
  "word": "CUCHARA",
  "clue": "Cubierto para tomar sopa"
 },
 {
  "word": "DELFÍN",
  "clue": "Cetáceo conocido por sus saltos fuera del agua"
 },
 {
  "word": "ESCOBA",
  "clue": "Herramienta para barrer"
 },
 {
  "word": "FRESA",
  "clue": "Fruta roja con semillas por fuera"
 },
 {
  "word": "GUITARRA",
  "clue": "Instrumento de seis cuerdas"
 },
 {
  "word": "HIELO",
  "clue": "Agua en estado sólido"
 },
 {
  "word": "IMÁN",
  "clue": "Atrae el hierro"
 },
 {
  "word": "JIRAFA",
  "clue": "Animal africano de cuello muy largo"
 },
 {
  "word": "KIWI",
  "clue": "Fruta de piel marrón y pulpa verde"
 },
 {
  "word": "LIBRO",
  "clue": "Conjunto de páginas encuadernadas"
 },
 {
  "word": "MARTILLO",
  "clue": "Herramienta para clavar"
 },
 {
  "word": "NIDO",
  "clue": "Refugio donde las aves ponen sus huevos"
 },
 {
  "word": "ÑAME",
  "clue": "Tubérculo tropical de piel áspera"
 },
 {
  "word": "OVEJA",
  "clue": "Animal del que se obtiene lana"
 },
 {
  "word": "PARAGUAS",
  "clue": "Protege de la lluvia al abrirlo"
 },
 {
  "word": "QUINCE",
  "clue": "Número que sigue al catorce"
 },
 {
  "word": "RELOJ",
  "clue": "Sirve para conocer la hora"
 },
 {
  "word": "SILLA",
  "clue": "Asiento con respaldo para una persona"
 },
 {
  "word": "TIJERAS",
  "clue": "Dos hojas unidas que sirven para cortar"
 },
 {
  "word": "UNIFORME",
  "clue": "Ropa común a los integrantes de una institución"
 },
 {
  "word": "VENTANA",
  "clue": "Abertura que deja pasar luz y aire a una casa"
 },
 {
  "word": "WOK",
  "clue": "Sartén profunda de origen chino"
 },
 {
  "word": "XENÓN",
  "clue": "Gas noble cuyo símbolo es Xe"
 },
 {
  "word": "YEMA",
  "clue": "Parte amarilla del huevo"
 },
 {
  "word": "ZANAHORIA",
  "clue": "Raíz comestible de color naranja"
 },
 {
  "word": "ANCLA",
  "clue": "Pieza que mantiene una embarcación en su lugar"
 },
 {
  "word": "BIBLIOTECA",
  "clue": "Lugar donde se prestan libros"
 },
 {
  "word": "CEBRA",
  "clue": "Animal de rayas blancas y negras"
 },
 {
  "word": "DIAMANTE",
  "clue": "Piedra preciosa de gran dureza"
 },
 {
  "word": "ESPEJO",
  "clue": "Superficie que devuelve tu imagen"
 },
 {
  "word": "FLAUTA",
  "clue": "Instrumento de viento con orificios"
 },
 {
  "word": "GLOBO",
  "clue": "Se infla para decorar una fiesta"
 },
 {
  "word": "HOSPITAL",
  "clue": "Centro donde se atiende a enfermos"
 },
 {
  "word": "ISLA",
  "clue": "Terreno rodeado de agua"
 },
 {
  "word": "JABÓN",
  "clue": "Producto que hace espuma al lavarse"
 },
 {
  "word": "KILÓMETRO",
  "clue": "Medida equivalente a mil metros"
 },
 {
  "word": "LÁPIZ",
  "clue": "Útil de escritura con mina de grafito"
 },
 {
  "word": "MANZANA",
  "clue": "Fruta del árbol llamado manzano"
 },
 {
  "word": "NARANJA",
  "clue": "Cítrico que también da nombre a un color"
 },
 {
  "word": "ÑU",
  "clue": "Antílope africano de barba y cuernos curvos"
 },
 {
  "word": "OREJA",
  "clue": "Parte externa del órgano de la audición"
 },
 {
  "word": "PIANO",
  "clue": "Instrumento de teclas blancas y negras"
 },
 {
  "word": "QUÍMICA",
  "clue": "Ciencia que estudia la composición y transformación de la materia"
 },
 {
  "word": "ROBOT",
  "clue": "Máquina programable que realiza tareas"
 },
 {
  "word": "SOMBRERO",
  "clue": "Prenda con copa y ala que se pone en la cabeza"
 },
 {
  "word": "TORTUGA",
  "clue": "Reptil protegido por un caparazón"
 },
 {
  "word": "UÑA",
  "clue": "Lámina dura que cubre el extremo de un dedo"
 },
 {
  "word": "VOLCÁN",
  "clue": "Montaña que puede expulsar lava"
 },
 {
  "word": "WEB",
  "clue": "Conjunto de páginas enlazadas en internet"
 },
 {
  "word": "XILOGRAFÍA",
  "clue": "Técnica de grabado sobre madera"
 },
 {
  "word": "YOGUR",
  "clue": "Alimento elaborado con leche fermentada"
 },
 {
  "word": "ZORRO",
  "clue": "Cánido de cola tupida asociado con la astucia"
 },
 {
  "word": "ABEJA",
  "clue": "Insecto que produce miel"
 },
 {
  "word": "BRÚJULA",
  "clue": "Instrumento con aguja que señala el norte"
 },
 {
  "word": "CANDADO",
  "clue": "Cierre portátil con arco de metal"
 },
 {
  "word": "DIENTE",
  "clue": "Pieza dura de la boca para masticar"
 },
 {
  "word": "ESCALERA",
  "clue": "Sucesión de peldaños"
 },
 {
  "word": "FUEGO",
  "clue": "Produce llamas y calor al arder"
 },
 {
  "word": "GIRASOL",
  "clue": "Flor amarilla de la que se extrae aceite"
 },
 {
  "word": "HORMIGA",
  "clue": "Insecto que vive en colonias bajo tierra"
 },
 {
  "word": "IGLÚ",
  "clue": "Refugio construido con bloques de nieve"
 },
 {
  "word": "JUEVES",
  "clue": "Día que precede al viernes"
 },
 {
  "word": "KARATE",
  "clue": "Arte marcial de origen japonés que se practica sin armas"
 },
 {
  "word": "LECHE",
  "clue": "Líquido que producen los mamíferos para sus crías"
 },
 {
  "word": "MARIPOSA",
  "clue": "Insecto que antes fue oruga"
 },
 {
  "word": "NARIZ",
  "clue": "Parte de la cara que permite oler"
 },
 {
  "word": "ÑOQUI",
  "clue": "Pasta pequeña hecha normalmente con papa"
 },
 {
  "word": "ORO",
  "clue": "Metal precioso de símbolo Au"
 },
 {
  "word": "PELOTA",
  "clue": "Objeto redondo que se usa para jugar"
 },
 {
  "word": "QUEMADURA",
  "clue": "Lesión producida por calor intenso"
 },
 {
  "word": "RAQUETA",
  "clue": "Se usa para golpear la pelota en el tenis"
 },
 {
  "word": "SEMÁFORO",
  "clue": "Dispositivo que regula el tránsito con luces"
 },
 {
  "word": "TAMBOR",
  "clue": "Instrumento de percusión con una membrana tensada"
 },
 {
  "word": "UNIVERSIDAD",
  "clue": "Institución donde se cursan carreras superiores"
 },
 {
  "word": "VIOLÍN",
  "clue": "Instrumento de cuerdas que se sostiene entre la barbilla y el hombro"
 },
 {
  "word": "WATERPOLO",
  "clue": "Deporte de piscina con balón y porterías"
 },
 {
  "word": "XILEMA",
  "clue": "Tejido vegetal que transporta agua desde las raíces"
 },
 {
  "word": "YUNQUE",
  "clue": "Bloque metálico sobre el que trabaja el herrero"
 },
 {
  "word": "ZOOLÓGICO",
  "clue": "Recinto donde se exhiben animales de varias especies"
 }
]);
  const history=Mazo.deck("rosco");
  let entries=[],index=0,shown=false;
  const initial=word=>{
    const first=word.trim().charAt(0).toLocaleUpperCase("es");
    return first==="Ñ"?"Ñ":first.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  };
  function prepare(extra=[]){
    const candidates=history.fresh([...extra,...Mazo.mix(defaults)]);
    entries=alphabet.map(letter=>candidates.find(item=>item.clue&&initial(item.word)===letter)||{word:"",clue:"Escribe una respuesta nueva para esta letra."});
    history.mark(...entries.map(item=>item.word));
    index=0;shown=false;
    const missing=entries.some(item=>!item.word);
    recycle.hidden=!missing;
    $("roCopy").disabled=missing;
    $("roStatus").textContent=missing?"Faltan definiciones nuevas. Completa las letras o reinicia el historial.":"Rosco preparado.";
    draw();
  }
  const recycle=document.createElement("button");
  recycle.className="alt";recycle.textContent="Reiniciar historial del rosco";
  recycle.addEventListener("click",async ()=>{if(await history.reset())prepare();});
  $("roStatus").after(recycle);
  function draw(){
    const item=entries[index];
    $("roIndex").textContent="Letra "+alphabet[index]+" · "+(index+1)+" de 27";
    $("roClue").textContent=item.clue;
    $("roCustomWord").value=item.word;
    $("roCustomClue").value=item.clue;
    $("roAnswer").textContent=shown?item.word:"Respuesta oculta";
    $("roReveal").textContent=shown?"Ocultar respuesta":"Mostrar respuesta";
    document.querySelectorAll("[data-letter]").forEach(button=>{
      button.classList.toggle("is-current",Number(button.dataset.letter)===index);
      button.setAttribute("aria-current",Number(button.dataset.letter)===index?"true":"false");
    });
  }
  document.querySelectorAll("[data-letter]").forEach(button=>button.addEventListener("click",()=>{
    index=Number(button.dataset.letter);shown=false;draw();
  }));
  $("roReveal").addEventListener("click",()=>{shown=!shown;draw();});
  $("roNext").addEventListener("click",()=>{index=(index+1)%27;shown=false;draw();});
  $("roGenerate").addEventListener("click",async()=>{
    const button=$("roGenerate");button.disabled=true;
    $("roStatus").textContent="Preparando definiciones…";
    const result=await GameWords.prepare("rosco",27);
    prepare(result.items);
    button.disabled=false;
  });
  $("roSaveCustom").addEventListener("click",()=>{
    const word=$("roCustomWord").value.trim().toLocaleUpperCase("es");
    const clue=$("roCustomClue").value.trim();
    if(!word||!clue||initial(word)!==alphabet[index]){
      $("roStatus").textContent="Escribe una palabra que empiece por "+alphabet[index]+" y una definición.";return;
    }
    if(history.used(word)&&word!==entries[index].word){$("roStatus").textContent="Esa respuesta ya salió. Elige otra.";return;}
    history.mark(word);
    entries[index]={word,clue};
    $("roCopy").disabled=entries.some(item=>!item.word);
    recycle.hidden=!$("roCopy").disabled;
    shown=false;draw();
    document.querySelector(".ro-edit").open=false;
    $("roStatus").textContent="Palabra y definición guardadas.";
  });
  $("roCopy").addEventListener("click",async()=>{
    const text=entries.map((item,i)=>alphabet[i]+": "+item.word+" — "+item.clue).join("\n");
    try{await navigator.clipboard.writeText(text);$("roStatus").textContent="Rosco copiado.";}
    catch{$("roStatus").textContent="No fue posible copiar el rosco.";}
  });
  prepare();
})();
