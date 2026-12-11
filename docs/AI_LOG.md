# AI Log

## AI log (working record)
Claude generated synthetic CSVs, expected results, schema and reference verifier. ChatGPT built the prototype and adapted it to the reference data. The first prototype incorrectly relied on a three-record browser dataset and then a 201-contact generated snapshot. The verifier checks the supplied fixture; the generator and expected results were both AI-assisted, so this is reproducibility evidence rather than independent validation. The first deployed API returned 502 because service_role lacked SELECT permission; the logs showed HTTP 403 from PostgREST. Explicit server-only SELECT grants corrected that while RLS stayed enabled. Acquisition channel initially appeared Unknown even when a club source contained Instagram; the earliest linked club signup was used to backfill the channel. Audience export was originally generated solely in the browser; SQL consent filtering and server revalidation replaced that. Lisa must add her own checks and explain the matching decisions.


The second audit prompted separation of live and local data, a fixed acquisition cohort, readable contact names, explicit Unknown channels, browser-scoped saved rules, and match scores. The expanded engagement dataset is deliberately separate to preserve reproducible academic metrics.

## Follow-up audit
AI-assisted changes: documented missing acquisition attribution and observed zero-conversion interpretation; explained heuristic match weights and actual holdout proportions; added raw-reference inspection where identifiable, monthly sales chart and funnel, opt-in consent, simulated session pricing, loyalty redemption and paginated demo lists. No adjustment of original source rows or academic audience counts. English is intentional to match the CRM terminology; data represents Spanish cinemas. Mobile-withheld review cases remain unresolved rather than inventing evidence.

Third audit: normalized derived contacts in the reproducible exporter, captured candidate IDs and source row IDs during identity resolution, generated seed and fallback from canonical inputs, and added hash routes and dataset selection. Raw CSV rows remain intentionally dirty as test evidence; browser review decisions are non-destructive proposals.
