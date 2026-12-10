# Datos de demostración de CineLoop (100 % ficticios)

Generados con `scripts/generate-data.mjs` (semilla fija, reproducible). Fecha de referencia: **2026-12-08** (`as_of_date`).
Todos los emails son `@example.test`. Los móviles son aleatorios: no pertenecen a nadie a propósito.

## Ficheros

| Fichero | Qué es | Líneas | Cargadas* |
|---|---|---|---|
| `source_club.csv` | Altas del club: `member_id, full_name, email, mobile, signup_channel, city, consent_status, consent_date, signed_up_on` | 145 | 141 |
| `source_bookings.csv` | Compras online: `booking_id, customer_name, email, booked_at, cinema, city, tickets, amount_eur, status` | 335 | 330 |
| `source_votes.csv` | Votos de Bring It Back, **sin email**: `vote_id, mobile, movie, preferred_cinema, city, voted_at` | 84 | 81 |
| `expected.json` | Verificación: reglas, defectos inyectados, recuentos esperados, segmentos y caso Ana | | |
| `expected_rows.json` | Resultado esperado **por fila** (pasada y grupo de contacto) | | |

\*Cargadas = líneas menos duplicados exactos (misma línea, mismo id). 564 líneas, 552 filas cargadas, 217 personas de partida.

Columnas añadidas respecto a tu modelo original: `customer_name`, `full_name`, `city` y `signed_up_on`. Hacen falta para el paso de nombre + ciudad y para la ficha.

## Reglas v1 (las que cumplen los recuentos esperados)

1. **Email exacto** → mismo contacto. Si comparten email filas con nombres distintos (email familiar), **no** se unen: un contacto por nombre, sin email guardado, y a revisión.
2. **Sin email, con móvil**: 1 candidato → se une; 0 → contacto nuevo por móvil; más de 1 → contacto propio y revisión.
3. **Mismo móvil, emails distintos**, nombres iguales (normalizados) → se fusionan en el contacto de menor `contact_id`. Nombres distintos → revisión.
4. **Mismo nombre y ciudad** sin email ni móvil en común → revisión, nunca fusión.
5. **Sin clave utilizable** → contacto propio.

Los contactos se crean recorriendo las filas por fuente (club, bookings, votes) y por id ascendente.

## Defectos inyectados (tu "ground truth")

| Defecto | Cantidad |
|---|---|
| Emails vacíos / mal formados en bookings | 8 / 6 |
| Emails vacíos / mal formados en club | 7 / 3 |
| Móviles inutilizables en club / votes | 6 / 5 |
| Teléfono escrito en el campo nombre (bookings / club) | 3 / 3 |
| Fechas de permiso inválidas (`31/02/2026`, `sin fecha`) | 4 |
| Votos con fecha `dd/mm/yyyy` (el resto, `yyyy-mm-dd`) | 6 |
| Líneas duplicadas exactas (club / bookings / votes) | 4 / 5 / 3 |
| Emails con mayúsculas o espacios | 161 |
| Móviles en formato no canónico | 211 |
| Nombres con ruido de mayúsculas, acentos o espacios | 29 |

## Resultado esperado

| Concepto | Valor |
|---|---|
| Filas por pasada | p1 email 411 · p2 móvil 82 · p3 móvil/email distinto 21 · p5 únicas 21 · en revisión por email compartido 15 · en revisión por móvil ambiguo 2 |
| Elementos en revisión | email compartido 5 · móvil ambiguo 2 · móvil con nombres incompatibles 3 · nombre + ciudad 6 |
| Contactos | 236 creados, 9 fusionados, **227 activos** |
| Segmento 1 (prospectos que votaron, con permiso y email) | 8 |
| Segmento 2 (única compra hace 30–36 días, con permiso y email) | 7, incluida Ana |

## Ana (caso de demo)

`ana.garcia@example.test`: club `CL-0057`, compra `BK-0299` (2 entradas, email con mayúsculas y espacios) y voto `VT-0067` por *Interstellar* (solo móvil). Debe aparecer como 1 contacto, 3 fuentes, 1 compra, 2 entradas, 1 voto, cliente, y dentro del segmento 2.

## Límites conocidos (son hallazgos, no errores)

- 8 personas compraron con email y votaron solo con móvil sin estar en el club: la regla no puede unirlas y quedan como 2 contactos.
- 2 votos de personas con dos emails y el mismo móvil quedan en revisión, porque el paso 2 va antes que el 3.
- Un email compartido en conflicto no se guarda en ningún contacto hasta que alguien lo revise.

## Cómo usarlo

1. `node scripts/generate-data.mjs` regenera los CSV y `expected*.json`.
2. `node scripts/verify-reference.mjs` calcula todo desde cero y compara: debe terminar con "Todas las comprobaciones pasan".
3. Tu importador en TypeScript debe dar los mismos recuentos. `expected_rows.json` te dice qué pasada debería resolver cada fila.
4. `derived_by_reference` en `expected.json` (ciclo de vida y las seis cifras de calidad) lo calcula el script de referencia, no es independiente: úsalo como punto de partida y revísalo.
