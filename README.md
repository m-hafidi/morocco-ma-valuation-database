# Atlas Deal Intelligence
**Moroccan M&A transaction comps & valuation benchmarks — built for analysts.**

Atlas is a lightweight, source-traceable workspace for Moroccan M&A screening and valuation. It turns scattered disclosures into a structured comp set with auditable multiples, normalization rules, and exportable data.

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
- **Transaction library** — searchable/filterable deal comps with EV/EBITDA and EV/Revenue.
- **Valuation benchmarks** — median multiples by sector (derived from the dataset).
- **Public market anchors** — real Casablanca Bourse-listed reference companies (links to live profiles).
- **CSV export** — export the currently filtered dataset.
- **Methodology & schema** — normalization rules and a suggested production record schema.
- **Source-first design** — fields for source name/URL, confidence, and notes.

## Data quality / honesty
The transaction rows shipped in `src/data/seed.js` are **anonymized sample comps** for demonstration. They are intentionally labeled and must be replaced with verified records before professional use.

Public company names/tickers in the Public comps tab are **real Casablanca Bourse instruments** with links to their exchange profiles.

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

See also: [`docs/data-schema.md`](docs/data-schema.md) and [`sample-data/deals.sample.csv`](sample-data/deals.sample.csv).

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

## Project structure
```text
src/
  data/seed.js      # sample comps + public comp anchors (replace with verified data)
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
This project is for research/product demonstration. It is **not** investment advice, and sample data is not a representation of real transactions. Always verify figures against primary sources.
