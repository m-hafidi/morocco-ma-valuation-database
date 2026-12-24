import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
const SERVE_STATIC = process.argv.includes('--serve');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || (SERVE_STATIC ? 4173 : 4175));
const CACHE_MS = 5 * 60 * 1000;
const MARKET_FEED_MODE = process.env.MARKET_FEED_MODE || 'official';
const SOURCE_STOCKS = 'https://www.casablanca-bourse.com/en/live-market/actions';
const SOURCE_INDICES = 'https://www.casablanca-bourse.com/en/live-market/indices';
const GITHUB_MIRROR_STATUS = 'https://raw.githubusercontent.com/elouaragli/bourse-officielle/main/data/officiel/statut.json';
const GITHUB_MIRROR_CSV = 'https://raw.githubusercontent.com/elouaragli/bourse-officielle/main/data/officiel/cours_officiels.csv';
const SOURCE_DELAY_MINUTES = 15;

let lastGoodSnapshot = null;
let lastFetchedAt = 0;
let inflightRefresh = null;

function parseDrupalSettings(html, sourceUrl) {
  const match = html.match(/<script[^>]*data-drupal-selector="drupal-settings-json"[^>]*>([\s\S]*?)<\/script>/i);
  if (!match) throw new Error(`Market settings were not found in the response from ${sourceUrl}`);
  const settings = JSON.parse(match[1]);
  if (!settings.live_market) throw new Error(`Market data object is missing from ${sourceUrl}`);
  return settings.live_market;
}

async function fetchMarketPage(sourceUrl) {
  const response = await fetch(sourceUrl, {
    headers: {
      accept: 'text/html,application/xhtml+xml',
      'user-agent': 'Atlas-Deal-Intelligence/0.2 (public market data; refresh every 5 min)'
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`Exchange source returned HTTP ${response.status}`);
  return parseDrupalSettings(await response.text(), sourceUrl);
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseCsv(text) {
  const input=text.replace(/^\uFEFF/,'');
  const rows=[]; let row=[]; let field=''; let quoted=false;
  for(let i=0;i<input.length;i++){
    const char=input[i];
    if(quoted){
      if(char==='"'&&input[i+1]==='"'){field+='"';i++;}
      else if(char==='"') quoted=false;
      else field+=char;
    }else if(char==='"'&&field.length===0) quoted=true;
    else if(char===','){row.push(field);field='';}
    else if(char==='\n'){row.push(field.replace(/\r$/,''));field='';if(row.some(cell=>cell!==''))rows.push(row);row=[];}
    else field+=char;
  }
  if(field!==''||row.length){row.push(field.replace(/\r$/,''));if(row.some(cell=>cell!==''))rows.push(row);}
  if(!rows.length)return [];
  const headers=rows.shift().map(value=>value.trim());
  return rows.map(values=>Object.fromEntries(headers.map((key,index)=>[key,values[index]??''])));
}

function normalizeOfficialQuotes(rawQuotes) {
  if (!Array.isArray(rawQuotes) || rawQuotes.length < 50) throw new Error('The exchange page returned an incomplete equities list.');
  return rawQuotes.map(row => ({
    symbol: String(row.symbol || '').trim(),
    name: String(row.emetteur?.en || row.emetteur?.fr || '').trim(),
    sector: String(row.secteur?.en || row.secteur?.fr || '').trim(),
    compartment: String(row.compartiment?.en || row.compartiment?.fr || '').trim(),
    status: String(row.statut?.en || row.statut?.fr || '').trim(),
    currency: 'MAD',
    lastPriceMAD: numberOrNull(row.dernierCours),
    referencePriceMAD: numberOrNull(row.reference),
    changePct: numberOrNull(row.variation),
    openMAD: numberOrNull(row.ouverture),
    highMAD: numberOrNull(row.plusHaut),
    lowMAD: numberOrNull(row.plusBas),
    turnoverMAD: numberOrNull(row.volume),
    sharesTraded: numberOrNull(row.quantite),
    transactions: numberOrNull(row.nbTransactions),
    marketCapMAD: numberOrNull(row.capitalisation),
    sharesOutstanding: numberOrNull(row.nombreTitres),
    bestBidMAD: numberOrNull(row.achat?.prix),
    bestBidQuantity: numberOrNull(row.achat?.quantite),
    bestAskMAD: numberOrNull(row.vente?.prix),
    bestAskQuantity: numberOrNull(row.vente?.quantite),
    isin: String(row.ce || '').trim()
  })).filter(row => row.symbol && row.name);
}

async function fetchOfficialSnapshot() {
  const [stockPage, indexPage] = await Promise.all([fetchMarketPage(SOURCE_STOCKS), fetchMarketPage(SOURCE_INDICES)]);
  const rawIndices = indexPage.indices?.principaux || indexPage.indices?.all || [];
  const indices = rawIndices.map(row => ({
    code: String(row.code || '').trim(),
    name: String(row.label?.en || row.label?.fr || row.code || '').trim(),
    value: numberOrNull(row.value),
    changePct: numberOrNull(row.change_pct),
    yearToDatePct: numberOrNull(row.change_ytd)
  })).filter(row => row.code);
  return {
    source: {mode:'official-page',name:'Bourse de Casablanca',stocksUrl:SOURCE_STOCKS,indicesUrl:SOURCE_INDICES,disclaimer:`The exchange page states prices are delayed by at least ${SOURCE_DELAY_MINUTES} minutes. Not an execution price or investment advice.`,quoteDelayLabel:`At least ${SOURCE_DELAY_MINUTES}-minute delayed exchange data`},
    session:stockPage.session||indexPage.session||null,
    quoteDate:stockPage.session?.timestamp?new Date(Number(stockPage.session.timestamp)*1000).toISOString().slice(0,10):null,
    stocks:normalizeOfficialQuotes(stockPage.actions),
    indices,
    fetchedAt:new Date().toISOString(),
    quoteDelayMinutes:SOURCE_DELAY_MINUTES
  };
}

async function fetchGithubMirrorSnapshot() {
  const headers={accept:'text/plain,application/json','user-agent':'Atlas-Deal-Intelligence/0.2 (personal-use market data fallback)'};
  const [statusResponse,csvResponse]=await Promise.all([
    fetch(GITHUB_MIRROR_STATUS,{headers,signal:AbortSignal.timeout(15000)}),
    fetch(GITHUB_MIRROR_CSV,{headers,signal:AbortSignal.timeout(15000)})
  ]);
  if(!statusResponse.ok||!csvResponse.ok) throw new Error('Personal-use GitHub mirror is unavailable.');
  const status=await statusResponse.json();
  if(status.ok!==true||!/^\d{4}-\d{2}-\d{2}$/.test(String(status.date_seance||''))) throw new Error('Personal-use GitHub mirror has no valid recent session.');
  const rows=parseCsv(await csvResponse.text());
  if(rows.length<50||rows.some(row=>row.date_seance!==status.date_seance)) throw new Error('Personal-use GitHub mirror snapshot is incomplete or inconsistent.');
  const asNumber=value=>numberOrNull(value);
  const quotes=rows.map(row=>({
    symbol:String(row.ticker||'').trim(),name:String(row.nom||'').trim(),sector:String(row.secteur||'').trim(),
    compartment:String(row.compartiment||'').trim(),status:String(row.statut||'').trim(),currency:'MAD',
    lastPriceMAD:asNumber(row.cours),referencePriceMAD:asNumber(row.reference),changePct:asNumber(row.variation_pct),
    openMAD:asNumber(row.ouverture),highMAD:asNumber(row.plus_haut),lowMAD:asNumber(row.plus_bas),
    turnoverMAD:asNumber(row.volume_mad),sharesTraded:asNumber(row.quantite),transactions:asNumber(row.transactions),
    marketCapMAD:asNumber(row.capitalisation),sharesOutstanding:asNumber(row.nombre_titres),
    bestBidMAD:asNumber(row.achat_prix),bestAskMAD:asNumber(row.vente_prix),isin:String(row.code_isin_ce||'').trim()
  })).filter(row=>row.symbol&&row.name);
  return {
    source:{mode:'github-daily-mirror',name:'Third-party BVC data mirror (personal use)',stocksUrl:GITHUB_MIRROR_CSV,statusUrl:GITHUB_MIRROR_STATUS,primaryUrl:SOURCE_STOCKS,disclaimer:'This is a third-party GitHub mirror of official daily closing quotes, used as a personal-use fallback only. Its repository declares no license. Do not republish its data or use commercially without permission.',quoteDelayLabel:`Daily closing snapshot for ${status.date_seance} · personal-use mirror`},
    session:{status:'closed',date:status.date_seance,labels:{closed:{en:'Session closed'}}},
    quoteDate:status.date_seance,stocks:quotes,indices:[],fetchedAt:new Date().toISOString(),quoteDelayMinutes:null,
    mirrorCollectedAt:status.collecte_utc||null
  };
}

async function fetchFreshSnapshot() {
  if(MARKET_FEED_MODE==='github-mirror') return await fetchGithubMirrorSnapshot();
  try { return await fetchOfficialSnapshot(); }
  catch (officialError) {
    console.warn(`Official Bourse page fetch failed: ${officialError.message}`);
    try {
      const fallback=await fetchGithubMirrorSnapshot();
      fallback.source.fallbackReason='Official live page is temporarily unavailable; serving the mirror snapshot.';
      return fallback;
    } catch (mirrorError) {
      console.warn(`GitHub mirror fallback failed: ${mirrorError.message}`);
      throw mirrorError;
    }
  }
}

async function getMarketSnapshot(force = false) {
  const now = Date.now();
  if (!force && lastGoodSnapshot && now - lastFetchedAt < CACHE_MS) {
    return { ...lastGoodSnapshot, cacheAgeSeconds: Math.floor((now - lastFetchedAt) / 1000), stale: false };
  }
  if (!inflightRefresh) {
    inflightRefresh = fetchFreshSnapshot().then(snapshot => {
      lastGoodSnapshot = snapshot;
      lastFetchedAt = Date.now();
      return snapshot;
    }).finally(() => { inflightRefresh = null; });
  }
  try {
    const snapshot = await inflightRefresh;
    return { ...snapshot, cacheAgeSeconds: 0, stale: false };
  } catch (error) {
    if (lastGoodSnapshot) {
      return {
        ...lastGoodSnapshot,
        cacheAgeSeconds: Math.floor((Date.now() - lastFetchedAt) / 1000),
        stale: true,
        refreshWarning: 'All configured sources failed; showing the last successful snapshot.'
      };
    }
    throw error;
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon'
};

async function serveStaticFile(response, pathname) {
  const requested = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const filePath = path.resolve(DIST, requested);
  if (!filePath.startsWith(`${DIST}${path.sep}`) && filePath !== path.join(DIST, 'index.html')) {
    response.writeHead(403); response.end('Forbidden'); return;
  }
  let fileInfo;
  try { fileInfo = await stat(filePath); } catch { fileInfo = null; }
  const finalPath = fileInfo?.isFile() ? filePath : path.join(DIST, 'index.html');
  try {
    const finalInfo = await stat(finalPath);
    response.writeHead(200, {
      'content-type': MIME[path.extname(finalPath).toLowerCase()] || 'application/octet-stream',
      'content-length': finalInfo.size,
      'cache-control': path.basename(finalPath) === 'index.html' ? 'no-cache' : 'public, max-age=3600'
    });
    createReadStream(finalPath).pipe(response);
  } catch {
    response.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Build the frontend first with npm run build.');
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
  if (request.method === 'GET' && url.pathname === '/api/health') {
    response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    response.end(JSON.stringify({ ok: true, preferredSource: MARKET_FEED_MODE, cached: Boolean(lastGoodSnapshot), fetchedAt: lastGoodSnapshot?.fetchedAt || null }));
    return;
  }
  if (request.method === 'GET' && url.pathname === '/api/market') {
    try {
      const market = await getMarketSnapshot(url.searchParams.get('refresh') === '1');
      response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      response.end(JSON.stringify(market));
    } catch (error) {
      console.error(`Market snapshot request failed: ${error.message}`);
      response.writeHead(503, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      response.end(JSON.stringify({ error: { code: 'MARKET_FEED_UNAVAILABLE', message: 'The Bourse de Casablanca source is unavailable and there is no cached snapshot yet.' } }));
    }
    return;
  }
  if (request.method === 'GET' && SERVE_STATIC) {
    await serveStaticFile(response, url.pathname);
    return;
  }
  response.writeHead(404, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Route not found.' } }));
});

server.listen(PORT, HOST, () => {
  console.log(`Atlas ${SERVE_STATIC ? 'app' : 'market API'} listening on http://${HOST}:${PORT}`);
  if (!SERVE_STATIC) console.log(`Upstream cache TTL: ${CACHE_MS / 1000}s; official quote delay: ${SOURCE_DELAY_MINUTES}m`);
});
