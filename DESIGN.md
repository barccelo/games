# Interfaz de Games

El catálogo y los juegos locales usan juegos/interfaz.css y juegos/interfaz.js. La aplicación de Android empaqueta esos mismos recursos. Carga la hoja al final de los estilos de la página y el script diferido antes del código del juego.

## Añadir una pantalla

- Usa las variables de color, radio y altura táctil compartidas. El botón principal conserva el verde del catálogo. Basta conserva el tablero rojo y sus superficies claras.
- Usa un SVG de GamesUI.icon o data-g-icon para cada acción. Los iconos decorativos quedan fuera de la lectura accesible. Pon un nombre accesible en los botones sin texto.
- Mantén el select con su etiqueta y sus opciones en el formulario. La interfaz abre las opciones en un diálogo y emite input y change. Si se cambia el valor mediante código, emite change.
- Usa await GamesUI.confirm(mensaje) antes de ejecutar una acción que pueda borrar una partida. Conserva una salida por cancelación y comprueba Atrás en Android.
- Los controles deben ocupar espacio en la cuadrícula o en el flujo del documento. Reserva las capas flotantes para ventanas modales. Da al contenido largo espacio para crecer.

En el marcador compartido, conserva juntos «Participantes» / «Reiniciar» en una sola fila. El título puede pasar a una fila independiente en móvil; los botones no deben apilarse.

## Revisión antes de publicar

1. Abre catálogo, juego, configuración, marcador y reglas a 320 × 568, 412 × 915, 740 × 360 y 1024 × 768. Comprueba visualmente las áreas de toque. Verifica que el ancho desplazable del documento sea igual al ancho visible.
2. Prueba nombres de 36 caracteres, tres cifras, varios participantes, texto ampliado y teclado abierto. Confirma que la selección se mantiene tras cerrar y abrir un panel.
3. En Basta prueba los dos tableros en ambas orientaciones, con pausa, varias respuestas y deshacer. En Letras cruzadas comprueba que las letras y la puntuación sigan visibles al generar otra pareja.
4. Prueba Escape, Atrás, cancelación y confirmación con un diálogo encima del marcador. Comprueba que la partida solo cambie al confirmar.
5. Verifica la web y el APK firmado. Incrementa versionCode y versionName en cada publicación y conserva el certificado de firma.

### STOP en línea
El selector de modo no altera la partida local. La pantalla de sala y sus acciones deben conservar botones juntos por filas, incluso en 320 px. El código de ocho caracteres debe verse completo. El anfitrión puede pausar, reanudar con las respuestas intactas, puntuar y cerrar una ronda. Los invitados no disponen de controles de anfitrión. Las respuestas y trazos permanecen en el dispositivo; el servicio WebSocket de STOP solo sincroniza eventos de sala y puntuaciones.
