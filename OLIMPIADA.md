# Olimpiada · Diseño de la siguiente fase

Este documento describe la futura competición multijuego. El contador de puntos de cada partida ya funciona de forma independiente y guarda sus datos localmente mediante `games-score-v1:<juego>`. No existe todavía una clasificación multijuego ni sincronización entre dispositivos.

## Concepto

Una olimpiada contiene:
- Un nombre y una identidad de evento.
- Participantes individuales o equipos con integrantes identificados.
- Varias pruebas (juegos), celebradas en cualquier orden y en paralelo.
- Resultados cerrados por partida y, cuando corresponda, por ronda.
- Una clasificación general con partidas disputadas, victorias, empates, derrotas y puntos de torneo.

## Diferencia entre puntos del juego y puntos del torneo

Una respuesta correcta en Charadas vale un punto de Charadas; La clave es otorga puntos variables; otros juegos tienen modalidades de puntuación diferentes. Los puntos brutos no deben sumarse directamente entre juegos.

La clasificación de la olimpiada debe utilizar una tabla de conversión configurable por evento, por ejemplo tres puntos por victoria, uno por empate y cero por derrota. Estas cifras son una propuesta inicial, no una regla ya acordada. El resultado bruto se conserva para desempates o auditoría.

## Modelo propuesto

`olympiad`: id, nombre, configuración de puntuación, fechas, estado (borrador/activa/cerrada).

`competitor`: id, tipo (persona/equipo), nombre, color y lista de integrantes cuando sea un equipo.

`match`: id, olympiadId, gameId, número de prueba, fecha, participantes, estado (en curso/cerrada) y criterios de victoria.

`result`: matchId, competitorId, rawScore, position, outcome, tournamentPoints, source (manual/automático) y autor de la confirmación.

Las correcciones necesitan conservar trazabilidad para no perder la clasificación anterior por error.

## Interfaz propuesta

- **Participantes**: crear personas y opcionalmente agruparlas en equipos.
- **Pruebas**: seleccionar juegos de Games y crear partidas; una misma prueba puede repetirse.
- **Partidas en curso**: mostrar quién compite, juego y estado, con enlace a la herramienta correspondiente.
- **Resultados**: importar una puntuación confirmada desde el marcador, revisarla y cerrar la partida, o introducir el resultado manualmente.
- **Clasificación**: tabla ordenable por puntos de torneo, victorias, empates, derrotas, partidos jugados y porcentaje de victorias.
- **Historial**: revisar y corregir resultados sin contar dos veces una partida.

## Sincronización posterior

El contador actual usa localStorage. Para una olimpiada compartida entre teléfonos se requiere persistencia central y actualización en tiempo real (por ejemplo, Cloudflare Workers y Durable Objects), con control de sesión y cierre para detener conexiones y consumo. No trasladar automáticamente el marcador de una partida a la clasificación hasta confirmar su resultado.

## Entregado en la primera fase

- Contador de puntos reutilizable, con tarjetas por participante, colores, suma/resta, corrección y reinicio.
- Modalidad equipos o individual, con participantes editables y sin límite fijo de dos (máximo operativo actual: 32).
- Marcador conectado al turno y los aciertos de Charadas y Papelito; disponible en las herramientas rápidas y los duelos de letras y números.
- Marcador independiente para juegos presenciales y enlaces externos.

## Pendiente antes de construir la olimpiada

Determinar puntuación de torneo, criterios de desempate, cómo se reparten los puntos cuando gana un equipo y qué partidas pueden tener más de un ganador.
