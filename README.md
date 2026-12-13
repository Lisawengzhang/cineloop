# CineLoop · ¿A quién invitar a volver al cine?

[CRM público](https://cineloop-puce.vercel.app/#/business/Overview) · 8 de diciembre de 2026 · Datos ficticios. Interfaz en inglés con cines de Madrid, Barcelona y otras ciudades.

Una reserva identifica al comprador por email y un voto de reestreno llega sin él. El club permite conectar ambas señales. De 227 contactos activos, solo 90 tienen email utilizable y permiso. Priorizaría una segunda visita para siete compradores y un aviso de reestreno para ocho prospectos. Simulation y Compare separan los 480 perfiles comerciales de este ejercicio.

```mermaid
flowchart LR
 C[Club] --> L[Vínculo y regla]
 V[Votos] --> L
 B[Reservas] --> L
 L --> P[Contacto]
 P --> H[Historial]
 P --> A[Permiso y segmento]
```

**Identidad.** Llegan 564 filas. Tras quitar 12 duplicados exactos quedan 552.

1. Email normalizado compatible, 411 filas. Si los nombres chocan se separan.
2. Móvil sin email, 82 filas. Con varios candidatos se revisa.
3. Mismo móvil con otro email y nombres compatibles, 21 filas. Se conserva el ID menor.
4. Nombre y ciudad solo sugieren revisión. Las filas etiquetadas para revisión son 17 (15 por email, 2 por móvil).
5. Sin identificador utilizable se crea una ficha independiente, 21 filas.

Los 16 casos de revisión agrupan evidencias distintas de las etiquetas de fila. Hay 5 emails compartidos, 2 móviles ambiguos, 3 móviles con nombres incompatibles y 6 coincidencias de nombre y ciudad. La cola pública es de solo lectura. Resolverla con operadores queda fuera del alcance.

**Calidad.** Emails utilizables 160/227 · permisos 101/227 · fusiones 9/236 · filas sin resolver 38/552 · sin actividad en 24 meses 7/227 · inalcanzables 137/227. [SQL](supabase/activation.sql) · [Modelo](docs/DATA_MODEL.md) · [Activación](docs/ACTIVATION_PLAN.md) · [Indicadores](docs/KPI_DEFINITIONS.md).

Lo siguiente sería recuperar direcciones válidas para los 11 permisos sin email y ampliar la muestra antes de evaluar el efecto de los recordatorios.

## Reproduce

La interfaz estática evita añadir Next.js para cuatro vistas. El proxy de Vercel y la Edge Function separan navegador y servidor, con persistencia en Supabase. Se cubren esos objetivos funcionales de la guía con una arquitectura distinta a la propuesta.

1. Con Node 22, ejecutar `node scripts/verify-reference.mjs --export`. Este script normaliza los tres CSV, resuelve identidades y comprueba las etiquetas antes de escribir resolved.json. Ejecutar `node scripts/source-view.mjs` y `node scripts/build-import.mjs`.
2. En Supabase vacío aplicar en orden schema.sql, seed.sql, live_connection.sql, activation.sql, demo_expansion.sql y quality_history.sql desde supabase/. Repetir seed.sql con los mismos CSV. Las claves de origen y ON CONFLICT mantienen 236 contactos, 552 vínculos y 552 interacciones. La prueba cubre la misma entrada, no cambios en los CSV.
3. Desplegar cineloop-demo con verificación JWT, ajustar la URL del proxy y configurar SUPABASE_ANON_KEY en Vercel. Importar como Other con vercel.json. Comprobar Live · Supabase. Sin conexión se muestra la copia local y se bloquea la exportación sin verificación.
4. Solo Demo, ejecutar `node scripts/calendar.mjs` antes de build-import para reproducir el calendario. Los cambios de un usuario en la simulación son locales.
