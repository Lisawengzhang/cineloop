# CineLoop — Single Source of Truth

## Business problem
Cinema customers may buy online, join a club or vote for a re-release using different identifiers. CineLoop unifies these touchpoints, finds duplicate identities and creates consent-qualified audiences for second purchases and re-release campaigns.

## Data model
```mermaid
erDiagram
  CONTACT ||--o{ CONTACT_SOURCE_LINK : resolves
  CONTACT ||--o{ INTERACTION : records
  CONTACT ||--o{ CONSENT_EVENT : controls
  CONTACT_SOURCE_LINK }o--|| SOURCE_RECORD : references
  CONTACT ||--o{ CONTACT : merged_into
  SEGMENT }o..o{ CONTACT : evaluated_at_runtime
```
The three physical source tables are source_club, source_bookings and source_votes. The source link uses a unique pair of source_name and source_row_id. Contact IDs are permanent; a retired ID points to its surviving ID. Review cases remain separate. Interactions and consent events are derived from the source records. Segment stores the rule JSON rather than a frozen audience.

Identity passes: exact normalized email (shared contradictory names remain in review); unique normalized mobile for rows without email; compatible alias merges; name and city review only; a new contact if no match. Re-running the fixed dataset produces the same links and does not duplicate source keys.

## Activation
- Interested Prospects: no confirmed purchases, one or more re-release votes, usable email and current permission. Offer a curated screening reminder. Outcome: first purchase.
- Second Visit Opportunity: one confirmed purchase 30–36 days before the reference date. The underlying journey activates at day 30, excludes repeat buyers and revoked or unreachable contacts, and assigns a stable ID-based holdout targeting 20%. Measure second purchases during the following 30 days for treatment and control. No messages are sent in this academic demo.
- Every live audience count, preview and export is evaluated by cineloop_audience in PostgreSQL. The CSV contains only ID and fictional email. Saved rules persist in segment.

## Evidence
Fixed reference date: 2026-12-08. 564 supplied rows; 12 exact duplicates; 552 distinct source rows; 236 IDs created, 9 retired, 227 current contacts. Quality SQL: 160 usable emails, 101 email consents, 38 unresolved source rows, 7 inactive for 24 months, 137 unreachable on any configured channel. Segments: 8 prospects and 7 second-visit opportunities. The source data is synthetic. Use only the demo dataset, not real customer records.

## AI log (working record)
Claude generated synthetic CSVs, expected results, schema and reference verifier. ChatGPT built the prototype and adapted it to the reference data. The first prototype incorrectly relied on a three-record browser dataset and then a 201-contact generated snapshot. The final dataset is validated against the independently supplied fixture. The first deployed API returned 502 because service_role lacked SELECT permission; the logs showed HTTP 403 from PostgREST. Explicit server-only SELECT grants corrected that while RLS stayed enabled. Acquisition channel initially appeared Unknown even when a club source contained Instagram; the earliest linked club signup was used to backfill the channel. Audience export was originally generated solely in the browser; SQL consent filtering and server revalidation replaced that. Lisa must add her own checks and explain the matching decisions.

## Three-minute video outline
0:00–0:25: Business problem and three sources.
0:25–1:15: Customer 360 → Ana, one contact, three source IDs and three match reasons.
1:15–1:45: Identity Resolution and review queue, retired IDs and surviving IDs.
1:45–2:15: Data Quality → explain numerators and denominators.
2:15–2:50: Segments → Interested Prospects, Second Visit Opportunity, consent enforcement, save rule and export.
2:50–3:00: Explain the holdout and what a real campaign would measure.
