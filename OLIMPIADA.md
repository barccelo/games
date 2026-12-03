# Olimpiada · Games

La sección **Olimpiada** está disponible en https://barccelo.github.io/games/juegos/olimpiada.html y desde el catálogo principal de Games.

## Funciones implementadas

- Crear, alternar y gestionar varias olimpiadas.
- Estados: borrador, activa y cerrada. La olimpiada cerrada no hace consultas periódicas al servidor y puede reabrirse desde Ajustes con acceso de edición.
- Participantes individuales o equipos; los equipos permiten identificar integrantes. Los participantes con resultados se archivan en vez de eliminarse.
- Pruebas independientes para cualquiera de los 21 juegos del catálogo. Se admite repetir un juego o tener varias pruebas en curso.
- Puntajes brutos por participante, edición y confirmación de resultados, corrección y reapertura de pruebas.
- Importación asistida de marcadores de Charadas, Papelito, La clave es y herramientas que comparten ScoreCounter cuando se juegan en el **mismo navegador**. La importación se precarga por nombre y exige revisar y confirmar; no envía automáticamente puntos a la tabla.
- Resultados manuales para aplicaciones externas o partidas presenciales sin puntuación electrónica.
- Clasificación con partidas disputadas, victorias, empates, derrotas, porcentaje de victorias y puntos de torneo; ordenamiento por varios indicadores.
- Historial de acciones con información previa y posterior en las correcciones.
- Exportación JSON, clasificación CSV e importación de copias sin sobrescribir olimpiadas existentes.
- Enlace de consulta y enlace privado de edición para dispositivos diferentes.

## Puntuación

Los puntos propios de cada juego **no se suman directamente** entre juegos.

La olimpiada convierte cada resultado cerrado en puntos de torneo. Valores iniciales editables: victoria 3, empate 1, derrota 0. En pruebas con más de dos participantes, el resultado bruto más alto determina el ganador; si dos o más empatan en el primer puesto, todos esos participantes reciben puntos de empate y los demás de derrota.

Se calcula siempre a partir de las **pruebas confirmadas**, no de un acumulador manual que pueda duplicarse. Reabrir una prueba la retira provisionalmente de la clasificación; al volver a confirmar se actualiza sin duplicar puntuaciones. Si cambian las reglas de puntuación de la olimpiada, se recalculan los resultados ya cerrados.

Desempate general: puntos de torneo, victorias, porcentaje de victorias y menos derrotas. Las puntuaciones brutas de juegos diferentes no son criterios de desempate.

## Cloudflare y acceso compartido

- Worker: **games-olimpiada**, publicado en `https://games-olimpiada.mbckp-at.workers.dev`.
- D1: **games-olympiads**.
- El Worker almacena el estado y la revisión de cada competición; no utiliza la clave Gemini.
- Crear una olimpiada produce un ID no secuencial y una clave privada de edición de alta entropía. Solo se almacena el SHA-256 de la clave en D1.
- El enlace de consulta `?id=...` permite ver resultados. El enlace de edición contiene `#key=...`, fragmento que el navegador guarda localmente y elimina después de abrirlo. **Quien tenga esa URL puede modificar el evento**.
- Las escrituras incluyen revisión y solo se aceptan si coinciden. En caso de conflicto, la interfaz permite exportar los cambios locales antes de cargar la última revisión, sin sobrescribir a ciegas.
- La página consulta revisiones cada 12 segundos únicamente mientras está visible y la olimpiada no está cerrada. Se detienen las consultas al cerrar o abandonar la página.
- Si falla la red, los datos locales siguen disponibles. Los cambios pendientes se conservan y vuelven a intentar sincronizarse. En caso de conflicto se requiere intervención.
- Las competiciones no se publican en un listado abierto; quien tenga un enlace de consulta sí puede leer nombres, integrantes, puntuaciones e historial. Evita registrar datos privados.

## Flujo recomendado

1. Crear la olimpiada y establecer puntos de victoria, empate y derrota.
2. Registrar personas o equipos y sus integrantes.
3. Crear una prueba para un juego y elegir los participantes.
4. Abrir la herramienta. Si es compatible con ScoreCounter, desde el marcador se puede regresar a la olimpiada para importar las puntuaciones de esa prueba.
5. Revisar y confirmar resultados. Solo entonces suman a la clasificación.
6. Repetir con más juegos y compartir el enlace de consulta; guardar una copia JSON de respaldo.

## Limitaciones

- La sincronización no es instantánea por WebSocket: es una consulta de versiones con intervalo moderado. Dos editores pueden entrar en conflicto si intentan guardar simultáneamente; se prioriza evitar pérdidas de información.
- Los juegos alojados en otros dominios no comparten localStorage con Games: sus resultados se registran manualmente.
- Los marcadores de juego guardan un estado por juego y, cuando se abren desde una prueba de la olimpiada, un estado específico por prueba.
- No hay cuentas de usuario, auditoría de identidad verificada ni permisos detallados por persona. El historial identifica al autor como Anfitrión salvo que se añada un sistema de autenticación.
- Los datos de una olimpiada se mantienen en el servidor hasta que se implemente una política explícita de eliminación. No se incluyen adjuntos ni archivos personales.

## Archivos

- `juegos/olimpiada.html`: estructura de la interfaz.
- `juegos/olimpiada.css`: diseño móvil y escritorio.
- `juegos/olimpiada-core.js`: cálculos de clasificación y auditoría.
- `juegos/olimpiada-store.js`: persistencia local, sincronización y permisos de edición.
- `juegos/olimpiada.js`: administración de olimpiadas, participantes y pruebas.
- `juegos/marcador.js`: componente de puntuación reutilizable.
- `olimpiada-worker/worker.js`: API con D1, controles de revisión y autenticación por clave privada.
