import React, {useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {deals, publicComps} from './data/seed.js';
import {BarChart3, Database, Download, Search, ArrowUpRight, ShieldCheck, BookOpen, Plus, ExternalLink, Filter, Building2} from 'lucide-react';
import './styles.css';

const fmt=(n)=> (n===null||n===undefined||n==='') ? '—' : Number(n).toLocaleString('en-US');
const fmtPrice=(n)=> (n===null||n===undefined||n==='') ? '—' : Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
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
  const [showAdd,setShowAdd]=useState(false);
  const [items,setItems]=useState(()=>[...deals,...JSON.parse(localStorage.getItem('atlas-custom-deals')||'[]')]);
  useEffect(()=>localStorage.setItem('atlas-custom-deals',JSON.stringify(items.filter(d=>d.custom))),[items]);
  const addDeal=(form)=>{
    const parse=value=>value===''||value===undefined?null:Number(value);
    const revenueMADm=parse(form.revenueMADm), ebitdaMADm=parse(form.ebitdaMADm), evMADm=parse(form.evMADm);
    const row={...form,id:`USR-${Date.now().toString().slice(-6)}`,year:Number(form.year)||new Date().getFullYear(),revenueMADm,ebitdaMADm,evMADm,evEbitda:evMADm!==null&&ebitdaMADm?evMADm/ebitdaMADm:null,evRevenue:evMADm!==null&&revenueMADm?evMADm/revenueMADm:null,sharePriceMAD:parse(form.sharePriceMAD),proceedsMADm:parse(form.proceedsMADm),confidence:'Unverified',status:form.status||'Announced',sourceName:form.sourceName,sourceDate:form.sourceDate,custom:true};
    setItems(current=>[row,...current]); setShowAdd(false); setTab('deals');
  };
  const sectors=['All sectors',...Array.from(new Set(items.map(d=>d.sector)))];
  const statuses=['All statuses',...Array.from(new Set(items.map(d=>d.status)))];
  const filtered=useMemo(()=>items.filter(d=>(sector==='All sectors'||d.sector===sector)&&(status==='All statuses'||d.status===status)&&Object.values(d).join(' ').toLowerCase().includes(q.toLowerCase())),[items,q,sector,status]);
  const pricedDeal=items.find(d=>typeof d.sharePriceMAD==='number');
  const proceedsDeal=items.find(d=>typeof d.proceedsMADm==='number');
  const sourcedCount=items.filter(d=>d.sourceUrl).length;
  return <div className="app">
    <aside>
      <div className="brand"><div className="mark">A</div><div><strong>ATLAS</strong><span>DEAL INTELLIGENCE</span></div></div>
      <div className="workspace"><small>WORKSPACE</small><b>Morocco / M&A</b><span className="pill green">Source-tracked</span></div>
      <nav>{[['overview','Overview',BarChart3],['deals','Transactions',Database],['valuation','Valuation',ArrowUpRight],['public','Public comps',Building2],['method','Methodology',BookOpen]].map(([id,label,Icon])=><button className={tab===id?'active':''} onClick={()=>setTab(id)} key={id}><Icon size={17}/>{label}</button>)}</nav>
      <div className="side-note"><ShieldCheck size={18}/><div><b>Production rule</b><p>Every record needs a source, date, and reviewer. Undisclosed deal metrics stay blank.</p></div></div>
    </aside>
    <main>
      <header>
        <div><p className="eyebrow">MOROCCO M&A INTELLIGENCE · 2026</p><h1>{tab==='overview'?'A clearer view of Moroccan deals.':tab==='deals'?'Transaction library':tab==='valuation'?'Valuation benchmarks':tab==='public'?'Public-market comps':'Research methodology'}</h1><p className="sub">A focused workspace for screening, benchmarking, and documenting Moroccan M&A with auditable sources.</p></div>
        <button className="button dark" onClick={()=>setShowAdd(true)}><Plus size={16}/> Add transaction</button>
      </header>

      {tab==='overview'&&<><section className="hero"><div><p className="eyebrow gold">PRIVATE MARKETS / COMPS</p><h2>Turn fragmented disclosures into conviction.</h2><p>Build a defensible view of the market with clean comps, transparent calculations, and a provenance trail your team can audit.</p><button className="button light" onClick={()=>setTab('deals')}>Explore the library <ArrowUpRight size={16}/></button></div><div className="hero-art"><div className="orbit o1"></div><div className="orbit o2"></div><div className="hero-number">{items.length}<small>tracked records</small></div></div></section>
      <div className="stats"><Stat label="Source-linked events" value={sourcedCount} delta={`${items.length} total records · review sources`}/><Stat label="BMCI block price" value={pricedDeal?`MAD ${fmtPrice(pricedDeal.sharePriceMAD)}`:'—'} delta="Per share · control premium included"/><Stat label="Crédit du Maroc OPV proceeds" value={proceedsDeal?`MAD ${(proceedsDeal.proceedsMADm/1000).toFixed(2)}bn`:'—'} delta="Public offering proceeds · 2024"/><Stat label="Source coverage" value={`${sourcedCount}/${items.length}`} delta="Linked to source documents"/></div>
      <section className="grid two"><div className="panel"><div className="panel-head"><div><p className="eyebrow">LATEST ACTIVITY</p><h3>Deal library</h3></div><button className="text-btn" onClick={()=>setTab('deals')}>View all <ArrowUpRight size={14}/></button></div>{items.slice(0,4).map(d=><DealRow d={d} key={d.id}/>)}</div><div className="panel insight"><p className="eyebrow gold">ANALYST NOTE</p><h3>The edge is not more data. It is better evidence.</h3><p>Design the database around how a live deal team works: source discovery, normalization, comparable selection, and memo-ready output.</p><div className="quote">“A useful comp is a number with a provenance trail.”</div><ul className="check"><li><span></span>Store source URL + page/date</li><li><span></span>Keep reported vs normalized EBITDA</li><li><span></span>Track confidence and reviewer</li></ul></div></section></>}

      {tab==='deals'&&<><div className="toolbar"><div className="search"><Search size={17}/><input placeholder="Search target, buyer, sector, notes..." value={q} onChange={e=>setQ(e.target.value)}/></div><select value={sector} onChange={e=>setSector(e.target.value)}>{sectors.map(s=><option key={s}>{s}</option>)}</select><select value={status} onChange={e=>setStatus(e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select><button className="button outline" onClick={()=>download('morocco-ma-deals.csv', toCsv(filtered))}><Download size={16}/> Export CSV</button></div>
      <div className="notice"><ShieldCheck size={17}/><span><b>Source-backed public events; no invented multiples.</b> Linked company releases support the disclosed stakes, dates, share price, and OPV proceeds. Undisclosed EV, EBITDA, and consideration fields remain blank. These are bank transactions; use bank-specific valuation metrics rather than EV/EBITDA.</span></div>
      <div className="table-wrap"><table><thead><tr><th>ID</th><th>Target</th><th>Sector</th><th>Type</th><th>Year</th><th>Stake</th><th>Revenue (MADm)</th><th>EBITDA (MADm)</th><th>EV (MADm)</th><th>EV/EBITDA</th><th>EV/Revenue</th><th>Price / share</th><th>Proceeds (MADm)</th><th>Confidence</th><th>Source</th></tr></thead><tbody>{filtered.map(d=><tr key={d.id}><td className="mono">{d.id}</td><td><b>{d.target}</b><small>{d.buyer}</small></td><td>{d.sector}<small>{d.subsector}</small></td><td>{d.dealType}</td><td className="mono">{d.year}</td><td>{d.stake||'—'}</td><td className="mono">{fmt(d.revenueMADm)}</td><td className="mono">{fmt(d.ebitdaMADm)}</td><td className="mono">{fmt(d.evMADm)}</td><td className="mono">{typeof d.evEbitda==='number'?`${d.evEbitda.toFixed(1)}x`:'—'}</td><td className="mono">{typeof d.evRevenue==='number'?`${d.evRevenue.toFixed(2)}x`:'—'}</td><td className="mono">{d.sharePriceMAD?`MAD ${fmtPrice(d.sharePriceMAD)}`:'—'}</td><td className="mono">{fmt(d.proceedsMADm)}</td><td><span className={"pill "+(d.confidence==='High'?'green':d.confidence==='Medium'?'amber':'muted')}>{d.confidence}</span></td><td>{d.sourceUrl? <a className="link" href={d.sourceUrl} target="_blank" rel="noreferrer">Official source <ExternalLink size={12}/></a>:<span className="muted">{d.sourceName}</span>}<small>{d.sourceDate}</small></td></tr>)}</tbody></table></div>
      <p className="footnote">Showing {filtered.length} of {items.length} records. CSV export includes the current filter result.</p></>}

      {tab==='valuation'&&<Valuation deals={items}/>} 
      {tab==='public'&&<PublicComps/>}
      {tab==='method'&&<Method/>}
      {showAdd&&<DealForm onClose={()=>setShowAdd(false)} onSave={addDeal}/>}
    </main>
  </div>;
}

function DealForm({onClose,onSave}){
  const submit=(e)=>{e.preventDefault(); const data=Object.fromEntries(new FormData(e.currentTarget).entries()); onSave(data);};
  return <div className="modal-backdrop" onClick={onClose}><form className="modal" onSubmit={submit} onClick={e=>e.stopPropagation()}><button type="button" className="close" onClick={onClose}>×</button><p className="eyebrow gold">NEW RECORD</p><h2>Add a sourced deal event</h2><p className="sub">Valuation metrics are optional. Undisclosed fields stay blank; multiples calculate only when valid inputs are provided. Source name, date, and URL are required. Saved in this browser only.</p><div className="form-grid"><label>Target name<input name="target" required placeholder="Company name"/></label><label>Sector<input name="sector" required placeholder="e.g. Banking"/></label><label>Deal type<select name="dealType"><option>Majority acquisition</option><option>Residual stake acquisition</option><option>Minority investment</option><option>Growth equity</option><option>Carve-out</option><option>Public offering / sell-down</option><option>Merger</option><option>OPA</option></select></label><label>Year<input name="year" type="number" min="1990" max="2100" defaultValue={new Date().getFullYear()}/></label><label>Status<select name="status"><option>Announced</option><option>Signed</option><option>Closed</option><option>Completed</option><option>Withdrawn</option></select></label><label>Stake acquired / offered<input name="stake" placeholder="e.g. 67%"/></label><label>Buyer / investor<input name="buyer" placeholder="Optional"/></label><label>Seller<input name="seller" placeholder="Optional"/></label><label>Price per share (MAD)<input name="sharePriceMAD" type="number" min="0" step="any"/></label><label>Proceeds / disclosed equity value (MADm)<input name="proceedsMADm" type="number" min="0" step="any"/></label><label>Revenue (MADm) — optional<input name="revenueMADm" type="number" min="0" step="any"/></label><label>EBITDA (MADm) — optional<input name="ebitdaMADm" type="number" min="0" step="any"/></label><label>Enterprise value (MADm) — optional<input name="evMADm" type="number" min="0" step="any"/></label><label>Source name<input name="sourceName" required placeholder="Official press release / AMMC notice"/></label><label>Source date<input name="sourceDate" type="month" required/></label><label className="wide">Source URL<input name="sourceUrl" type="url" required placeholder="https://…"/></label></div><div className="modal-actions"><button className="button dark" type="submit">Save sourced event</button><button className="button outline" type="button" onClick={onClose}>Cancel</button></div></form></div>;
}
function Stat({label,value,delta}){return <div className="stat"><span>{label}</span><strong>{value}</strong><small>{delta}</small></div>}
function DealRow({d}){const marker=typeof d.evEbitda==='number'?`${d.evEbitda.toFixed(1)}x`:d.sharePriceMAD?`MAD ${fmtPrice(d.sharePriceMAD)}/sh`:d.proceedsMADm?`MAD ${(d.proceedsMADm/1000).toFixed(2)}bn`:d.stake;return <div className="deal-row"><div className="avatar">{d.sector[0]}</div><div><b>{d.target}</b><small>{d.sector} · {d.year} · {d.dealType}</small></div><strong>{marker}</strong></div>}

function Valuation({deals}){
  const bySector = Array.from(new Set(deals.map(d=>d.sector))).map(sector=>{
    const ds=deals.filter(d=>d.sector===sector);
    const evEbitda=ds.map(d=>d.evEbitda).filter(v=>typeof v==='number'&&Number.isFinite(v));
    const evRev=ds.map(d=>d.evRevenue).filter(v=>typeof v==='number'&&Number.isFinite(v));
    return {sector,n:ds.length,evEbitda:evEbitda.length?median(evEbitda):null,evRev:evRev.length?median(evRev):null};
  });
  const max=Math.max(...bySector.map(x=>x.evEbitda||0),1);
  const hasMultiples=bySector.some(x=>x.evEbitda!==null);
  return <section>
    {!hasMultiples&&<div className="notice"><ShieldCheck size={17}/><span><b>No deal EV/EBITDA disclosed in the current source-backed set.</b> These initial records are banking transactions; use bank-specific P/B and P/E benchmarks from dated financial filings. The app leaves undisclosed valuation metrics blank instead of fabricating them.</span></div>}
    <div className="valuation-grid">{bySector.map(s=><div className="metric-card" key={s.sector}><span>{s.sector}</span><strong>{s.evEbitda===null?'N/A':`${s.evEbitda.toFixed(1)}x`}</strong><small>{s.evEbitda===null?'No disclosed EV/EBITDA':`Median EV/EBITDA · ${s.n} deal(s)`}</small>{s.evEbitda!==null&&<><div className="bar"><i style={{width:(s.evEbitda/max*100)+'%'}}></i></div><div className="mini">EV/Revenue {s.evRev===null?'N/A':`${s.evRev.toFixed(2)}x`}</div></>}</div>)}</div>
    <div className="panel"><div className="panel-head"><div><p className="eyebrow">NORMALIZATION RULES</p><h3>Use the right valuation lens</h3></div><Filter size={19}/></div>
      <div className="rules"><p><b>Banks</b><span>Prioritize P/B, P/E, RoTE, CET1, NPL ratios and cost of risk. EV/EBITDA is generally not the right primary benchmark for banks.</span></p><p><b>EV bridge</b><span>For non-financial targets: equity value + financial debt - cash + leases + minority/pension adjustments where relevant. Store the bridge and source.</span></p><p><b>EBITDA</b><span>Keep reported and normalized EBITDA as separate fields; tag every adjustment. Never back-solve an undisclosed deal multiple.</span></p><p><b>Timing & FX</b><span>Record LTM/NTM basis, period end, original currency and FX date. Never mix periods or currencies silently.</span></p></div>
    </div>
  </section>;
}

function PublicComps(){
  return <section className="panel">
    <div className="panel-head"><div><p className="eyebrow">PUBLIC MARKET ANCHORS</p><h3>Casablanca Bourse reference list</h3></div><a className="text-btn" href="https://www.casablanca-bourse.com/en/live-market/indices" target="_blank" rel="noreferrer">Live indices <ExternalLink size={14}/></a></div>
    <p className="sub" style={{marginBottom:16}}>Real listed names to anchor valuation work. Plug in market cap, net debt, revenue and EBITDA from filings to compute trading multiples.</p>
    <div className="table-wrap"><table><thead><tr><th>Ticker</th><th>Company</th><th>Sector</th><th>Use in analysis</th><th>Source</th></tr></thead><tbody>{publicComps.map(c=><tr key={c.ticker}><td className="mono"><b>{c.ticker}</b></td><td>{c.name}</td><td>{c.sector}</td><td className="muted">{c.note}</td><td><a className="link" href={c.source} target="_blank" rel="noreferrer">Browse equities <ExternalLink size={12}/></a></td></tr>)}</tbody></table></div>
  </section>;
}

function Method(){return <section className="method"><div className="panel"><p className="eyebrow gold">BUILD NOTE</p><h2>Research that survives a challenge.</h2><p>Atlas is designed as a research system, not a black-box valuation oracle. Every number should be traceable.</p>
  <div className="steps">{[['01','Collect','Capture the document, issuer, date, URL, and page/section reference.'],['02','Normalize','Map financial concepts to a consistent taxonomy (EV bridge, EBITDA adjustments, period).'],['03','Validate','Human review for outliers, missing fields, and confidence level. Keep an audit trail.'],['04','Export','Generate a comp sheet or memo with citations and assumptions.']].map(x=><div className="step" key={x[0]}><span>{x[0]}</span><div><b>{x[1]}</b><p>{x[2]}</p></div></div>)}</div>
  <div className="schema"><p className="eyebrow">SUGGESTED RECORD SCHEMA</p><div className="schema-grid"><code>target / buyer / sector</code><code>deal_type / stake / status</code><code>revenue / ebitda / net_debt</code><code>ev / equity_value / multiple_basis</code><code>source_name / source_url / source_page</code><code>confidence / reviewer / notes</code></div></div>
</div></section>}

createRoot(document.getElementById('root')).render(<App/>);
