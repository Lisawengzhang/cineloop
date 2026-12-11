# Modelo de datos CineLoop

## Modelo de datos
```mermaid
erDiagram
  CONTACT ||--o{ CONTACT_SOURCE_LINK : resolves
  CONTACT ||--o{ INTERACTION : records
  CONTACT ||--o{ CONSENT_EVENT : controls
  CONTACT_SOURCE_LINK }o--|| SOURCE_CLUB : club_reference
  CONTACT_SOURCE_LINK }o--|| SOURCE_BOOKINGS : booking_reference
  CONTACT_SOURCE_LINK }o--|| SOURCE_VOTES : vote_reference
  CONTACT ||--o{ CONTACT : merged_into
  SEGMENT {
    bigint segment_id PK
    jsonb criteria
    text browser_scope
  }
```
Las tres tablas físicas de origen son source_club, source_bookings y source_votes. El vínculo usa un par único source_name y source_row_id. Los IDs de contacto son permanentes; un ID retirado apunta al superviviente. Los casos de revisión conservan las evidencias. Las interacciones y eventos de permiso se derivan de las fuentes. Segment guarda JSON de criterios, no una audiencia congelada.

Resolución: email exacto normalizado; móvil único para filas sin email; fusión de alias compatibles; nombre y ciudad solo para revisar; contacto nuevo si no hay coincidencia. La reimportación del conjunto fijo no duplica claves. Los pesos 1, 0,9 y 0,7 son heurísticos, no probabilidades calibradas.

La tabla demo_engagement_profile almacena 480 perfiles ficticios independientes. El modelo determinista de simulación añade atributos y eventos comerciales sin participar en la resolución académica. Véase KPI_DEFINITIONS.md.
