# Data schema (production)

Use one row per transaction (or per tranche, if stakes differ materially).

## Required fields
- `id` (string, unique)
- `target` (string)
- `sector` (string)
- `dealType` (enum: majority acquisition | minority investment | growth equity | carve-out | merger | OPA | other)
- `year` (int) and/or `dealDate` (ISO date)
- `status` (announced | signed | closed | withdrawn)
- `sourceName` (string) + `sourceUrl` (string) + `sourceDate` (ISO date)
- `confidence` (low | medium | high)

## Financials (store raw + normalized)
- `revenue` / `revenueMADm` (number)
- `ebitdaReported` / `ebitdaNormalized` (number)
- `netDebt` (number) and EV bridge components
- `ev` / `equityValue` (number)
- `multipleBasis` (LTM | NTM | FY)
- `currency` and `fxRate`/`fxDate` if converted

## Evidence
- `sourcePage` or section reference
- `reviewer` and `reviewedAt`
- `notes` (assumptions, adjustments, perimeter)

## Quality rules
1. No multiple without a source.
2. No normalized EBITDA without a documented adjustment list.
3. Do not mix LTM and forward multiples in the same median.
4. Keep anonymized/sample rows clearly labeled `confidence=sample` or in a separate demo dataset.
