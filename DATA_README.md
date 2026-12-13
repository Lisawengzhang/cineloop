# CineLoop synthetic data

The academic reference date is 8 December 2026. Email addresses use example.test. Mobile numbers are randomly generated. The generator starts with 217 fictional people. Incomplete and conflicting identifiers leave 227 active CRM records.

| Source | Identifier | Input | Loaded |
|---|---|---:|---:|
| Club sign-ups | member_id | 145 | 141 |
| Online bookings | booking_id | 335 | 330 |
| Bring It Back votes without email | vote_id | 84 | 81 |

[Identity rules, counts and relationships](docs/DATA_MODEL.md) · [Reproduction steps](README.md#reproduce)

The importer reads club, bookings and votes in that order, sorting each by source ID. It removes exact duplicates. The synthetic defects and expected counts are in data/expected.json. The expected match pass and contact group for each row are in data/expected_rows.json. The reference script calculates derived_by_reference, so its derived metrics need an independent cross-check.

## Ana García

Club CL-0057, booking BK-0299 for two tickets and mobile-only vote VT-0067 for Interstellar resolve to contact 52. Ana belongs to Second Visit Opportunity.

## Limits

Eight people booked by email and voted by mobile without joining the club. Without a shared key each remains split across two records. Two votes with ambiguous mobiles go to review before the later merge pass. Disputed shared emails remain excluded from activation.

Run node scripts/verify-reference.mjs to compare the current CSV files against the reference. Running scripts/generate-data.mjs regenerates the CSV files and expected results, so use a separate working copy for that operation.
