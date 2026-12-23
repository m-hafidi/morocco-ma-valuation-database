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
| Transactions library | Public comps |
|---|---|
| ![Transactions](docs/preview-deals.png) | ![Public comps](docs/preview-public-comps.png) |

## What’s included (MVP)
- **Transaction library** — searchable/filterable, source-linked public deal events.
- **Valuation view** — calculates multiples only where data is disclosed; explicitly explains why bank EV/EBITDA is unavailable/not appropriate.
- **Public market anchors** — real Casablanca Bourse-listed reference companies linked to the exchange equities page; prices and financials remain to be loaded.
- **CSV export** — export the currently filtered dataset.
- **Add transaction form** — create records with automatic EV/EBITDA and EV/Revenue calculations.
- **Browser persistence** — user-entered records persist in local storage on this device; no account or backend required.
- **Methodology & schema** — normalization rules and a suggested production record schema.
- **Source-first design** — fields for source name/URL, confidence, and notes.

## Data quality / honesty
The initial deal set in `src/data/seed.js` contains **four source-backed public events**: Holmarcom’s Crédit du Maroc acquisition tranches, the Crédit du Maroc public offering, and the BMCI control acquisition. Each row links to an official Holmarcom release. Values not disclosed in those sources (including total consideration and bank EV/EBITDA) are left blank—not estimated.

The Public comps tab contains real Casablanca Bourse-listed company names/tickers, linked to the exchange equities page. It does **not** yet contain current market prices or calculated trading multiples.

See [`docs/sources.md`](docs/sources.md) for the seed-source ledger and exactly which facts each announcement supports.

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
```bash
npm install
npm run dev
```
Build:
```bash
npm run build
npm run preview
```

## Persistence
This MVP saves newly entered rows in browser `localStorage` on the current device. Source-backed seed events are read-only. There is no shared database, authentication, or cloud sync yet; do not enter confidential deal information.

## Project structure
```text
src/
  data/seed.js      # source-linked deal events + listed-company universe
  main.jsx          # UI
  styles.css        # design system
docs/               # previews + schema notes
sample-data/        # CSV template for ingestion
```

## Roadmap (high-value next steps)
- [ ] Import/export Excel + CSV with validation
- [ ] PDF extraction with page-level citations (AMMC notes / filings)
- [ ] EV bridge & EBITDA-adjustment worksheet per deal
- [ ] Reviewer workflow (draft → verified) + audit log
- [ ] Listed-company trading comps (market cap, net debt, LTM EBITDA)
- [ ] Sector taxonomies and deal-type filters (OPA, private, carve-out, growth equity)

## Disclaimer
This project is for research/product demonstration. It is **not** investment advice. The initial transaction facts are linked to official company announcements, but total consideration and operating financials are not available in those sources. Verify all facts and dates against the linked primary documents before professional use.
