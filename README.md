# Games

Catálogo de juegos y dinámicas. Sitio estático publicado en GitHub Pages: https://barccelo.github.io/games/

## Juegos

Las aplicaciones ya publicadas se abren en sus respectivas direcciones. Las herramientas de apoyo se encuentran en `juegos/`.

- Contacto: revelación de letras.
- Charadas Pro Max: cronómetro, equipos y palabras.
- La clave es: puntuación y palabra secreta.
- Letras cruzadas y Números cruzados: pares aleatorios en pantalla.
- Alphabetics: diez palabras, dos fases de 30 segundos y sustituciones.
- Papelito: tres rondas con el mismo conjunto de palabras.
- Adivina la canción, Palabra prohibida, Antifaz, Dobles y triples y Stop rodado: pantallas y controles adaptados a cada dinámica.

El preparador de roscos tiene una pantalla de consulta por letra, independiente del juego Pasapalabras.

El catálogo reúne 26 juegos. Las tarjetas, los filtros y las reglas se construyen desde catalogo.js. Olimpiada mantiene su selector en juegos/olimpiada-core.js.

- [STOP](juegos/stop-app/index.html) incluye la interfaz íntegra de [barccelo/stop](https://github.com/barccelo/stop): categorías Normal y Alizabeth, escritura con el dedo o teclado, revisión y puntuación por rondas. Se empaqueta localmente en Android y no necesita conexión; el marcador de STOP se registra manualmente en Olimpiada. Sus partidas son locales a este navegador o aplicación y no se sincronizan con la web independiente.
- [Charadas invertidas](juegos/invertidas.html) comparte el reloj de Charadas y tiene su propio marcador, borrador y banco de 711 conceptos. El equipo da instrucciones de movimiento a quien adivina de espaldas a la pantalla.
- [MESCLA](https://play.google.com/store/apps/details?id=com.gartic.mescla) se abre desde Google Play en Android.
- [Amigos de Mierda](https://amigos-de-mierda.mbckp-at.workers.dev/) utiliza la entrada pública del juego. Los resultados de ambos juegos externos se anotan manualmente en Olimpiada.

## Desarrollo

No hay dependencias ni compilación. Los archivos HTML, CSS y JavaScript se publican desde `main`, carpeta raíz. GitHub Pages debe servir `index.html`.

## Generación de contenido

Las pantallas consumen `games-gemini` en Cloudflare. Si no hay conexión, usan listas incluidas. La clave de Google solo existe como secreto de Cloudflare; no se incorpora al sitio ni al repositorio.

El Worker está en `gemini-worker/`. Consulta su README para despliegue, límites de uso y configuración.

## Pantallas de apoyo

- **Contacto:** el Guardián escribe una palabra y puede mostrarla mientras la introduce. Durante la partida se controlan las letras reveladas, el tiempo y los contactos bloqueados.
- **Charadas Pro Max** incluye 1.428 propuestas en ocho categorías, listas propias, reloj y marcador configurable.
- **Papelito:** los participantes preparan los papelitos antes de jugar; el mismo conjunto se utiliza en las tres rondas (descripción libre, una palabra y mímica), con turnos de un minuto y puntuación acumulada.
- **Alphabetics:** 644 palabras incluidas, selección con historial para reducir repeticiones y diez casillas horizontales, inicio aleatorio o desde A, dos fases de 30 segundos, pasar, sustituir y editar las diez palabras.
- **Palabra prohibida:** modo de pantalla completa que deja la palabra y el tiempo visibles; tocar durante la presentación inicia o pausa el reloj.
- **Adivina la canción:** palabras comunes incluidas, marcador y selección manual.
- **Letras y Números cruzados:** pares aleatorios o introducidos manualmente.
- **Cóctel de Letras:** reúne las letras de tres o más personas, muestra la combinación y registra un punto para la primera respuesta válida; gana quien llega a cinco.
- **Preparar rosco:** editor por letra de las palabras y definiciones.

El contenido manual se prepara dentro de cada juego. Los generadores remotos son opcionales y tienen alternativas locales.

## Pendiente

- Charadas: marcador configurable con más equipos o participantes individuales, tomando como referencia un contador por persona/equipo con botones grandes para sumar y restar.
- Revisión visual y pruebas de interacción en móviles reales.

Las tarjetas del catálogo se abren al tocarlas. Las pantallas de juego ofrecen un acceso de configuración para el contenido y las opciones aplicables; Contacto dispone de un modo de presentación horizontal a pantalla completa.

## Marcadores y olimpiada

El [marcador independiente](https://barccelo.github.io/games/juegos/marcador.html) permite añadir equipos o personas, cambiar nombres y gestionar los puntos. Charadas y Papelito integran el mismo contador y lo actualizan con sus aciertos. Los juegos que lo necesitan pueden abrir el contador desde la cabecera. Los datos se guardan en este navegador; no se sincronizan entre dispositivos.

La gestión completa de olimpiadas, clasificación y sincronización compartida está documentada en [OLIMPIADA.md](OLIMPIADA.md) y disponible en [Olimpiada](https://barccelo.github.io/games/juegos/olimpiada.html).

## Cloudflare · Olimpiada

El Worker `games-olimpiada` usa la base de datos D1 `games-olympiads`. Su código se conserva en `olimpiada-worker/worker.js`. Los enlaces de consulta son públicos para quien conozca el ID; el enlace privado de edición concede control total y no debe publicarse. Las partidas se confirman antes de afectar la clasificación.

## Aportes privados de palabras

En Papelito, Charadas Pro Max, Charadas invertidas, Adivina la canción, Palabra prohibida, Antifaz, Dobles y triples y Stop rodado hay un interruptor **Ocultar aportes al escribir** en el formulario de contenido propio. Está desactivado por defecto. Cuando se activa, cada pulsación de Enter guarda la entrada, la sustituye visualmente por puntos y deja el campo vacío para la siguiente persona. Cada aportación dispone de un ojo que la revela durante 3 segundos y un botón para retirarla. Las entradas siguen llegando a los controles habituales de «Jugar» o «Usar mis palabras», y se guardan como borrador local al añadirlas.

En Alphabetics, el preparador de Pasapalabras y La clave es existe el interruptor equivalente para sus campos individuales: el contenido se oculta al perder el foco o avanzar con Enter y puede verse temporalmente mediante el ojo.

Este modo proporciona **ocultación visual**, no cifrado: los valores existen en el navegador para que el juego pueda utilizarlos. Contacto conserva su propia entrada secreta, ya protegida con campo de contraseña y ojo.

## Palabras sin repetir

En cada juego, los equipos comparten un historial local en el mismo navegador. Cambiar de turno, recargar o reiniciar el marcador conserva las palabras usadas. Las propuestas de IA y las listas propias pasan por el mismo filtro. Se ignoran las diferencias de mayúsculas, acentos y espacios, conservando la ñ. Se comparan palabras y frases completas, no significados.

Charadas consume cada propuesta al mostrarla, aunque se pase o se agote el tiempo. Al agotar una lista se puede añadir contenido, cambiar de categoría o reiniciar el historial con confirmación. El banco común contiene 2.397 entradas. La IA es opcional.

Papelito reutiliza el mismo conjunto durante sus tres rondas y devuelve al recipiente los papelitos pendientes. Alphabetics conserva las letras pasadas en su recorrido. En La clave es, los dos equipos compiten por la misma clave hasta que termina la ronda. Contacto avisa antes de aceptar una palabra repetida.

El historial no se sincroniza entre teléfonos. Si el navegador impide guardar datos, la protección dura mientras la página siga abierta.

## Charadas Pro Max · presentación

Al iniciar un turno se abre la palabra a pantalla completa. En Games para Android
se solicita orientación horizontal y se ocultan las barras del sistema mientras
se juega. Volumen + avanza y volumen − retrocede sin cambiar puntos. Toca la
pantalla para mostrar **Anterior**, **Acertó +1** y **Pasar**. Un acierto no se
puntúa dos veces al retroceder. Salir pausa el turno y restaura la orientación.

La inclinación es opcional: actívala en configuración o con el icono de movimiento
durante el turno. Baja la pantalla para avanzar y súbela para retroceder, volviendo
a la posición vertical entre gestos. Solo se lee el sensor durante el turno.
En la web se pueden usar las flechas del teclado y los botones táctiles; el
navegador puede reservar las teclas de volumen o no ofrecer bloqueo horizontal
y acceso a sensores.

El detector se adaptó de [Party Flutter](https://github.com/vintage/party_flutter),
Apache 2.0. Véanse `juegos/licenses/party_flutter/LICENSE` y `NOTICE`.
Pruebas: `node --test tests/charades-motion.test.cjs`.
