# CineLoop — Single Source of Truth

## Business problem
Cinema customers may buy online, join a club or vote for a re-release using different identifiers. CineLoop unifies these touchpoints, finds duplicate identities and creates consent-qualified audiences for second purchases and re-release campaigns.

## Deliverables
- [Data model](DATA_MODEL.md)
- [Activation plan](ACTIVATION_PLAN.md)
- [AI log](AI_LOG.md)

## Evidence
Fixed reference date: 2026-12-08. 564 supplied rows; 12 exact duplicates; 552 distinct source rows; 236 IDs created, 9 retired, 227 current contacts. Quality SQL: 160 usable emails, 101 email consents, 38 unresolved source rows, 7 inactive for 24 months, 137 unreachable on any configured channel. Segments: 8 prospects and 7 second-visit opportunities. The source data is synthetic. Use only the demo dataset, not real customer records.

## Three-minute video outline
0:00–0:25: Business problem and three sources.
0:25–1:15: Customer 360 → Ana, one contact, three source IDs and three match reasons.
1:15–1:45: Identity Resolution and review queue, retired IDs and surviving IDs.
1:45–2:15: Data Quality → explain numerators and denominators.
2:15–2:50: Segments → Interested Prospects, Second Visit Opportunity, consent enforcement, save rule and export.
2:50–3:00: Explain the holdout and what a real campaign would measure.
