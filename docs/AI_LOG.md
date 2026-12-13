# Mi uso de IA · 13/12/2026

**Qué pedí y qué salió bien.** Pedí a Claude y ChatGPT ayuda para construir un CRM de cine y unificar club, reservas y votos. El ejemplo de Ana permite seguir tres registros hasta una persona. El verificador contrasta las filas con una referencia también asistida por IA, así que demuestra reproducibilidad y necesita contraste independiente.

**Qué salió mal y cómo se detectó.** La primera demo tenía tres registros. La API devolvió un 502 por permisos insuficientes de service_role. La exportación dependía del navegador y hubo que verificar el permiso en el servidor. Al revisar la atribución apareció Unknown cuando faltaba el canal de alta. La auditoría del calendario encontró todas las reservas en miércoles y jueves. El 13/12/2026 se regeneraron las fechas Demo con semilla fija y se comprobaron los siete días. La rotación de la clave pública antigua sigue pendiente.

**Qué aporté.** Elegí el cine y propuse votar qué película recuperar. Pedí separar la simulación del ejercicio, aporté carteles y trasladé las auditorías para revisar los resultados. Cambio que escribí o corregí personalmente en el trabajo: [LISA: completar].

**Qué entiendo ahora.** [LISA: completar].

**13/12/2026 · Ocupación Demo.** Revisé con ayuda de IA las sesiones por día. La versión revisada ya incluía lunes y martes. Se sustituyó la media simple de porcentajes por entradas totales divididas entre aforo total y se añadieron los denominadores visibles. El ranking usa los votos y las reservas de cada película por separado. Se conservaron fechas, aforos y datos académicos.
