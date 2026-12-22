import React, {useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {deals, publicComps} from './data/seed.js';
import {BarChart3, Database, Download, Search, ArrowUpRight, ShieldCheck, BookOpen, Plus, ExternalLink, Filter, Building2} from 'lucide-react';
import './styles.css';

const fmt=(n)=> (n===null||n===undefined||n==='') ? '—' : Number(n).toLocaleString('en-US');
const num=(n)=> typeof n==='number'?n:0;
const median=(arr)=>{const a=[...arr].sort((x,y)=>x-y); if(!a.length) return 0; const m=Math.floor(a.length/2); return a.length%2?a[m]:(a[m-1]+a[m])/2;};

function toCsv(rows){
  const cols=Object.keys(rows[0]||{});
  const esc=(v)=>`"${String(v??'').replaceAll('"','""')}"`;
  return [cols.join(','), ...rows.map(r=>cols.map(c=>esc(r[c])).join(','))].join('\n');
}
function download(name,text){const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8;'})); a.download=name; a.click(); URL.revokeObjectURL(a.href);}

function App(){
  const [tab,setTab]=useState('overview');
  const [q,setQ]=useState('');
  const [sector,setSector]=useState('All sectors');
  const [status,setStatus]=useState('All statuses');
  const sectors=['All sectors',...Array.from(new Set(deals.map(d=>d.sector)))];
  const statuses=['All statuses',...Array.from(new Set(deals.map(d=>d.status)))];
  const filtered=useMemo(()=>deals.filter(d=>(sector==='All sectors'||d.sector===sector)&&(status==='All statuses'||d.status===status)&&Object.values(d).join(' ').toLowerCase().includes(q.toLowerCase())),[q,sector,status]);
  const medEvEbitda = median(deals.map(d=>d.evEbitda));
  const medEv = median(deals.map(d=>d.evMADm));
  return <div className="app">
    <aside>
      <div className="brand"><div className="mark">A</div><div><strong>ATLAS</strong><span>DEAL INTELLIGENCE</span></div></div>
      <div className="workspace"><small>WORKSPACE</small><b>Morocco / M&A</b><span className="pill green">Source-tracked</span></div>
      <nav>{[['overview','Overview',BarChart3],['deals','Transactions',Database],['valuation','Valuation',ArrowUpRight],['public','Public comps',Building2],['method','Methodology',BookOpen]].map(([id,label,Icon])=><button className={tab===id?'active':''} onClick={()=>setTab(id)} key={id}><Icon size={17}/>{label}</button>)}</nav>
      <div className="side-note"><ShieldCheck size={18}/><div><b>Production rule</b><p>Every record needs a primary source, date, and reviewer. Demo rows are labeled.</p></div></div>
    </aside>
    <main>
      <header>
        <div><p className="eyebrow">MOROCCO M&A INTELLIGENCE · 2026</p><h1>{tab==='overview'?'A clearer view of Moroccan deals.':tab==='deals'?'Transaction library':tab==='valuation'?'Valuation benchmarks':tab==='public'?'Public-market comps':'Research methodology'}</h1><p className="sub">A focused workspace for screening, benchmarking, and documenting Moroccan M&A with auditable sources.</p></div>
        <button className="button dark" onClick={()=>setTab('deals')}><Plus size={16}/> Add transaction</button>
      </header>

      {tab==='overview'&&<><section className="hero"><div><p className="eyebrow gold">PRIVATE MARKETS / COMPS</p><h2>Turn fragmented disclosures into conviction.</h2><p>Build a defensible view of the market with clean comps, transparent calculations, and a provenance trail your team can audit.</p><button className="button light" onClick={()=>setTab('deals')}>Explore the library <ArrowUpRight size={16}/></button></div><div className="hero-art"><div className="orbit o1"></div><div className="orbit o2"></div><div className="hero-number">{deals.length}<small>sample records</small></div></div></section>
      <div className="stats"><Stat label="Median EV / EBITDA" value={medEvEbitda.toFixed(1)+'x'} delta="Sample dataset"/><Stat label="Median EV" value={fmt(medEv)+'m'} delta="MAD"/><Stat label="Sectors tracked" value={String(new Set(deals.map(d=>d.sector)).size).padStart(2,'0')} delta="Expandable taxonomy"/><Stat label="Public comps" value={String(publicComps.length).padStart(2,'0')} delta="Casablanca Bourse"/></div>
      <section className="grid two"><div className="panel"><div className="panel-head"><div><p className="eyebrow">LATEST ACTIVITY</p><h3>Deal library</h3></div><button className="text-btn" onClick={()=>setTab('deals')}>View all <ArrowUpRight size={14}/></button></div>{deals.slice(0,4).map(d=><DealRow d={d} key={d.id}/>)}</div><div className="panel insight"><p className="eyebrow gold">ANALYST NOTE</p><h3>The edge is not more data. It is better evidence.</h3><p>Design the database around how a live deal team works: source discovery, normalization, comparable selection, and memo-ready output.</p><div className="quote">“A useful comp is a number with a provenance trail.”</div><ul className="check"><li><span></span>Store source URL + page/date</li><li><span></span>Keep reported vs normalized EBITDA</li><li><span></span>Track confidence and reviewer</li></ul></div></section></>}

      {tab==='deals'&&<><div className="toolbar"><div className="search"><Search size={17}/><input placeholder="Search target, buyer, sector, notes..." value={q} onChange={e=>setQ(e.target.value)}/></div><select value={sector} onChange={e=>setSector(e.target.value)}>{sectors.map(s=><option key={s}>{s}</option>)}</select><select value={status} onChange={e=>setStatus(e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select><button className="button outline" onClick={()=>download('morocco-ma-deals.csv', toCsv(filtered))}><Download size={16}/> Export CSV</button></div>
      <div className="notice"><ShieldCheck size={17}/><span><b>Demo dataset.</b> Records are anonymized/sample comps for product demonstration. Replace with verified AMMC, Casablanca Bourse, company filings, or official press releases before professional use.</span></div>
      <div className="table-wrap"><table><thead><tr><th>ID</th><th>Target</th><th>Sector</th><th>Type</th><th>Year</th><th>Revenue (MADm)</th><th>EBITDA (MADm)</th><th>EV (MADm)</th><th>EV/EBITDA</th><th>EV/Revenue</th><th>Confidence</th><th>Source</th></tr></thead><tbody>{filtered.map(d=><tr key={d.id}><td className="mono">{d.id}</td><td><b>{d.target}</b><small>{d.buyer}</small></td><td>{d.sector}<small>{d.subsector}</small></td><td>{d.dealType}</td><td className="mono">{d.year}</td><td className="mono">{fmt(d.revenueMADm)}</td><td className="mono">{fmt(d.ebitdaMADm)}</td><td className="mono">{fmt(d.evMADm)}</td><td><strong>{d.evEbitda.toFixed(1)}x</strong></td><td className="mono">{d.evRevenue.toFixed(2)}x</td><td><span className={"pill "+(d.confidence==='Medium'?'amber':'muted')}>{d.confidence}</span></td><td>{d.sourceUrl? <a className="link" href={d.sourceUrl} target="_blank" rel="noreferrer">Source <ExternalLink size={12}/></a>:<span className="muted">{d.sourceName}</span>}</td></tr>)}</tbody></table></div>
      <p className="footnote">Showing {filtered.length} of {deals.length} records. CSV export includes the current filter result.</p></>}

      {tab==='valuation'&&<Valuation deals={deals}/>} 
      {tab==='public'&&<PublicComps/>}
      {tab==='method'&&<Method/>}
    </main>
  </div>;
}

function Stat({label,value,delta}){return <div className="stat"><span>{label}</span><strong>{value}</strong><small>{delta}</small></div>}
function DealRow({d}){return <div className="deal-row"><div className="avatar">{d.sector[0]}</div><div><b>{d.target}</b><small>{d.sector} · {d.year} · {d.dealType}</small></div><strong>{d.evEbitda.toFixed(1)}x</strong></div>}

function Valuation({deals}){
  const bySector = Array.from(new Set(deals.map(d=>d.sector))).map(s=>{
    const ds=deals.filter(d=>d.sector===s);
    return {sector:s, n:ds.length, evEbitda: median(ds.map(d=>d.evEbitda)), evRev: median(ds.map(d=>d.evRevenue))};
  }).sort((a,b)=>b.evEbitda-a.evEbitda);
  const max=Math.max(...bySector.map(x=>x.evEbitda),1);
  return <section>
    <div className="valuation-grid">{bySector.map(s=><div className="metric-card" key={s.sector}><span>{s.sector}</span><strong>{s.evEbitda.toFixed(1)}x</strong><small>Median EV/EBITDA · {s.n} deal(s)</small><div className="bar"><i style={{width:(s.evEbitda/max*100)+'%'}}></i></div><div className="mini">EV/Revenue {s.evRev.toFixed(2)}x</div></div>)}</div>
    <div className="panel"><div className="panel-head"><div><p className="eyebrow">NORMALIZATION RULES</p><h3>Make every multiple comparable</h3></div><Filter size={19}/></div>
      <div className="rules"><p><b>Enterprise value</b><span>Equity value + financial debt - cash + lease liabilities + minority/pension adjustments where relevant. Store the bridge.</span></p><p><b>EBITDA</b><span>Keep reported EBITDA and normalized EBITDA as separate fields; tag each adjustment (one-off, IFRS 16, owner comp, etc.).</span></p><p><b>Timing</b><span>Record LTM / NTM basis and the financial period end date. Never mix LTM and forward multiples in one median.</span></p><p><b>Currency & date</b><span>Store original currency and FX date; display MAD equivalent as a derived field only.</span></p></div>
    </div>
  </section>;
}

function PublicComps(){
  return <section className="panel">
    <div className="panel-head"><div><p className="eyebrow">PUBLIC MARKET ANCHORS</p><h3>Casablanca Bourse reference list</h3></div><a className="text-btn" href="https://www.casablanca-bourse.com/en/live-market/indices" target="_blank" rel="noreferrer">Live indices <ExternalLink size={14}/></a></div>
    <p className="sub" style={{marginBottom:16}}>Real listed names to anchor valuation work. Plug in market cap, net debt, revenue and EBITDA from filings to compute trading multiples.</p>
    <div className="table-wrap"><table><thead><tr><th>Ticker</th><th>Company</th><th>Sector</th><th>Use in analysis</th><th>Source</th></tr></thead><tbody>{publicComps.map(c=><tr key={c.ticker}><td className="mono"><b>{c.ticker}</b></td><td>{c.name}</td><td>{c.sector}</td><td className="muted">{c.note}</td><td><a className="link" href={c.source} target="_blank" rel="noreferrer">Bourse profile <ExternalLink size={12}/></a></td></tr>)}</tbody></table></div>
  </section>;
}

function Method(){return <section className="method"><div className="panel"><p className="eyebrow gold">BUILD NOTE</p><h2>Research that survives a challenge.</h2><p>Atlas is designed as a research system, not a black-box valuation oracle. Every number should be traceable.</p>
  <div className="steps">{[['01','Collect','Capture the document, issuer, date, URL, and page/section reference.'],['02','Normalize','Map financial concepts to a consistent taxonomy (EV bridge, EBITDA adjustments, period).'],['03','Validate','Human review for outliers, missing fields, and confidence level. Keep an audit trail.'],['04','Export','Generate a comp sheet or memo with citations and assumptions.']].map(x=><div className="step" key={x[0]}><span>{x[0]}</span><div><b>{x[1]}</b><p>{x[2]}</p></div></div>)}</div>
  <div className="schema"><p className="eyebrow">SUGGESTED RECORD SCHEMA</p><div className="schema-grid"><code>target / buyer / sector</code><code>deal_type / stake / status</code><code>revenue / ebitda / net_debt</code><code>ev / equity_value / multiple_basis</code><code>source_name / source_url / source_page</code><code>confidence / reviewer / notes</code></div></div>
</div></section>}

createRoot(document.getElementById('root')).render(<App/>);
