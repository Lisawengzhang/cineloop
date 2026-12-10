# CineLoop — Beyond the Screen

CineLoop reúne compras online, altas del club y votos de reestrenos. Una ficha por persona permite saber quién compra, quién quiere volver y quién acepta recibir una comunicación.

## Comprobar y desplegar

1. Extrae el ZIP. Puedes previsualizar la web con `python -m http.server 8000 --directory public` y abrir http://localhost:8000. En Contacts debe indicar Bundled preview.
2. En un proyecto nuevo de Supabase abre SQL Editor. Ejecuta primero el contenido de `supabase/schema.sql` y luego el de `supabase/seed.sql` en otra consulta. El seed es repetible para este conjunto fijo. No se debe aplicar sobre datos de producción.
3. En GitHub crea un repositorio público y sube **el contenido de la carpeta**, con README.md y vercel.json en la raíz. No subas claves, credenciales ni archivos .env. Si tienes un historial local, publica con Git para conservarlo.
4. En Vercel importa ese repositorio. Usa el preset Other si solicita uno. Despliega. La API usa la función de lectura de Supabase y su clave pública anon. No requiere claves privadas en Vercel.
5. Abre en incógnito la URL de Vercel. Comprueba Business View → Customer Database. Debe decir Supabase, mostrar 227 contactos y abrir el ejemplo de Ana. Si dice Bundled preview, comprueba la función cineloop-demo de Supabase y el despliegue. El API solo admite lectura y expone datos ficticios.

## Pruebas y trazabilidad

Ejecuta `node scripts/verify-reference.mjs --export` y `node scripts/build-import.mjs` para regenerar el SQL a partir de los CSV. El verificador compara 552 filas distintas con `data/expected_rows.json`. Espera 236 identificadores creados, 9 absorbidos y 227 vigentes. Ana reúne tres fuentes, dos entradas y un voto. Los segmentos esperados son 8 y 7.

### Modelo en una página

- `contact` asigna un ID propio e inmutable a cada persona. Si se fusiona, `merged_into` apunta al superviviente.
- `source_club`, `source_bookings` y `source_votes` conservan la fila original. El club aporta email y móvil. La compra aporta email. El voto aporta móvil.
- `contact_source_link` asocia cada fila con un contacto y conserva el método y, si procede, el ID absorbido. Un contacto puede tener muchas filas de origen y muchas interacciones.
- `interaction` unifica fecha y tipo de actividad. `consent_event` recoge el historial de permisos. Manda el último evento válido y gana la retirada en caso de empate.
- `review_queue` conserva los conflictos y `segment` contempla las definiciones. En esta versión la interfaz conserva reglas guardadas en el navegador.
- La resolución agrupa por email exacto normalizado. Si hay nombres incompatibles para un email, separa el caso y lo señala. Aplica móvil único a filas sin email. Ante dos emails con el mismo móvil y nombre compatible conserva el ID menor. Una coincidencia de nombre y ciudad solo va a revisión. Sin datos suficientes crea una ficha aparte.

### Plan de activación

Interested Prospects reúne prospectos que votaron y tienen email utilizable y permiso vigente. Second Visit Opportunity consulta clientes contactables con una sola compra válida hace 30–36 días. El journey teórico empieza el día 30. Excluye a quien ya repitió o perdió el permiso. Reserva un 20 % como control y compara el porcentaje de segunda compra en los siguientes 30 días.

### Guion del vídeo

- 0:00–0:25. Presenta el problema del cine y las tres fuentes.
- 0:25–1:25. Abre la ficha de Ana y explica la compra, el alta y el voto.
- 1:25–2:10. Explica qué coincidencia enlaza cada fila y por qué un email compartido puede requerir revisión.
- 2:10–2:55. Abre Data Quality y explica un numerador y su denominador. Muestra una audiencia y su regla de consentimiento.

### Uso de IA

Claude preparó los CSV, la normalización, el resultado esperado y el esquema. Codex ejecutó las comprobaciones, adaptó el panel a ese conjunto y preparó la carga SQL. Un cambio comprobado fue sustituir el conjunto anterior de 201 contactos por los 227 que produce la resolución de estas fuentes. Lisa debe completar el registro con las decisiones que personalmente revise y sus propias comprobaciones.

### Alcance de esta versión

Frontend estático y API de lectura en Vercel. La guía usa Next.js como ejemplo. Los datos se guardan en Supabase al ejecutar el esquema y el seed. Los segmentos se calculan y exportan desde el cliente con permiso vigente y los guardados son locales. El esquema incluye una vista de elegibilidad en SQL, aunque el endpoint todavía no la utiliza para generar el CSV. Customer View conserva su simulación separada. No hay envío real de campañas.
