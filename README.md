# Atlas Deal Intelligence — Morocco M&A valuation database

A portfolio-grade prototype for a Moroccan transaction and valuation database. It is designed around source traceability, normalization, and memo-ready output.

## What is included
- Searchable transaction library with sector filters
- Derived EV / EBITDA calculations
- Valuation benchmark view
- Source-first research methodology
- Clearly labeled illustrative seed records

## Run locally
```bash
npm install
npm run dev
```

## Data policy
The shipped rows are illustrative placeholders for the interface. Before professional use, replace them with verified data from AMMC, Bourse de Casablanca, company filings, Conseil de la concurrence decisions, and other primary sources. Add a `source_url`, `source_page`, `source_date`, and `confidence` field to each production record.

## Roadmap
- CSV/Excel import and export
- PDF extraction with page citations
- Company and shareholder entity resolution
- Moroccan sector taxonomy
- Review workflow with audit trail
