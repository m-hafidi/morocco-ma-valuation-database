# Live market-data integration

## What is connected

The app uses a small Node API (`server.mjs`) to fetch the public Casablanca Bourse live-market pages:

- [Equities](https://www.casablanca-bourse.com/en/live-market/actions)
- [Indices](https://www.casablanca-bourse.com/en/live-market/indices)

The current pages embed a Drupal `drupal-settings-json` object containing the equities and index snapshots. The browser does not call the exchange directly; the local Node API fetches and normalizes the pages, avoiding a browser CORS dependency. This is a page-data feed, **not a documented public API**; the exchange can change the page format. If it does, the API returns the last successful snapshot when available and labels it stale.

## Refresh and cache

- Node API: `GET /api/market`
- Health: `GET /api/health`
- Server cache: five minutes; simultaneous requests share one refresh.
- Browser: initial fetch, five-minute refresh, and refresh when the tab becomes visible again.
- The Refresh button calls `/api/market?refresh=1` to bypass the cache and request a new source snapshot.
- Timeout: 15 seconds per upstream page.
- Default bind: `127.0.0.1` (local/private). Set `HOST=0.0.0.0` only for intentional hosting with suitable access controls.

The official market pages state that prices are delayed by at least 15 minutes. Values are informational snapshots—not an execution price, historical close series, or investment recommendation.

## Primary feed test (24 Dec 2026)

The official pages returned HTTP 200 through Node.js 24.14.0 using normal TLS verification (`--use-system-ca` for this machine's certificate store). The equities page embedded **84** securities; the indices page embedded **34** indices, including the four headline indices used by the app. The server normalization test returned 84 equities and four headline indices. Example values observed in the test: BMCI/BCI last price MAD 620, status suspended; MASI 16,184.6038. These are only a test snapshot and change over time.

No TradingView API is used. TradingView chart widgets are not a substitute for a licensed quote API, and this project does not scrape TradingView.

## Personal-use fallback tested

GitHub repo: [`elouaragli/bourse-officielle`](https://github.com/elouaragli/bourse-officielle)

The raw files were tested successfully (HTTP 200):

- [`statut.json`](https://raw.githubusercontent.com/elouaragli/bourse-officielle/main/data/officiel/statut.json)
- [`cours_officiels.csv`](https://raw.githubusercontent.com/elouaragli/bourse-officielle/main/data/officiel/cours_officiels.csv)

At test time, the mirror status reported an 84-row closing-price file for the 24 Dec 2026 session, collected at 16:00 UTC; the CSV included BMCI under symbol `BCI` at MAD 620, with status `S` (suspended) and zero trades. The app tries this daily-close mirror only if the official live pages fail. It displays an explicit personal-use fallback notice and does not store the mirror file in this repository. For local testing only, set `MARKET_FEED_MODE=github-mirror` before `npm run dev` to force the fallback; the normal default is `official`.

**License boundary:** GitHub reports no declared license for the mirror repo. The fallback is enabled for the owner's personal-use site at the user's instruction. Do not republish its data, share a hosted feed, or use it commercially unless the maintainer grants permission or a license is added. To disable the fallback, remove the `fetchGithubMirrorSnapshot()` fallback branch in `server.mjs` and keep only the official source.

## Other GitHub candidate checked

[`anaskatir/api-bourse`](https://github.com/anaskatir/api-bourse) describes a self-hosted FastAPI service with SQLite, a scheduled scraper, and a WafaBourse fallback. Its README does not provide a hosted public API endpoint, its repository has no declared license, and its described scraper target/Next.js route does not match the current Drupal live-market page inspected here. It was not used as a runtime dependency. The official page integration was tested directly instead.

## Data fields

Equities: ticker, issuer name, sector, compartment, trading status, last price, reference price, daily change, open/high/low, turnover (MAD), shares traded, transaction count, market capitalization, shares outstanding, bid/ask, and ISIN-like exchange code.

Indices: code, name, value, daily change, and YTD change (when exposed by the exchange page).

Missing market values remain `null`/blank. A suspended or untraded security can still have a displayed last price; its status and zero/blank turnover are shown so the price is not misrepresented as a current trade.
