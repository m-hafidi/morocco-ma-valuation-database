# Atlas Deal Intelligence
**Moroccan M&A deal intelligence & valuation research — built for analysts.**

Atlas is a lightweight, source-traceable workspace for Moroccan M&A screening and valuation research. It turns public deal announcements into a structured event log and makes gaps in disclosure visible instead of filling them with estimates.

![Overview](docs/preview-overview.png)

## Why this exists
Moroccan deal information is fragmented across exchange filings, AMMC documents, press releases, and annual reports. Analysts often rebuild the same comp sheets from scratch. Atlas provides a clean structure to:
- capture transaction evidence,
- normalize EV/EBITDA and EV/Revenue multiples,
- benchmark sectors,
- export a ready-to-use dataset.

## Product preview
| Transactions library | Live CSE market data |
|---|---|
| ![Transactions](docs/preview-deals.png) | ![Live market](docs/preview-public-comps.png) |

## What’s included (MVP)
- **Transaction library** — searchable/filterable, source-linked public deal events.
- **Valuation view** — calculates multiples only where data is disclosed; explicitly explains why bank EV/EBITDA is unavailable/not appropriate.
- **Live market tab** — pulls the exchange's current public equities/indices snapshot; shows last price, daily change, turnover, shares, market cap, sector and status. The app refreshes every five minutes and labels the exchange's 15-minute delay.
- **CSV export** — export the currently filtered dataset.
- **Add transaction form** — create records with automatic EV/EBITDA and EV/Revenue calculations.
- **Browser persistence** — user-entered transaction records persist locally in this browser only; the live-market feed is provided by the small Node API server.
- **Methodology & schema** — normalization rules and a suggested production record schema.
- **Source-first design** — fields for source name/URL, confidence, and notes.

## Data quality / honesty
The initial deal set in `src/data/seed.js` contains **four source-backed public events**: Holmarcom’s Crédit du Maroc acquisition tranches, the Crédit du Maroc public offering, and the BMCI control acquisition. Each row links to an official Holmarcom release. Values not disclosed in those sources (including total consideration and bank EV/EBITDA) are left blank—not estimated.

The **Live market** tab fetches the exchange's public page data through `/api/market`; the API caches for five minutes and the browser refreshes every five minutes. A manual refresh forces an upstream re-fetch. The exchange states that prices are delayed by at least 15 minutes. If the official pages are unavailable, the server uses the tested daily-close CSV in [`elouaragli/bourse-officielle`](https://github.com/elouaragli/bourse-officielle) as a personal-use fallback. That repo declares no license: this fallback is not for redistribution or commercial use, and no third-party data is stored in this repository.

The live quote feed includes price, daily change, turnover, traded shares, market capitalization, sector and trading status. It does **not** include the target financial statements needed for trading multiples. Listed-company multiples remain a separate next step. The live feed requires the Node API server; a static-only GitHub Pages deployment cannot fetch it.

See [`docs/sources.md`](docs/sources.md) for the deal-source ledger and [`docs/market-data.md`](docs/market-data.md) for the tested feed, fallback and usage boundaries.

## Suggested production record schema
| Field | Example | Purpose |
|---|---|---|
| `id` | `D-2024-001` | Stable internal ID |
| `target` / `buyer` | `Company A` | Parties |
| `sector` / `subsector` | `Healthcare / Clinics` | Comparable selection |
| `dealType` / `stake` / `status` | `Majority acquisition / 60% / Closed` | Deal context |
| `revenueMADm` / `ebitdaMADm` | `230 / 39` | Operating metrics |
| `netDebtMADm` / `evMADm` / `equityMADm` | `70 / 360 / 290` | EV bridge |
| `evEbitda` / `evRevenue` | `9.2x / 1.57x` | Multiples |
| `multipleBasis` | `LTM` | Comparability |
| `periodEnd` / `dealDate` | `2023-12-31 / 2024-03-15` | Timing |
| `currency` / `fxDate` | `MAD / 2024-03-15` | FX discipline |
| `sourceName` / `sourceUrl` / `sourcePage` | `AMMC filing / ... / p.12` | Audit trail |
| `confidence` / `reviewer` / `notes` | `High / analyst / ...` | QA |

See also: [`docs/data-schema.md`](docs/data-schema.md) and [`sample-data/deals.import-template.csv`](sample-data/deals.import-template.csv).

## Run locally
Requires Node.js 24+ and an internet connection for the market feed.
```bash
npm install
npm run dev
```
`npm run dev` starts the Vite UI and the market-data API. Open `http://127.0.0.1:5173`.

Production build and local server:
```bash
npm run build
npm start
```
`npm start` serves the built site and `/api/market` together at `http://127.0.0.1:4173`. The server binds to localhost by default; keep it private unless you intentionally configure hosting and access controls.

## Persistence
New transaction records are saved in browser `localStorage` on this device; seed events are read-only. There is no shared transaction database, authentication, or cloud sync. The market API caches its live snapshot in memory for five minutes and falls back to the last successful snapshot if sources fail. Do not enter confidential deal information.

## Project structure
```text
src/
  data/seed.js      # source-linked deal events
  main.jsx          # UI and five-minute browser refresh
  styles.css        # design system
server.mjs           # CSE proxy, cache, GitHub CSV fallback, production static server
vite.config.js       # dev/preview proxy to the API
docs/                # previews, schema and source notes
sample-data/         # CSV template for ingestion
```

## Roadmap (high-value next steps)
- [ ] Import/export Excel + CSV with validation
- [ ] PDF extraction with page-level citations (AMMC notes / filings)
- [ ] EV bridge & EBITDA-adjustment worksheet per deal
- [ ] Reviewer workflow (draft → verified) + audit log
- [ ] Import dated annual-report financials and compute bank-appropriate P/B and P/E benchmarks
- [ ] Add source-backed historical price series, corporate-action adjustments and quote-date alignment
- [ ] Sector taxonomies and deal-type filters (OPA, private, carve-out, growth equity)

## Disclaimer
This project is for research/product demonstration. It is **not** investment advice. The initial transaction facts are linked to official company announcements, but total consideration and operating financials are not available in those sources. Verify all facts and dates against the linked primary documents before professional use.
