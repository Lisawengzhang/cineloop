# CineLoop KPI definitions

## Academic · 8 December 2026

- Valid orders count confirmed bookings only (305). Tickets sum their ticket quantities (695). Net revenue sums their amounts (€6,908.90). Cancelled and refunded orders are excluded once.
- Average order value and tickets per order divide revenue and admissions respectively by valid orders. Revenue per contact uses all active contacts. Revenue per buyer uses paying contacts. The same rules apply within each lifecycle group.
- Repeat rate counts buyers with at least two orders divided by buyers. Second purchase within 30, 60 or 90 days uses first-time buyers with that much follow-up and counts those returning within the window. Mean time to second purchase averages the gap between the first two orders among repeat buyers.
- Churn counts buyers whose last confirmed order was over 270 days ago divided by buyers. Historical recovery counts buyers with a gap over 270 days between consecutive orders divided by buyers. Neither measure proves campaign impact.
- RFM bands group recency into up to 30 days, 31–270, over 270 or never. Frequency uses 3+, 2 or 0–1 orders. Monetary value uses €100+, €30–99.99 or below €30.
- Acquisition channel comes from club sign-up. Unknown means the source did not capture it. Sales by acquisition channel group confirmed tickets by the customer's original channel, independently of the booking channel.
- Consent by channel divides contacts with permission by active contacts in that acquisition channel. Reachable contacts have both permission and a usable email (90/227). The other 137 either lack an address or have an address without permission.
- Quality uses active contacts for usable email, consent, no activity in 730 days and unreachable contacts. Merges use contacts created. Unresolved rows use loaded rows and include review labels and rows without a usable key. Monthly snapshots record observed results only.

## Demo · 480 fictional profiles

- Average order value uses booking prices divided by bookings. Admissions per order uses seats divided by bookings. Frequency is bookings per buyer (1,059/360). Churn uses the same 270-day rule. The funnel counts simulated visit events, registered profiles, buyers and repeat buyers.
- Two-year CLV estimates revenue per paying profile times two, assuming one year of observation and stable annual spending. CAC divides simulated acquisition spend by buyers. ROAS divides attributed revenue by sending cost. All costs and attributions are fictional.
- Email revenue per send divides email-attributed revenue by 579 emails. Overall revenue per send includes 300 in-app sends for 879 total. Campaign rates divide opens, clicks, purchases, unsubscribes or bounces by that campaign’s sends. In-app bounces represent failed deliveries. Opt-outs apply to one campaign. The deterministic dashboard-events.mjs generator keys events by profile, campaign and date.
- Redemption rate counts profiles with at least one voucher divided by profiles. Each voucher costs 400 points. Issued points equal outstanding balances plus redeemed points, assuming no expiry. The second redemption measure divides redeemed points by issued points. Liability sums remaining balances.
- Historical vouchers are simulated for a sample with at least four bookings and up to 80 remaining points, keeping initial issuance within 480. Tier share divides each tier by all profiles. Member covers 0–199 points, Silver 200–399 and Premiere 400+. The three interactive starter accounts are excluded.
- Demand counts votes by voter city and film genre. Films rank by votes. Conversion divides votes followed by a same-day or later booking for that profile and film by all votes in the group. All bookings also include non-voters.
- Weekday occupancy equals 100 × total tickets / total capacity of the same recorded screenings. Count each session ID, city and date combination once. Capacities are 48, 72, 96 or 120. Missing capacity is shown as a dash. On Mondays, 151 tickets across 65 sessions with 5,640 seats give 2.68%.
- The calendar uses seed 20261218 with Monday-to-Sunday weights of 8%, 10%, 13%, 14%, 18%, 22% and 15%. Bookings can predate club membership. Converted votes remain on or before the booking date. Only sessions with observed bookings are represented.
