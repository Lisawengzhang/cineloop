# Modelo de identidad · 08/12/2026

```mermaid
erDiagram
 CONTACT ||--o{ CONTACT_SOURCE_LINK : vincula
 CONTACT ||--o{ INTERACTION : registra
 CONTACT ||--o{ CONSENT_EVENT : autoriza
 CONTACT o|--o{ CONTACT : merged_into
 SOURCE_CLUB o|--o| CONTACT_SOURCE_LINK : alta
 SOURCE_BOOKINGS o|--o| CONTACT_SOURCE_LINK : compra
 SOURCE_VOTES o|--o| CONTACT_SOURCE_LINK : voto
 SEGMENT {
   bigint segment_id PK
   jsonb criteria
 }
```

Cada vínculo (link_id) señala exactamente una fuente mediante el par único source_name y source_row_id. Las alternativas son excluyentes. El club usa member_id, la reserva booking_id y el voto vote_id, sin email. Hay 141 altas, 330 reservas y 81 votos tras deduplicar 564 filas. Cada interacción (interaction_id) conserva ese mismo par único.

contact_id identifica a la persona. La fusión conserva el registro absorbido con merged_into y el vínculo original con via_contact_id. Para deshacerla habría que restituir los vínculos y sus interacciones y permisos, retirar la referencia y recalcular derivados. No se ofrece esa operación en público. De 236 fichas quedan 227 activas.

consent_event (consent_id) guarda origen, fecha, canal y estado. Manda el último evento válido y en empate gana la retirada. El ciclo se calcula por compras confirmed. Sin compras es prospect, tras más de 270 días es lapsed y entre los demás una compra es customer y varias repeat. Los segmentos almacenan criterios por navegador. review_queue (review_id) conserva candidatos y filas en conflicto. La simulación vive aparte en demo_engagement_profile (profile_id).

## Decisión por fila

1. Email sin espacios exteriores y en minúsculas, sin colapsar alias. 411 filas compatibles y 15 apartadas por conflicto.
2. Sin email, móvil español normalizado. 82 filas con candidato único o alta nueva y 2 ambiguas.
3. Móvil común con emails distintos y nombres normalizados compatibles. Se reasignan 21 filas al ID menor.
4. Nombre y ciudad sin clave común solo generan revisión. Se conservan las etiquetas anteriores.
5. Sin claves se separan 21 filas. Junto a las 17 apartadas suman 38 sin resolver.

Los 16 casos son 5 emails compartidos, 2 móviles ambiguos, 3 móviles con nombres incompatibles y 6 coincidencias de nombre y ciudad. Los pesos 1, 0,9 y 0,7 indican método, sin calibración estadística.
