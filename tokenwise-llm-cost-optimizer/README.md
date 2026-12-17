# TokenWise — LLM Cost Optimizer prototype

A responsive, browser-based prototype for exploring LLM API cost optimization. Users can enter multiple workloads, estimate model and pricing-lever savings, and create a shareable report link. It is designed as a starting point for the Meterline take-home assignment.

## Run locally
1. Extract the ZIP file.
2. Open the folder in VS Code.
3. Open `index.html` with the VS Code Live Server extension, or open it directly in a browser.

No build step or API key is required for this prototype.

## Included
- Responsive landing page and optimizer UI
- Multiple workload lines
- Browser local-storage persistence
- Demo plain-English field extraction (rule-based, not an LLM)
- Deterministic illustrative cost estimate
- Model downgrade, caching, batch, routing and committed-capacity levers
- Results dashboard and share-link generation
- Demo lead capture stored only in browser local storage

## Important limitations before assignment submission
This ZIP is a frontend prototype, **not a complete submission-ready implementation** of the six-day assignment. It does not yet include a real LLM endpoint, schema validation, verified live pricing, benchmark-backed model tiers, Supabase/Firebase/Postgres storage, transactional email, server-side rate limiting, a daily LLM spend cap, dynamic Open Graph images, automated tests, CI, or a production deployment.

The model prices and tier placements in `app.js` are illustrative values for demonstrating the interface and calculation flow. They must be replaced with prices checked against official provider pricing pages and documented in `PRICING_SOURCES.md`. The simplified tier rules are not a quality guarantee.

## Next implementation steps
1. Replace demo catalog rates with verified official prices and cache/batch terms.
2. Add task-specific, sourced model quality tiers.
3. Add server-side LLM intake with strict schema validation and manual fallback.
4. Move lead/report storage to a real backend and send report emails.
5. Add server-side abuse protection and spend limits.
6. Add automated tests, GitHub Actions CI, deployment, screenshots and the required documentation.
