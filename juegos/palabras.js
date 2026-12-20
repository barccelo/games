(() => {
  const api = "https://games-gemini.mbckp-at.workers.dev";
  const bank = {
    clave:["BRÚJULA","VENTANA","JARDÍN","GALAXIA","ESCALERA","MISTERIO","RÍO","BIBLIOTECA","TORMENTA","FARO","CASTILLO","COCINA","LINTERNA","MONTAÑA","PARAGUAS","MUSEO","TESORO","BOTELLA","CANDADO","LABERINTO"],
    alphabetics:[
      "ÁRBOL","AVIÓN","BARCO","BIBLIOTECA","CASA","CEREZA","DADO","DENTISTA",
      "ELEFANTE","ESPEJO","FARO","FIESTA","GATO","GUITARRA","HELADO","HOSPITAL",
      "IGLESIA","ISLA","JARDÍN","JIRAFA"
    ],
    papelito:[
      "Astronauta","Pingüino","Pirata","Ascensor","Volcán","Dragon","Microscopio",
      "Bailarín","Reloj","Paraguas","Camaleón","Futbolista","Castillo","Dinosaurio",
      "Superhéroe","Cámara","Helicóptero","Robot","Bombero","Tormenta"
    ],
    cancion:["Amor","Vida","Corazón","Noche","Día","Luna","Sol","Cielo","Mar","Agua",
    "Lluvia","Viento","Fuego","Sueño","Beso","Manos","Ojos","Tiempo","Mundo","Casa",
    "Calle","Camino","Baile","Música","Fiesta","Amigo","Amiga","Madre","Padre","Niño",
    "Niña","Lejos","Cerca","Triste","Feliz","Siempre","Nunca","Hoy","Mañana","Ayer",
    "Volver","Querer","Amar","Cantar","Bailar","Caminar","Perdón","Gracias","Hola","Adiós",
    "Nombre","Verdad","Mentira","Luz","Estrella","Flor","Rosa","Primavera","Verano","Invierno",
    "Otoño","Playa","Montaña","Río","Tierra","Azul","Rojo","Blanco","Negro","Verde",
    "Oro","Plata","Alma","Libertad","Esperanza","Tristeza","Alegría","Risa","Llorar","Sonrisa",
    "Destino","Historia","Recuerdo","Memoria","Abrazo","Familia","Hermano","Hermana","Paz","Calor",
    "Frío","Guitarra","Piano","Ventana","Puerta","Habitación","Ciudad","Pueblo","País",
    "Viaje","Avión","Tren","Barco","Distancia","Chocolate","Café","Azúcar","Hielo","Piel",
    "Labios","Reloj","Foto","Carta","Secreto","Silencio","Voz","Dormir","Despertar",
    "Brillar","Mirar","Escuchar","Sentir","Reír","Sonreír","Bailando","Contigo","Conmigo",
    "Juntos","Solo","Bonito","Lindo","Dulce","Boca","Besos","Amigos","Corriendo","Amanece",
    "Llorando","Navegar","Volando","Camisa","Falda","Coraje","Valiente","Nadie","Todo",
    "Nada","Quizás","Quiero","Quisiera","Puedo","Tengo","Estar","Ser","Esperar","Hablar"],
    prohibida:["Sí","No","Hola","Agua","Comida","Gracias","Noche","Hoy","Mañana",
      "Bien","Amor","Siempre","Nunca","Claro","Tal vez","Fácil","Difícil","Dinero"],
    antifaz:["Elefante","Bicicleta","Aeropuerto","Pirámide","Mariposa","Reloj",
      "Planeta","Castillo","Cocodrilo","Tortuga","Semáforo","Televisión","Sombrero"],
    dobles:["Personajes","Objetos del hogar","Alimentos","Animales","Países",
      "Deportes","Profesiones","Películas","Ciudades","Instrumentos","Frutas"],
    stop:["Frutas","Animales","Países","Objetos","Profesiones","Películas","Comidas",
      "Ciudades","Deportes","Nombres","Marcas","Colores","Verbos"]
  };

  const vocabulary=window.Vocabulario||[];
  bank.clave.push(...vocabulary);
  bank.antifaz.push(...vocabulary);
  bank.cancion.push(...["Amar","Amor","Alma","Lejos","Cielo","Sentir","Corazón","Ver","Beso","Abrazo","Destino","Estrellas","Canción","Contigo","Primavera","Libertad","Locura","Suerte","Mirada","Sonrisa","Perfume","Adiós","Voz","Paraíso","Pasión","Razón","Dolor","Fuego","Aire","Sol","Luna","Tierra","Agua","Noche","Madrugada","Rosa","Bailar","Calle","Camino","Tiempo","Mundo","Mar","Amigo","Soledad","Regreso","Lluvia","Recuerdo","Triste","Miedo","Mujer","Hombre","Olvido","Herida","Piel","Sueño","Verdad","Mentiras","Promesa","Calor","Llorar","Linda","Bella","Cara","Labios","Esquina","Letra","Palabra","Segundo","Reloj","Hoy","Ayer","Mañana","Tarde","Ilusión","Secreto","Llorando","Cantar","Caminar","Querer","Tú","Yo","Nosotros","Ellos","Nadie","Nunca","Siempre","Todavía","Quizás","Cambiar","Correr","Vivir","Morir","Volver","Esperar","Vida","Historia","Confiar","Ángel","Demonio","Princesa","Maleta","Brisa","Verano","Invierno","Navidad","Enero","Abril","Junio","Diciembre","Viernes","Domingo","Fiesta","Familia","Mamá","Papá","Hermano","Niña","Niño","Playa","Arena","Pena","Alegría","Tristeza","Risa","Milagro","Lunes","Ciudad","Pueblo","Montaña","Coche","Carretera","Barco","Tren","Avión","Volveré","Amaré","Cerca","Ojos","Baila","Canta","Bonita","Llévame","Dame","Sueños","Loco","Quedarte","Aliento","Deseo","Espalda","Puerta","Ventana","Sombra","Viento","Frío","Caliente","Azul","Rojo","Negro","Blanco","Todo","Nada","Tal","Vez","Aquí","Allí","Allá","Arriba","Abajo","Fuerte","Despacio","Lento","Ritmo","Salsa","Mambo","Guitarra","Tambor","Sonido","Silencio","Mariposa","Flores","Jardín","Luz","Amanecer","Oscura","Navegar","Reina","Rey","Flor","Besarte","Perder","Dinero","Oro","Vino","Copa","Licor","Botella","Café","Pan","Mesa","Cuerpo","Baile","Cama","Ducha","Casa","Música","Loca","Me","Encanta","Presente","Futuro","Pasado","Despedida","Día","Dulce","Amarga","Azúcar","Sal","Olas","Recordar","Perdóname","Perdón","Olvidar","Latido","Libre","Sin","Feliz","Extraño","Cintura","Pelo","Zapatos","Camisa","Pantalón","Vestido","Manos","Palmas","Palmera","Luces","Barrio","Teléfono","Mensaje","Carta","Foto","Viaje","Nuevo","Bonito","Hermosa","Besos"],...vocabulary.slice(0,285));
  bank.prohibida.push(...["Sí","No","Hola","Gracias","Perdón","Disculpa","Permiso","Bien","Mal","Claro","Seguro","Correcto","Exacto","Verdad","Mentira","Siempre","Nunca","Jamás","Ahora","Luego","Después","Temprano","Tarde","Mañana","Hoy","Ayer","Noche","Día","Semana","Año","Mes","Hora","Minuto","Segundo","Tiempo","Dinero","Casa","Carro","Familia","Amigo","Amiga","Mamá","Papá","Hermano","Hermana","Hijo","Hija","Niño","Niña","Novia","Novio","Abuelo","Abuela","Trabajo","Colegio","Escuela","Universidad","Comida","Desayuno","Cena","Almuerzo","Café","Agua","Pan","Arroz","Carne","Pollo","Leche","Queso","Fruta","Dulce","Azúcar","Sal","Hambre","Sed","Sueño","Baño","Cama","Teléfono","Mesa","Puerta","Silla","Ropa","Zapatos","Frío","Calor","Lluvia","Sol","Playa","Fiesta","Ciudad","País","Venezuela","Maracaibo","Color","Rojo","Azul","Verde","Negro","Blanco","Amarillo","Favorito","Nombre","Apellido","Edad","Cumpleaños","Regalo","Navidad","Vacaciones","Viaje","Música","Película","Canción","Juego","Equipo","Pelota","Fútbol","Béisbol","Deporte","Perro","Gato","Animal","Grande","Pequeño","Mucho","Poco","Más","Menos","Todo","Nada","Nadie","Alguien","Uno","Dos","Tres","Cuatro","Cinco","Diez","Primero","Último","Bonito","Feo","Bueno","Malo","Feliz","Triste","Rápido","Lento","Fácil","Difícil","Lejos","Cerca","Arriba","Abajo","Derecha","Izquierda","Dentro","Fuera","Aquí","Allá","También","Tampoco","Conmigo","Contigo","Yo","Tú","Nosotros","Ellos","Pero","Porque","Cuando","Cómo","Dónde","Quién","Cuál","Qué","Cuánto","Entonces","Pues","Está","Tengo","Quiero","Puedo","Gusta","Hacer","Comer","Dormir","Bailar","Cantar","Salir","Ir","Venir","Ver","Hablar","Decir","Saber","Pensar","Jugar","Ganar","Perder","Comprar","Llegar","Volver","Tomar","Llamar","Escuchar","Caminar","Correr","Estudiar","Leer","Escribir","Cocinar","Trabajar","Pagar","Esperar","Ayudar","Abrir","Cerrar","Buscar","Encontrar","Conocer","Mirar","Cambiar","Recordar","Entender","Necesitar","Dejar","Sentir","Usar","Llevar","Traer","Poner","Dar","Ser","Estar","Tener","Gente","Persona","Hombre","Mujer","Bebé","Vecino","Jefe","Profesor","Doctor","Tienda","Mercado","Centro","Hospital","Parque","Calle","Auto","Autobús","Fin","Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Enero","Diciembre","Rato","Vida","Mundo","Cielo","Mar","Tierra","Aire","Fuego","Luz","Reloj","Pregunta","Respuesta","Idea","Ejemplo","Problema","Razón","Cosa","Parte","Lugar","Internet","Foto","Mensaje","Llamada","Celular","Papas","Pizza","Helado","Chocolate","Refresco","Jugo","Sopa","Pasta","Pescado","Piscina","Cine","Avión","Partido","Número","Letra","Voz","Mano","Pie","Ojos","Boca","Cara","Cabeza","Pelo","Cuerpo","Sonrisa","Corazón","Amor","Miedo","Alegría","Dolor","Salud","Suerte","Secreto","Momento","Opinión","Palabra","Idioma","Español","Inglés"],...vocabulary.slice(0,360));
  const categories=["Animales del mar","Animales de granja","Aves","Mamíferos","Reptiles","Insectos","Mascotas","Animales de la selva","Depredadores","Animales con alas","Animales que saltan","Razas de perros","Frutas tropicales","Vegetales","Postres","Bebidas","Comida venezolana","Sabores de helado","Comidas de desayuno","Ingredientes de pizza","Dulces","Tipos de pan","Cosas de una panadería","Especias","Salsas","Comida rápida","Productos del supermercado","Comidas que se comen con las manos","Electrodomésticos","Utensilios de cocina","Cosas del baño","Muebles","Objetos del dormitorio","Objetos de oficina","Herramientas","Objetos del salón de clases","Útiles escolares","Materias del colegio","Prendas de vestir","Accesorios","Calzado","Juguetes","Objetos de vidrio","Cosas de madera","Cosas de metal","Objetos redondos","Cosas que tienen ruedas","Cosas que vuelan","Cosas que flotan","Cosas que se rompen","Cosas que se enchufan","Cosas que hacen ruido","Cosas que caben en un bolsillo","Cosas de una maleta","Cosas de playa","Cosas de una fiesta","Cosas de un hospital","Cosas de un aeropuerto","Cosas del campo","Cosas de un restaurante","Cosas de un hotel","Cosas de un parque","Cosas del gimnasio","Cosas que se coleccionan","Instrumentos musicales","Géneros musicales","Cantantes","Bandas musicales","Canciones","Bailes","Películas animadas","Series de televisión","Actores","Actrices","Personajes de cuentos","Superhéroes","Villanos","Personajes históricos","Videojuegos","Juegos de mesa","Libros","Escritores","Aplicaciones","Redes sociales","Marcas de carros","Medios de transporte","Partes de un carro","Partes del cuerpo","Emociones","Enfermedades","Hábitos","Aficiones","Acciones cotidianas","Cosas que se compran","Cosas que dan miedo","Cosas que dan sueño","Cosas que huelen bien","Cosas pegajosas","Cosas frías","Cosas calientes","Cosas que brillan","Cosas verdes","Cosas rojas","Cosas amarillas","Cosas blancas","Cosas azules","Cosas de Navidad","Cosas de cumpleaños","Nombres de mujer","Nombres de hombre","Apellidos","Apodos","Capitales","Países de América","Países de Europa","Ciudades de Venezuela","Estados de Venezuela","Ríos","Montañas","Islas","Lugares turísticos","Idiomas","Gentilicios","Plantas","Árboles","Flores","Fenómenos del clima","Elementos químicos","Minerales","Deportes de equipo","Deportes acuáticos","Deportistas","Equipos de fútbol","Peloteros","Oficios","Profesiones de la salud","Cosas de una ferretería","Cosas de un estadio","Lugares de una ciudad","Verbos en infinitivo","Adjetivos","Palabras de dos sílabas","Palabras con tilde","Cosas que se pueden abrir","Cosas que se pierden","Cosas que se pueden regalar","Objetos de papel","Productos de limpieza","Cosas que se usan en la cabeza","Cosas que se guardan en la nevera","Cosas de un jardín","Tipos de tienda","Cosas de una farmacia","Cosas que se pueden dibujar","Cosas de un taller","Cosas que usan pilas","Personajes de caricaturas","Objetos de una mochila","Cosas que se hacen en vacaciones","Comidas saladas","Productos lácteos","Alimentos crujientes","Frutos secos","Sopas","Nombres de mascotas","Aparatos electrónicos","Cosas que tienen botones","Marcas de ropa","Cosas de un concierto","Lugares para hacer ejercicio","Animales nocturnos","Animales que ponen huevos","Comidas de Navidad","Cosas que se reciclan","Objetos que tienen tapa","Juegos infantiles","Partes de una casa","Cosas que tienen números","Cosas que se derriten","Objetos que cortan","Cosas que se prestan","Cosas de un cine","Profesiones artísticas","Cosas que se pueden inflar","Medios de comunicación","Artículos deportivos","Cosas de una piscina","Cosas de un campamento","Personas famosas","Cosas que sirven para medir","Juegos de cartas","Personajes de películas","Trabajos al aire libre","Cosas que se usan para escribir","Animales que nadan","Objetos que tienen luz","Monumentos","Cosas de un barco"];
  bank.stop.push(...categories);
  bank.dobles.push(...categories);
  const mix = values => {
    const list = [...values];
    for(let i=list.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  };
  const normalize = text => String(text||"").trim();
  const unique = items => {
    const seen=new Set();
    return items.filter(item=>{
      const word=normalize(item.word);
      const key=word.toLocaleLowerCase("es");
      if(!word || seen.has(key)) return false;
      seen.add(key);
      item.word=word;
      return true;
    });
  };
  function local(mode,count) {
    const words=Mazo.deck(mode).fresh(mix(bank[mode]||[]),count);
    return words.slice(0,count).map(word=>({word,category:"",clue:""}));
  }
  async function prepare(mode,count,options={}) {
    const fallback=local(mode,count);
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),25000);
    try {
      const response=await fetch(api,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({mode,count,category:options.category||"",level:options.level||"medio",exclude:options.exclude||[]}),
        signal:controller.signal
      });
      const data=await response.json();
      if(!response.ok || !Array.isArray(data.items))throw Error("Invalid response");
      const received=unique(data.items.map(item=>({
        word:normalize(item.word),category:normalize(item.category),clue:normalize(item.clue)
      })));
      return {items:Mazo.deck(mode).fresh([...received,...fallback],count),offline:false};
    } catch {
      return {items:fallback,offline:true};
    } finally {
      clearTimeout(timeout);
    }
  }
  function alphabetics(items) {
    const letters="ABCDEFGHIJ";
    const result=[];
    for(const letter of letters) {
      const matches=items.filter(item=>item.word.normalize("NFD").replace(/[\u0300-\u036f]/g,"")[0]?.toUpperCase()===letter);
      const localMatch=(bank.alphabetics||[]).find(word=>word.normalize("NFD").replace(/[\u0300-\u036f]/g,"")[0]===letter);
      const selected=matches[0]?.word||localMatch;
      result.push({word:selected,letter});
    }
    return result;
  }
  window.GameWords={local,prepare,mix,alphabetics};
})();
