# CineLoop · Who should I invite back to the cinema?

[Live CRM](https://cineloop-puce.vercel.app/#/business/Overview) · Fictional data as of 8 December 2026. I chose an English interface for a project set in Madrid, Barcelona and other Spanish cities.

A booking has an email address and a film vote has a mobile number. Club membership connects the two. Of 227 active contacts, only 90 have both a usable email and permission. I would start with seven first-time buyers and eight prospects who voted for a film. The 480 fictional profiles in Simulation are separate from the academic records.

```mermaid
flowchart LR
 C[Club] --> L[Source link and rule]
 V[Votes] --> L
 B[Bookings] --> L
 L --> P[Contact]
 P --> H[History]
 P --> A[Consent and segments]
```

## How I match people

Removing 12 exact duplicates from 564 source rows leaves 552.

1. Compatible names and matching normalised emails resolve 411 rows. Conflicting names stay separate.
2. A mobile without email accounts for 82 rows. Multiple candidates require review.
3. A shared mobile with different emails and compatible names reassigns 21 rows to the lower ID.
4. Name and city alone only trigger review. The 17 review-labelled rows include 15 shared email cases at row level and 2 ambiguous mobile rows.
5. I keep the 21 rows without usable keys separate.

The 16 review cases cover 5 shared emails, 2 ambiguous mobiles, 3 mobiles with conflicting names and 6 name and city matches. A case can involve several rows. The public queue is read-only. Operator decisions are outside this demo.

## Data quality

Usable email 160/227 · email permission 101/227 · merged contacts 9/236 · unresolved rows 38/552 · inactive for 24 months 7/227 · unreachable 137/227.

Next I would ask the 11 people with permission but no usable email to update their address when they return. I would also collect a larger sample before judging the campaign.

[Model](docs/DATA_MODEL.md) · [Activation plan](docs/ACTIVATION_PLAN.md) · [KPIs](docs/KPI_DEFINITIONS.md) · [SQL](supabase/activation.sql) · [AI log](docs/AI_LOG.md)

## Reproduce

I used static pages instead of Next.js for the four views. A Vercel proxy and a Supabase Edge Function keep server operations separate from the browser, with persistent PostgreSQL storage.

1. With Node 22, run `node scripts/verify-reference.mjs --export`. This script normalises the CSV files, resolves identities and checks each row before writing resolved.json. Run `node scripts/source-view.mjs` and `node scripts/build-import.mjs`.
2. In a fresh Supabase project, apply schema.sql, seed.sql, live_connection.sql, activation.sql, demo_expansion.sql and quality_history.sql from supabase/ in that order. Repeating the same seed preserves 236 contacts, 552 links and 552 interactions through unique keys and ON CONFLICT. This test covers identical input.
3. Deploy cineloop-demo with JWT verification. Set the project URL in the proxy and SUPABASE_ANON_KEY in Vercel. Import as Other using vercel.json. Check Live · Supabase. The bundled preview blocks exports if server verification fails.
4. For the Demo calendar only, run `node scripts/calendar.mjs` before build-import. Interactive changes in the simulation stay local.
