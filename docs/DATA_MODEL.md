# CineLoop Data Model

## Data model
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
The three physical source tables are source_club, source_bookings and source_votes. The source link uses a unique pair of source_name and source_row_id. Contact IDs are permanent; a retired ID points to its surviving ID. Review cases remain separate. Interactions and consent events are derived from the source records. Segment stores the rule JSON rather than a frozen audience.

Identity passes: exact normalized email (shared contradictory names remain in review); unique normalized mobile for rows without email; compatible alias merges; name and city review only; a new contact if no match. Re-running the fixed dataset produces the same links and does not duplicate source keys.


The engagement demo table stores 480 separate synthetic profiles; it does not participate in the identity resolution fixture.
