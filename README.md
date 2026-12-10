# CineLoop — Beyond the Screen

A cinema CRM for a fictional cinema chain that unifies online ticket bookings, club signups and re-release votes into one customer record. It supports identity resolution, consent-qualified activation and business reporting.

- Live app: https://cineloop-puce.vercel.app/
- Business View → Overview, Customer Database, Customer 360, Identity Resolution, Data Quality, Segments and Sales & Acquisition.
- 227 active contacts; 552 unique interactions from 564 supplied rows. All records are synthetic. Reference date: 8 December 2026.

## Architecture

Static frontend hosted on Vercel, a serverless API proxy and a Supabase Edge Function accessing PostgreSQL using its internal service role. Only a publishable anon key is used in the proxy; no private key is committed. RLS protects the raw database tables. Public demo writes are limited to saved audience rule definitions.

## Reproduce

1. Run `node scripts/verify-reference.mjs --export` and `node scripts/build-import.mjs` in the repository root.
2. On a new dedicated Supabase demo project apply `supabase/schema.sql`, then `supabase/seed.sql`, `supabase/live_connection.sql`, and `supabase/activation.sql`.
3. Deploy `supabase/functions/cineloop-demo/index.ts` as an Edge Function with JWT verification enabled. Update the API proxy's project URL and publishable anon key for the new demo project.
4. Import the repository into Vercel using the Other preset and the root directory; `vercel.json` configures the static output directory.
5. Visit the deployed URL. Customer Database must show Supabase as its source. The bundled preview can be used offline; server-only audience export is disabled when the server is unavailable.

## Academic materials

See [Delivery notes](docs/DELIVERY.md) for the model, identity rules, activation plan, measurement definitions, AI log and video outline. See [Data README](DATA_README.md) for generated defects and intended matches. The SQL functions in supabase/activation.sql enforce consent and derive quality counts. Customer View and guided demo simulate customer activity separately; they do not write real purchases or send messages.
