// Shared money helpers for the tool pages. Ontario, rates in effect from 2027 (2026 indexed brackets).
// Approximate: no AMT, no pension/age credits, basic personal amount only.
const T = {
  fed: [[58523,.14],[117045,.205],[181440,.26],[258482,.29],[Infinity,.33]], fedBPA: 16452,
  on: [[53891,.0505],[107785,.0915],[150000,.1116],[220000,.1216],[Infinity,.1316]], onBPA: 12989,
  sur1: [5818,.20], sur2: [7446,.36],
  grossUp: 1.15, fedDTC: .090301, onDTC: .019863,   // non-eligible dividends
  sbd: .112, gen: .265, sbLimit: 500000,             // Ontario CCPC combined rates from 2027
  ympe: 74600, yampe: 85000, cppBase: .119, cpp2: .08, cppExempt: 3500,
  rrspMax: 33810, tfsa: 7000
};
function brackets(inc, b){ let t=0, lo=0; for(const [hi,r] of b){ if(inc>lo) t+=(Math.min(inc,hi)-lo)*r; lo=hi; } return t; }
function healthPremium(i){ return i<=20000?0: i<=36000?Math.min(300,(i-20000)*.06): i<=48000?Math.min(450,300+(i-36000)*.06): i<=72000?Math.min(600,450+(i-48000)*.25): i<=200000?Math.min(750,600+(i-72000)*.25): Math.min(900,750+(i-200000)*.25); }
// tax on ordinary income `inc` plus non-eligible dividends `div`; extraCredit is base amount for lowest-rate credits (e.g. CPP)
function personalTax(inc, div=0, extraCredit=0){
  const g = div*T.grossUp, ti = Math.max(0, inc+g);
  const bpa = T.fedBPA - 1623*Math.min(1,Math.max(0,(ti-181440)/(258482-181440)));   // federal BPA falls to $14,829 between $181,440 and $258,482
  let fed = Math.max(0, brackets(ti,T.fed) - (bpa+extraCredit)*T.fed[0][1]) - g*T.fedDTC;
  let onb = Math.max(0, brackets(ti,T.on) - (T.onBPA+extraCredit)*T.on[0][1]);
  const sur = Math.max(0,onb-T.sur1[0])*T.sur1[1] + Math.max(0,onb-T.sur2[0])*T.sur2[1];
  let on = Math.max(0, onb + sur - g*T.onDTC);
  on = Math.max(0, on - Math.max(0, 2*300 - on));   // Ontario tax reduction (basic amount ~$300 in 2026)
  return Math.max(0,fed) + on + healthPremium(ti);
}
// 2026 personal and corporate parameters for every province and territory. Brackets are [from, rate].
// (Ontario pages that predate this use T above, with the 2027 Ontario dividend credit.)
// Sources: CRA 2026 rates and T4127 (Jan 2027 ed., tables 8.22-8.23), KPMG 2026 personal tables and Tax Facts 2026-27,
// EY 2026 tax rate tables (June 15, 2026), PEI Income Tax Act. Checked against each province's published top rates.
// don: credit rate on the first $200 (lo), above $200 (hi), and the higher rate on gifts matching income above topAt.
// dne: dividend tax credit on grossed-up non-eligible dividends. sbd, gen: provincial small business and general corporate rates
// for a calendar-2026 corporation (Ontario 3.2% to June 30 then 2.2% = 2.7%; Quebec 3.2% for years starting before April 30, 2026,
// and only with 5,500 paid hours). lim: provincial small business limit. sur: Ontario surtax on basic tax before the dividend credit.
const FEDDON={lo:.14,hi:.29,top:.33,topAt:258482};
const PROV={
  BC:{b:[[0,.056],[50363,.077],[100728,.105],[115648,.1229],[140430,.147],[190405,.168],[265545,.205]],bpa:13216,cr:.056,don:{lo:.056,hi:.168,top:.205,topAt:265545},dne:.0196,sbd:.02,gen:.12},
  AB:{b:[[0,.08],[61200,.10],[154259,.12],[185111,.13],[246813,.14],[370220,.15]],bpa:22769,cr:.08,don:{lo:.60,hi:.21},dne:.0218,sbd:.02,gen:.08},
  SK:{b:[[0,.105],[54532,.125],[155805,.145]],bpa:20381,cr:.105,don:{lo:.105,hi:.145},dne:.0252,sbd:.01,gen:.12,lim:600000},
  ON:{b:[[0,.0505],[53891,.0915],[107785,.1116],[150000,.1216],[220000,.1316]],bpa:12989,cr:.0505,don:{lo:.0505,hi:.1116},dne:.029863,sbd:.027,gen:.115,sur:[[5818,.20],[7446,.36]],on:1},
  MB:{b:[[0,.108],[47000,.1275],[100000,.174]],bpa:15780,claw:[200000,400000,0],cr:.108,don:{lo:.108,hi:.174},dne:.0078,sbd:0,gen:.12},
  QC:{b:[[0,.14],[54345,.19],[108680,.24],[132245,.2575]],bpa:18952,cr:.14,don:{lo:.20,hi:.24,top:.2575,topAt:132245},dne:.0342,sbd:.032,gen:.115,qc:1},
  NB:{b:[[0,.094],[52333,.14],[104666,.16],[193861,.195]],bpa:13664,cr:.094,don:{lo:.094,hi:.1795},dne:.0275,sbd:.025,gen:.14},
  NS:{b:[[0,.0879],[30995,.1495],[61991,.1667],[97417,.175],[157124,.21]],bpa:11932,cr:.0879,don:{lo:.0879,hi:.21},dne:.015,sbd:.015,gen:.14,lim:700000},
  PE:{b:[[0,.095],[33928,.1347],[65820,.166],[106890,.1762],[142520,.19],[200000,.20]],bpa:15000,cr:.095,don:{lo:.095,hi:.20},dne:.013043,sbd:.01,gen:.15,lim:600000},
  NL:{b:[[0,.087],[44678,.145],[89354,.158],[159528,.178],[223340,.198],[285319,.208],[570638,.213],[1141275,.218]],bpa:13094,cr:.087,don:{lo:.087,hi:.218},dne:.032,sbd:.02,gen:.15},
  YT:{b:[[0,.064],[58523,.09],[117045,.109],[181440,.128],[500000,.15]],bpa:16452,claw:[181440,258482,14829],cr:.064,don:{lo:.064,hi:.128},dne:.0067,sbd:0,gen:.12},
  NT:{b:[[0,.059],[53003,.086],[106009,.122],[172346,.1405]],bpa:18198,cr:.059,don:{lo:.059,hi:.1405},dne:.06,sbd:.02,gen:.115},
  NU:{b:[[0,.04],[55801,.07],[111602,.09],[181439,.115]],bpa:19659,cr:.04,don:{lo:.04,hi:.115},dne:.0261,sbd:.03,gen:.12}};
const NAMES={BC:"British Columbia",AB:"Alberta",SK:"Saskatchewan",MB:"Manitoba",ON:"Ontario",QC:"Quebec",NB:"New Brunswick",NS:"Nova Scotia",PE:"Prince Edward Island",NL:"Newfoundland and Labrador",YT:"Yukon",NT:"Northwest Territories",NU:"Nunavut"};
const upTo=b=>b.map(([lo,r],i)=>[i+1<b.length?b[i+1][0]:Infinity,r]);   // to engine.js brackets format
const clawed=(full,c,ti)=>c?full-(full-c[2])*Math.min(1,Math.max(0,(ti-c[0])/(c[1]-c[0]))):full;
const donCredit=(claim,d,ti)=>{ const lo=Math.min(200,claim), hi=claim-lo; return lo*d.lo+hi*d.hi+(d.top?Math.min(hi,Math.max(0,ti-d.topAt))*(d.top-d.hi):0); };
// Tax on income `inc` (after deductions), non-eligible dividends `div` and a gift. extra: base for lowest-rate credits (e.g. CPP).
// Returns {fed, prov, sur, health}. Ontario: surtax on basic tax before the dividend credit, tax reduction, health premium.
function provDetail(P,inc,div=0,gift=0,extra=0){
  const g=div*T.grossUp, ti=Math.max(0,inc+g);
  let fed=Math.max(0,brackets(ti,T.fed)-(clawed(16452,[181440,258482,14829],ti)+extra)*.14-donCredit(Math.min(gift,.75*ti),FEDDON,ti)-g*T.fedDTC);
  if(P.qc) fed*=1-.165;   // Quebec abatement
  let basic=Math.max(0,brackets(ti,upTo(P.b))-(clawed(P.bpa,P.claw,ti)+extra)*P.cr-donCredit(Math.min(gift,(P.qc?1:.75)*ti),P.don,ti));
  let sur=0; if(P.sur) for(const [at,r] of P.sur) sur+=Math.max(0,basic-at)*r;
  let pr=Math.max(0,basic+sur-g*P.dne);
  if(P.on) pr=Math.max(0,pr-Math.max(0,2*300-pr));   // Ontario tax reduction
  return {fed,prov:pr,sur,health:P.on?healthPremium(ti):0};
}
function provTax(P,inc,div=0,gift=0,extra=0){ const d=provDetail(P,inc,div,gift,extra); return d.fed+d.prov+d.health; }
// Tax set for a province (Should I incorporate, Salary or dividends). Ontario keeps the 2027 rates in T (dividend credit cut, 2.2% small business rate);
// other provinces use the shared 2026 tables (PROV in engine.js). Corporate: federal 9% / 15% plus the provincial rate.
function taxSet(p){
  if(!p||p==="ON"||!PROV[p]) return {pt:personalTax,sbd:T.sbd,pSb:T.sbd-.09,pGen:T.gen-.15,plim:T.sbLimit,grind:false,name:"Ontario",yr:"2027"};
  const P=PROV[p]; return {pt:(i,d=0,e=0)=>provTax(P,i,d,0,e),sbd:.09+P.sbd,pSb:P.sbd,pGen:P.gen,plim:P.lim||500000,grind:p!=="NB",name:NAMES[p],yr:"2026"};
}
// One side of CPP on employment income x (2026): base 5.95% between $3,500 and the YMPE, CPP2 4% up to the YAMPE.
// For tax, 4.95 of the 5.95 points earn a credit at the lowest rate; the rest of the base and all of CPP2 are deducted.
function cppParts(x){ const base=.0595*Math.max(0,Math.min(x,T.ympe)-T.cppExempt), c2=.04*Math.max(0,Math.min(x,T.yampe)-T.ympe);
  return {total:base+c2, credit:base*4.95/5.95, ded:base/5.95+c2}; }
function cppSelf(net){ const b=Math.max(0,Math.min(net,T.ympe)-T.cppExempt)*T.cppBase, e=Math.max(0,Math.min(net,T.yampe)-T.ympe)*T.cpp2; return b+e; }
// solve for x where f(x)=target, f increasing
function solve(f, target, lo=0, hi=5e6){ for(let i=0;i<70;i++){ const m=(lo+hi)/2; if(f(m)<target) lo=m; else hi=m; } return (lo+hi)/2; }
const money = v => (v<0?"−":"")+"$"+Math.round(Math.abs(v)).toLocaleString("en-CA");
const kmoney = v => { const a=Math.abs(v), s=v<0?"−":""; return a>=1e6? s+"$"+(a/1e6).toFixed(a>=1e7?1:2)+"M" : a>=1e4? s+"$"+Math.round(a/1e3)+"k" : money(v); };
const pct = v => (v*100).toFixed(v<.1&&v>-.1?1:0)+"%";
const $ = s => document.querySelector(s);
function readForm(form){ const o={}; for(const el of form.elements){ if(!el.name) continue; if(el.type==="radio"){ if(el.checked) o[el.name]=el.value; continue; } o[el.name]= el.type==="checkbox"? el.checked : el.tagName==="SELECT"? el.value : parseFloat(String(el.value).replace(/[^0-9.\-]/g,""))||0; } return o; }
// Dollar inputs show thousands separators (1,000,000); range sliders show their value as a percentage.
function prepInputs(form){
  for(const el of form.querySelectorAll('input[type=number]')){
    const st=parseFloat(el.step)||0, v=parseFloat(el.value)||0;
    if(st>=50||Math.abs(v)>=1000){ el.type="text"; el.inputMode="decimal"; el.dataset.money="1"; }
  }
  form.querySelectorAll('input[type=number],input[data-money]').forEach(addStepper);
}
// Up/down arrows on every number box, always visible (browsers only show their own on hover, and not on formatted money boxes).
// Money boxes step by their step attribute, or by about 2% of the amount (rounded to 1, 2 or 5 times a power of ten).
const niceStep=x=>{ if(!(x>=1)) return 1; const p=Math.pow(10,Math.floor(Math.log10(x))); return [1,2,5,10].map(k=>k*p).reduce((b,c)=>Math.abs(c-x)<Math.abs(b-x)?c:b); };
function addStepper(el){
  if(el.closest(".stp")||el.readOnly===undefined) return;
  const w=document.createElement("span"); w.className="stp"; el.before(w); w.append(el);
  w.insertAdjacentHTML("beforeend",`<span class="stp-b"><button type="button" tabindex="-1" aria-label="Increase" data-d="1"></button><button type="button" tabindex="-1" aria-label="Decrease" data-d="-1"></button></span>`);
  const bump=d=>{ if(el.readOnly||el.disabled) return;
    if(el.type==="number"){ d>0?el.stepUp():el.stepDown(); }
    else { const v=parseFloat(String(el.value).replace(/[^0-9.\-]/g,""))||0, a=Math.abs(v);
      const st=parseFloat(el.step||el.dataset.step)||niceStep(a*.02);
      let n=+(Math.round((v+d*st)/st)*st).toFixed(6); const mn=parseFloat(el.min); if(!isNaN(mn)) n=Math.max(mn,n); else n=Math.max(0,n);
      const mx=parseFloat(el.max); if(!isNaN(mx)) n=Math.min(mx,n);
      el.value=el.dataset.money?n.toLocaleString("en-CA",{maximumFractionDigits:2}):String(n); }
    el.dispatchEvent(new Event("input",{bubbles:true})); el.dispatchEvent(new Event("change",{bubbles:true})); };
  let t=null; const stop=()=>{ clearTimeout(t); clearInterval(t); t=null; };
  w.querySelectorAll(".stp-b button").forEach(b=>{
    b.addEventListener("pointerdown",e=>{ e.preventDefault(); const d=+b.dataset.d; bump(d); t=setTimeout(()=>{ t=setInterval(()=>bump(d),80); },400); });
    ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,stop)); });
  if(el.type!=="number") el.addEventListener("keydown",e=>{ if(e.key==="ArrowUp"||e.key==="ArrowDown"){ e.preventDefault(); bump(e.key==="ArrowUp"?1:-1); } });
}
// "Investment return above inflation" box: slider, three sourced presets and historical context (PWL Capital 2024,
// Dimson-Marsh-Staunton data). Turns the page's plain r slider into the box; used by Coast FI, Part-time FI and drawdown.
function returnBox(form){
  const r=form.elements.r; if(!r||r.closest(".ret-box")) return;
  const lab=r.closest("label"), box=document.createElement("div"); box.className="full ret-box";
  lab.before(box); box.append(lab); lab.classList.remove("full");
  lab.querySelector("span").firstChild.textContent="Investment return above inflation ";
  r.max="0.08"; r.step="0.001"; if(!(+r.min>=0)) r.min="0.01";
  box.insertAdjacentHTML("beforeend",`<div class="ret-picks" role="group" aria-label="Return presets"><button type="button" data-r="0.028">2.8% <small>low end, 30 years</small></button><button type="button" data-r="0.046">4.6% <small>planners’ forecast</small></button><button type="button" data-r="0.052">5.2% <small>since 1900</small></button></div>
    <details class="ret-more"><summary>Where these numbers come from</summary><p class="hint">For an all-stock global ETF like XEQT (it only launched in 2019, so this is global stock history). Global stocks returned <b>5.2% a year above inflation since 1900</b>, and 6.2% from 1970 to 2023. Over 30-year stretches, the likely range is about <b>2.8% to 6.2%</b>; in rare cases under 1% or over 8%. FP Canada and PWL Capital forecast 4.6%, before fees (XEQT’s are about 0.2%). Hold bonds and expect less. <a href="https://pwlcapital.com/what-should-we-expect-from-expected-returns/" rel="noopener">Source: PWL Capital, 2024, using Dimson, Marsh and Staunton data</a></p></details>`);
  box.querySelectorAll(".ret-picks button").forEach(b=>b.onclick=()=>{ r.value=b.dataset.r; r.dispatchEvent(new Event("input",{bubbles:true})); });
  const fs=box.closest("fieldset"); if(fs&&/Assumptions/.test((fs.querySelector("legend")||{}).textContent||"")) fs.querySelector("legend").after(box);
}
function fmtInputs(form){
  for(const el of form.querySelectorAll('[data-money]')){ if(el===document.activeElement) continue;
    const v=parseFloat(String(el.value).replace(/[^0-9.\-]/g,"")); el.value=isFinite(v)?v.toLocaleString("en-CA",{maximumFractionDigits:2}):""; }
  for(const el of form.querySelectorAll('input[type=range]')){ const o=form.querySelector(`output[data-for="${el.name}"]`);
    if(o) o.textContent=(+el.value*100).toFixed(2).replace(/\.?0+$/,"")+"%"; }
}
// Shared links: the numbers travel in the link's #s= part, which browsers never send to a server.
function encodeVals(o){ return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
function sharedVals(){ const m=location.hash.match(/^#s=([A-Za-z0-9_-]+)/); if(!m) return null; try{ const o=JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g,"+").replace(/_/g,"/"))))); return o&&typeof o==="object"?o:null; }catch(e){ return null; } }
let SHARED=sharedVals();
function formVals(form){ const v={}; for(const el of form.elements){ if(el.name && !(el.type==="radio" && !el.checked)) v[el.name]= el.type==="checkbox"?el.checked:el.value; } return v; }
function persist(form, key, update){
  prepInputs(form);
  let s={}; try{ s=SHARED||JSON.parse(localStorage.getItem(key)||"{}"); }catch(e){}
  for(const el of form.elements){ if(el.name && s[el.name]!==undefined){ if(el.type==="radio") el.checked=el.value===String(s[el.name]); else if(el.type==="checkbox") el.checked=!!s[el.name]; else el.value=s[el.name]; } }
  const save=()=>{ try{localStorage.setItem(key,JSON.stringify(formVals(form)));}catch(e){} };
  const run=()=>{ if(!SHARED) save(); fmtInputs(form); update(); };
  window.PMC_SHARE={get:()=>formVals(form), keep:save};
  form.addEventListener("input",run); form.addEventListener("change",run); form.addEventListener("submit",e=>e.preventDefault());
  form.addEventListener("focusout",()=>setTimeout(()=>fmtInputs(form)));
  fmtInputs(form); update();
}
function setForm(form, vals){ for(const [k,v] of Object.entries(vals)){ const el=form.elements[k]; if(!el) continue; if(el.type==="checkbox") el.checked=v; else el.value=String(v); } form.dispatchEvent(new Event("change")); }
// Hover / touch scrubbing for a lineChart: a guide line, a dot on each series and a box with the values for that x.
// series: the same array given to lineChart, each with a label; g: what lineChart returned. Re-call after each redraw.
function chartHover(svg,g,series,o={}){
  const fig=svg.parentElement; fig.style.position=fig.style.position||"relative";
  let tip=fig.querySelector(".ch-tip"); if(!tip){ tip=document.createElement("div"); tip.className="ch-tip"; tip.hidden=true; fig.append(tip); }
  const xs=[...new Set(series.flatMap(s=>s.pts.map(p=>p[0])))].sort((a,b)=>a-b), yf=o.yfmt||kmoney;
  const NS="http://www.w3.org/2000/svg", layer=document.createElementNS(NS,"g"); layer.setAttribute("class","ch-hover"); layer.style.display="none"; svg.append(layer);
  const show=ev=>{ const r=svg.getBoundingClientRect(); if(!r.width) return;
    const px=(ev.clientX-r.left)*(g.W/r.width); if(px<g.m.l-10||px>g.W-g.m.r+10){ hide(); return; }
    let x=xs[0]; for(const v of xs) if(Math.abs(g.X(v)-px)<Math.abs(g.X(x)-px)) x=v;
    const cx=g.X(x); let h=`<line x1="${cx}" x2="${cx}" y1="${g.m.t}" y2="${g.H-g.m.b}" stroke="var(--ink)" stroke-opacity=".35" stroke-width="1"/>`;
    const rows=[]; for(const s of series){ const p=s.pts.find(q=>q[0]===x); if(!p) continue;
      h+=`<circle cx="${cx}" cy="${g.Y(p[1])}" r="5" fill="${s.color}" stroke="#fff" stroke-width="2"/>`; rows.push([p[1],`<div><i style="background:${s.color}"></i>${escH(s.label||"")}<b>${escH(yf(p[1]))}</b></div>`]); }
    rows.sort((a,b)=>b[0]-a[0]);   // same order as the lines on the chart: highest first
    layer.innerHTML=h; layer.style.display="";
    tip.innerHTML=`<p>${escH(o.xlab?o.xlab(x):String(x))}</p>`+rows.map(r=>r[1]).join(""); tip.hidden=false;
    const left=cx*(r.width/g.W), w=tip.offsetWidth; tip.style.left=Math.max(4,Math.min(r.width-w-4,left+(left>r.width/2?-w-14:14)))+"px"; tip.style.top="10px"; };
  const hide=()=>{ layer.style.display="none"; tip.hidden=true; };
  svg.onpointermove=show; svg.onpointerdown=show; svg.onpointerleave=hide; svg.style.touchAction="pan-y";
}
// Simple SVG line chart. series: [{pts:[[x,y]...], cls, color, dash, label}], opts: {xfmt,yfmt,xlab,zero,marks:[{x,label}]}
function lineChart(svg, series, opts={}){
  const W=svg.clientWidth||600, H=svg.clientHeight||320, m={l:64,r:30,t:22,b:38};
  const xs=series.flatMap(s=>s.pts.map(p=>p[0])), ys=series.flatMap(s=>s.pts.map(p=>p[1])).concat(opts.zero?[0]:[]);
  const x0=Math.min(...xs), x1=Math.max(...xs); let y0=Math.min(...ys), y1=Math.max(...ys); if(y0===y1){y1+=1;}
  const pad=(y1-y0)*.08; y1+=pad; if(y0<0) y0-=pad;
  const X=v=>m.l+(v-x0)/(x1-x0||1)*(W-m.l-m.r), Y=v=>H-m.b-(v-y0)/(y1-y0)*(H-m.t-m.b);
  const nice=(a,b,n)=>{const st=Math.pow(10,Math.floor(Math.log10((b-a)/n||1))); const s=[1,2,2.5,5,10].map(k=>k*st).find(k=>(b-a)/k<=n)||st*10; const out=[]; for(let v=Math.ceil(a/s)*s; v<=b+1e-9; v+=s) out.push(v); return out;};
  let h="";
  for(const v of nice(y0,y1,5)) h+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${m.l-8}" y="${Y(v)+4}" text-anchor="end">${(opts.yfmt||kmoney)(v)}</text>`;
  for(const v of nice(x0,x1,Math.max(3,Math.floor(W/90))).filter(v=>Number.isInteger(v))) h+=`<text x="${X(v)}" y="${H-m.b+20}" text-anchor="${X(v)>W-m.r-24?"end":X(v)<m.l+24?"start":"middle"}">${(opts.xfmt||String)(v)}</text>`;
  if(opts.zero && y0<0) h+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--ink)"/>`;
  for(const mk of opts.marks||[]) h+=`<line x1="${X(mk.x)}" x2="${X(mk.x)}" y1="${m.t}" y2="${H-m.b}" stroke="var(--mute)" class="dash"/><text x="${X(mk.x)>W*.75?X(mk.x)-4:X(mk.x)+4}" y="${m.t+12}" text-anchor="${X(mk.x)>W*.75?"end":"start"}">${mk.label}</text>`;
  for(const s of series){
    if(s.area){ h+=`<path d="M${X(s.pts[0][0])},${Y(Math.max(y0,0))} ${s.pts.map(p=>`L${X(p[0])},${Y(p[1])}`).join(" ")} L${X(s.pts.at(-1)[0])},${Y(Math.max(y0,0))}Z" fill="${s.fill||s.color}" opacity="${s.fill?1:.14}"/>`; }
    h+=`<path d="${s.pts.map((p,i)=>(i?"L":"M")+X(p[0])+","+Y(p[1])).join(" ")}" fill="none" stroke="${s.color}" stroke-width="${s.w||2.5}" ${s.dash?'class="dash"':''}/>`;
  }
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`); svg.innerHTML=(opts.defs?`<defs>${opts.defs}</defs>`:"")+h;
  const g={X,Y,W,H,m,x0,x1,y0,y1};
  if(opts.hover) chartHover(svg,g,[...series].reverse().filter(s=>s.label),Object.assign({yfmt:money},opts.hover));   // main line (drawn last) listed first
  return g;
}
// Seeded random numbers, so example cases are the same for every visitor.
function seeded(a){ return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; }
const escH=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// Community answers. Paste your Supabase project URL and its public "anon" key to switch voting on.
// Until then, votes stay in each visitor's browser and no community numbers are shown.
const PMC_DB={url:"https://hwsnjijmyajvjesegfqs.supabase.co",key:"sb_publishable_NiP7TvW61AEtVGP8_QMWXQ_mxG7X94a"};
const dbHeaders=()=>Object.assign({apikey:PMC_DB.key},PMC_DB.key.startsWith("eyJ")?{Authorization:"Bearer "+PMC_DB.key}:{});
// Optional features switch themselves on once their Supabase setup exists: sign-in (a Google/Apple/Microsoft provider
// enabled and the user_state table created), case submissions (case_submissions.sql) and invites (invites.sql).
// Checked in the background on every page; the result applies from the next page view. Kept in "pmcx-ready" (not synced).
const PMC_FEAT=(()=>{ try{ return JSON.parse(localStorage.getItem("pmcx-ready")||"{}"); }catch(e){ return {}; } })();
(async()=>{ try{
  const U=PMC_DB.url, H=dbHeaders(), st=(p,o)=>fetch(U+p,Object.assign({headers:H},o||{})).then(r=>r.status).catch(()=>0);
  const [s,us,ac,ic,gc]=await Promise.all([fetch(U+"/auth/v1/settings",{headers:H}).then(r=>r.ok?r.json():null).catch(()=>null),
    st("/rest/v1/user_state?select=user_id&limit=0"), st("/rest/v1/approved_cases?select=num&limit=0"),
    st("/rest/v1/rpc/invite_count",{method:"POST",headers:Object.assign({"Content-Type":"application/json"},H),body:JSON.stringify({p_code:"aaaaaaaaaa"})}),
    st("/rest/v1/rpc/invite_visit_count",{method:"POST",headers:Object.assign({"Content-Type":"application/json"},H),body:JSON.stringify({p_code:"aaaaaaaaaa"})})]);
  if(!s||!us||!ac) return;   // offline or blocked: keep what we knew
  const ext=s.external||{}, providers=["google","apple","azure"].filter(p=>ext[p]);
  localStorage.setItem("pmcx-ready",JSON.stringify({auth:providers.length>0&&us!==404,providers,ask:ac===200,invite:!!ic&&ic!==404,gate:!!gc&&gc!==404,at:Date.now()}));
}catch(e){} })();
// Site settings from the admin page (site_config, admin.sql): ads on/off etc. Falls back to the default if not set up.
let PMC_CFG=null;
function pmcSetting(key,dflt){
  if(!PMC_CFG) PMC_CFG=fetch(`${PMC_DB.url}/rest/v1/site_config?select=key,value`,{headers:dbHeaders()}).then(r=>r.ok?r.json():[]).then(L=>Object.fromEntries(L.map(x=>[x.key,x.value]))).catch(()=>({}));
  return PMC_CFG.then(c=>typeof c[key]==="boolean"?c[key]:dflt);
}
const MIN_SHOW=5; // show the community split once a case has this many votes
function voterId(){ try{ let v=localStorage.getItem("pmc-voter"); if(!v){ v=crypto.randomUUID(); localStorage.setItem("pmc-voter",v); } return v; }catch(e){ return crypto.randomUUID(); } }
async function sendVote(tool,id,vote){
  if(!PMC_DB.url) return;
  try{ await fetch(PMC_DB.url+"/rest/v1/votes",{method:"POST",headers:Object.assign(dbHeaders(),{"Content-Type":"application/json",Prefer:"return=minimal"}),body:JSON.stringify({tool,case_id:id,vote,voter:voterId()})}); }catch(e){}
}
// Optional display name (names.sql): set on My account, shown only when the person ticks "show my name".
let PMC_NAME=null;
function myName(){ const A=window.PMC_AUTH; if(!A||!A.user||!A.sb) return Promise.resolve(null);
  if(!PMC_NAME) PMC_NAME=A.sb.rpc("my_display_name").then(r=>r.error?null:(r.data||null)).catch(()=>null); return PMC_NAME; }
addEventListener("pmc-auth",()=>{ PMC_NAME=null; });
const nameTick=(cls,nm)=>nm?`<label class="name-tick"><input type="checkbox" class="${cls}"> Show my name, <b>${escH(nm)}</b> (otherwise anonymous)</label>`:"";
async function sendNote(tool,id,note,named){
  if(named&&window.PMC_AUTH&&PMC_AUTH.sb){ try{ const r=await PMC_AUTH.sb.rpc("add_named_note",{p_tool:tool,p_case:id,p_note:note.slice(0,500),p_voter:voterId()}); return !r.error; }catch(e){ return false; } }
  if(!PMC_DB.url) return false;
  try{ const r=await fetch(PMC_DB.url+"/rest/v1/feedback",{method:"POST",headers:Object.assign(dbHeaders(),{"Content-Type":"application/json",Prefer:"return=minimal"}),body:JSON.stringify({tool,case_id:id,vote:"c",note:note.slice(0,500),voter:voterId()})});
    return r.ok||r.status===409; }catch(e){ return false; }
}
async function getTally(tool,id){
  if(!PMC_DB.url) return null;
  try{ const r=await fetch(`${PMC_DB.url}/rest/v1/vote_counts?tool=eq.${encodeURIComponent(tool)}&case_id=eq.${id}&select=y,c,n`,{headers:dbHeaders()});
    const j=await r.json(); const t=j[0]||{y:0,c:0,n:0}; return {y:+t.y,c:+t.c,n:+t.n}; }catch(e){ return null; }
}
// Give-to-get (2026-12-14): answer 1 example case (on any tool) to unlock every result and the community answers for 6 months.
// A case you send goes live (after review) once you've answered POST_NEED_ANS cases and POST_NEED_INV colleague has opened your
// invite link (case_gate.sql: invite_visits, case_progress). postReady() says how far this browser is.
// Each colleague who signs up through your invite link and verifies their account adds 6 more months (up to INVITE_MAX).
// a = {ids, at (unlock time), ref (invite code), inv (colleagues verified so far), used (verified before the current unlock)}
const ACCESS_KEY="pmc-access", ACCESS_NEED=1, ACCESS_DAYS=182, INVITE_MAX=4, POST_NEED_ANS=2, POST_NEED_INV=1;
const bonusOf=a=>Math.max(0,Math.min(INVITE_MAX,(a.inv||0)-(a.used||0)));
const accessEnd=a=>a.at?a.at+ACCESS_DAYS*(1+bonusOf(a))*864e5:0;
function readAccess(){
  let a={ids:[],at:0}; try{ a=Object.assign(a,JSON.parse(localStorage.getItem(ACCESS_KEY)||"{}")); }catch(e){}
  if(!a.migrated){ // credit answers given under the old one-case-per-tool gate
    for(const k of ["afford","inc","leave","coast"]){ try{ const o=JSON.parse(localStorage.getItem("pmc-g-"+k)||"{}"); for(let i=0;i<Math.min(o.v||0,ACCESS_NEED);i++) a.ids.push(k+":prev"+i); }catch(e){} }
    a.migrated=1; if(a.ids.length>=ACCESS_NEED && !a.at) a.at=Date.now(); saveAccess(a);
  }
  if(a.at && Date.now()>accessEnd(a)){ a.ids=[]; a.at=0; a.used=a.inv||0; saveAccess(a); }   // renew by answering another case
  return a;
}
function saveAccess(a){ try{ localStorage.setItem(ACCESS_KEY,JSON.stringify(a)); }catch(e){} }
const hasAccess=()=>readAccess().ids.length>=ACCESS_NEED;
function countAnswer(tool,id){ const a=readAccess(), k=tool+":"+id; if(!a.ids.includes(k)){ a.ids.push(k); if(a.ids.length>=ACCESS_NEED && !a.at) a.at=Date.now(); saveAccess(a); } return a.ids.length; }
// Answers this browser has given to cases (not access granted another way), and colleagues who joined through its invite link.
const answeredCount=()=>readAccess().ids.filter(x=>!/:(prev|sub:)/.test(x)&&!x.startsWith("sub:")).length;
function postReady(){ const a=readAccess(), ans=answeredCount(), inv=a.vis||0; return {ans,inv,ok:ans>=POST_NEED_ANS&&inv>=POST_NEED_INV}; }
// The two steps before a sent case can go live, with the invite link. host gets the HTML; it refreshes once the visit count is in.
function readyList(host){
  const r=postReady(), url=inviteURL(), row=(done,txt)=>`<li class="${done?"done":""}"><span aria-hidden="true">${done?"✓":"○"}</span> ${txt}</li>`;
  host.innerHTML=r.ok?`<p class="post-needs"><b>✓ Ready.</b> You’ve answered ${POST_NEED_ANS} cases and a colleague has opened your invite link, so your case can go live once it’s reviewed.</p>`:
    `<div class="post-needs"><p><b>Before it goes live:</b></p><ul>`+
    row(r.ans>=POST_NEED_ANS,`Answer ${POST_NEED_ANS} peer cases (${Math.min(r.ans,POST_NEED_ANS)} of ${POST_NEED_ANS} so far).${r.ans<POST_NEED_ANS&&$("#practice")&&!$("#practice").hidden?` <a href="#practice">Answer a case</a>`:""}`)+
    row(r.inv>=POST_NEED_INV,`Send your invite link to a colleague. It counts as soon as they open it (${Math.min(r.inv,POST_NEED_INV)} of ${POST_NEED_INV} so far).`)+
    `</ul>`+(r.inv<POST_NEED_INV?`<div class="inv-row"><input class="share-url" readonly value="${escH(url)}" aria-label="Your invite link"><button type="button" class="inv-copy">Copy invite link</button></div><p class="small">Your link carries a random code, not your name. Nothing links it to your votes.</p>`:"")+`</div>`;
  const cp=host.querySelector(".inv-copy"); if(cp) cp.onclick=()=>{ const i=host.querySelector(".share-url"); i.select(); (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).catch(()=>document.execCommand("copy")); cp.textContent="Copied"; setTimeout(()=>cp.textContent="Copy invite link",2000); };
  if(!r.ok&&r.inv<POST_NEED_INV&&PMC_DB.url&&!host.dataset.asked){ host.dataset.asked=1;   // has a colleague opened the link yet?
    rpc("invite_visit_count",{p_code:readAccess().ref}).then(n=>{ const x=readAccess(); if(typeof n==="number"&&n!==(x.vis||0)){ x.vis=n; saveAccess(x); readyList(host); } }).catch(()=>{}); }
}
// After each answer, tell the server how many this browser has answered, for its own cases still waiting (by private token).
function reportProgress(){ if(!PMC_DB.url||!GATE_ON) return; const n=answeredCount();
  for(const m of myCases().slice(-5)) if(!m.live&&(m.ans||0)<n&&n<=POST_NEED_ANS+1) rpc("case_progress",{p_token:m.token,p_answers:n}).then(()=>{ const L=myCases(), k=L.find(x=>x.token===m.token); if(k){ k.ans=n; localStorage.setItem("pmc-mycases",JSON.stringify(L)); } }).catch(()=>{}); }
function inviteURL(){ const a=readAccess();
  if(!a.ref){ const b=new Uint8Array(10); crypto.getRandomValues(b); a.ref=Array.from(b,x=>"abcdefghijkmnpqrstuvwxyz23456789"[x%32]).join(""); saveAccess(a); }
  return location.origin+location.pathname.replace(/[^/]*$/,"")+"?invite="+a.ref; }
function progressHTML(){ const n=Math.min(readAccess().ids.length,ACCESS_NEED);
  return `<span class="prog" role="img" aria-label="${n} of ${ACCESS_NEED} cases answered">`+Array.from({length:ACCESS_NEED},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")+`</span> ${n>=ACCESS_NEED?"Access unlocked":`${n} of ${ACCESS_NEED} completed`}`; }
// A public link to one submitted case, for sharing by text, email or social media. Carries only the case number.
const caseLink=num=>location.origin+location.pathname+"?case="+num+"&utm_source=share#practice";
function shareBox(num,q){
  const url=caseLink(num), msg="What would you do? A colleague’s money question on mathMD"+(q?`: “${q}”`:"")+".";
  return `<div class="case-share"><p><b>Share your case</b> to get more answers. Anyone with the link can vote once it’s live.</p>
  <div class="inv-row"><input class="share-url" readonly value="${escH(url)}" aria-label="Link to your case"><button type="button" class="cs-copy">Copy link</button></div>
  <div class="cs-btns">${navigator.share?`<button type="button" class="cs-native">Share…</button>`:""}<a class="cs-fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener">Facebook</a><a class="cs-sms" href="sms:?&body=${encodeURIComponent(msg+" "+url)}">Text</a><a class="cs-mail" href="mailto:?subject=${encodeURIComponent("What would you do?")}&body=${encodeURIComponent(msg+"\n\n"+url)}">Email</a></div></div>`;
}
function wireShare(root,num,q){
  const url=caseLink(num), inp=root.querySelector(".case-share .share-url"); if(!inp) return;
  inp.onclick=function(){ this.select(); };
  root.querySelector(".cs-copy").onclick=async e=>{ try{ await navigator.clipboard.writeText(url); }catch(_){ inp.select(); document.execCommand("copy"); } e.target.textContent="Copied"; setTimeout(()=>e.target.textContent="Copy link",2000); };
  const n=root.querySelector(".cs-native"); if(n) n.onclick=()=>navigator.share({title:"What would you do?",text:"A colleague’s money question on mathMD"+(q?`: “${q}”`:""),url}).catch(()=>{});
}
// opts: key, cases[], options:[{v,label,cls}], show(case)->{q,facts:[[label,value]],note}, judge(case)->{v,text}
function practiceGate(opts){
  (window.PMC_GATES=window.PMC_GATES||{})[opts.key]=opts;
  const P=window.PMC_POLLS&&PMC_POLLS[opts.key];   // headings, answer labels, notes and headlines edited in cases.js
  const base=(P&&P.base)||0;   // invented case i has vote id base+i (the first set, ids 0-999, was retired 2026-12-14)
  const open=!opts.cases.length;   // no invented cases on this tool yet: results stay open
  if(P){
    if(P.options) opts.options=opts.options.map((o,i)=>Object.assign({},o,{label:P.options[i]||o.label}));
    const h=document.querySelector("#practice h2"); if(h&&P.heading) h.textContent=P.heading;
    const sh=opts.autoShow=opts.show; opts.show=c=>{ const s=sh(c); if(c&&c.q) s.q=c.q; if(P.note&&opts.cases.includes(c)) s.note=P.note; return s; };
  }
  const tool=$("#tool"), card=$("#gcase"), score=$("#gscore"), K="pmc-g-"+opts.key;
  let st={i:0,v:0,agree:0}; try{ st=Object.assign(st,JSON.parse(localStorage.getItem(K)||"{}")); }catch(e){}
  if((st.base||0)!==base){ st.i=0; st.base=base; }
  const save=()=>{ try{localStorage.setItem(K,JSON.stringify(st));}catch(e){} };
  let real=[], cur=null; const seen=new Set(st.done||[]);
  const pick=()=>{ const r=real.find(x=>!seen.has(x.id)); if(r) return r; if(open) return null; const i=st.i%opts.cases.length; return {id:base+i,c:opts.cases[i],idx:i}; };
  tool.querySelector(".out").insertAdjacentHTML("afterbegin",`<div class="gate"><div class="gbox"><p>Answer one peer case to see your results</p><span class="small gprog"></span><a href="#practice">Answer a case</a><span class="small">Takes a few seconds. Unlocks every tool for 6 months.</span></div></div>`);
  const chart=PEER_CHART_ON&&opts.axis?peerChart(opts,()=>real):null;
  const unlock=()=>{ const ok=open||hasAccess(); tool.classList.toggle("locked",!ok); const g=tool.querySelector(".gprog"); if(g) g.innerHTML=progressHTML(); if(ok) inviteUI(score); if(chart) chart(); };
  function render(voted){
    if(!voted) cur=pick(); const sec=$("#practice"); if(sec) sec.hidden=!cur; if(!cur) return; const c=cur.c, s=opts.show(c), isReal=cur.idx===undefined; if(isReal&&Array.isArray(c._facts)&&c._facts.length) s.facts=c._facts;
    let h=(isReal?`<p class="ctag real-tag"><b>Real case from a colleague${cur.author?`: ${escH(cur.author)}`:""}</b><span>${cur.author?"Name chosen by the submitter, not verified.":"Submitted anonymously"} Reviewed before it went up. They’ll see how their peers answered.</span></p>`:`<p class="ctag cal-tag"><b>Calibration case</b><span>Invented, to help verify our data. ${cur.idx+1} of ${opts.cases.length}.</span></p>`)+`<p class="q">${escH(isReal&&cur.question?cur.question:s.q)}</p>`+(isReal&&cur.note?`<p class="small">They add: “${escH(cur.note)}”</p>`:"")+`<dl>`+(isReal&&Array.isArray(c._facts)&&c._facts.length?s.facts:s.facts.concat(splitFacts(c))).map(f=>`<div><dt>${escH(f[0])}</dt><dd>${escH(f[1])}</dd></div>`).join("")+`</dl>`+(s.note?`<p class="small">${escH(s.note)}</p>`:"");
    if(!voted) h+=`<div class="vote">`+opts.options.map(o=>`<button class="${o.cls}" data-v="${o.v}">${escH(o.label)}</button>`).join("")+`</div><button type="button" class="gskip" id="gskip">Skip this one, show me another</button>`;
    else { const j=opts.judge(c), lab=opts.options.find(o=>o.v===j.v).label;
      h+=`<div class="reveal"><p><b>${voted===j.v?"You matched the calculator.":"The calculator disagrees."}</b> It says <b>${escH(lab)}</b>. ${escH(j.text)}</p>${voted==="c"?`<label class="fb"><span>What’s the “but”? Tell your peers what it depends on.</span><textarea id="gnote" rows="3" maxlength="500" placeholder="e.g. only if they keep 6 months of cash after closing"></textarea></label><span class="gname"></span><button id="gsend" type="button">Share note</button><span id="gsent" class="small" aria-live="polite"></span>`:""}<div id="gcomm" class="small">${!hasAccess()?`Answer ${ACCESS_NEED-Math.min(ACCESS_NEED,readAccess().ids.length)} more to see what your peers said.`:PMC_DB.url?"Loading what your peers said…":"Community answers open soon."}</div></div><button class="pri" id="gnext" style="margin-top:10px">Next case</button>`; }
    card.innerHTML=h;
    score.innerHTML=`<span class="gprog2">${progressHTML()}</span>`+(st.v?`<br>On this tool you’ve answered ${st.v} case${st.v>1?"s":""} and matched the calculator ${st.agree} time${st.agree===1?"":"s"}.`:"");
  }
  const fillName=()=>{ const g=card.querySelector(".gname"); if(g&&!g.dataset.done){ g.dataset.done=1; myName().then(nm=>{ g.innerHTML=nameTick("",nm); }); } };
  new MutationObserver(fillName).observe(card,{childList:true,subtree:true});
  card.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;
    if(b.id==="gnext"||b.id==="gskip"){ if(cur.idx===undefined){ seen.add(cur.id); st.done=[...seen]; } else st.i++; save(); render(false); return; }
    if(b.id==="gsend"){ const t=$("#gnote").value.trim(), out=$("#gsent");
      if(t.length<3){ out.textContent="Add a few words first."; return; }
      b.disabled=true; out.textContent="Sending…";
      sendNote(opts.key,cur.id,t,!!document.querySelector(".gname input:checked")).then(ok=>{ out.textContent=ok?"Thanks: your note helps the next person with this question.":"Couldn’t send right now. Please try again."; if(!ok) b.disabled=false; else $("#gnote").disabled=true; });
      return; }
    const id=cur.id, j=opts.judge(cur.c); st.v++; if(b.dataset.v===j.v) st.agree++; save(); countAnswer(opts.key,id); reportProgress(); render(b.dataset.v); unlock();
    community(id,b.dataset.v); });
  async function community(id,mine){
    if(!PMC_DB.url) return;
    await sendVote(opts.key,id,mine); if(chart) chart(); if(!hasAccess()) return; const t=await getTally(opts.key,id), el=$("#gcomm"); if(!el) return;
    if(!t){ el.textContent="Couldn’t load community answers right now."; return; }
    const tot=t.y+t.c+t.n;
    if(tot<MIN_SHOW){ el.textContent=`${tot} peer${tot===1?" has":"s have"} answered this case so far. The split shows once ${MIN_SHOW} have.`; return; }
    const cols={y:"var(--green)",c:"var(--amber)",n:"var(--red)"};
    el.innerHTML=`<p><b>What ${tot} peers said:</b></p>`+opts.options.map(o=>`<div class="vrow"><span>${escH(o.label)}</span><div class="track"><div class="fill" style="width:${t[o.v]/tot*100}%;height:100%;background:${cols[o.v]}"></div></div><span class="num">${Math.round(t[o.v]/tot*100)}%</span></div>`).join("");
  }
  unlock(); render(false);
  // Real, approved cases go first, newest first, until this browser has answered or skipped them.
  // A shared link (?case=N) puts that case first; if it isn't live yet, say so and carry on with the others.
  const want=+(new URLSearchParams(location.search).get("case")||0);
  const getRows=q=>fetch(`${PMC_DB.url}/rest/v1/approved_cases?tool=eq.${encodeURIComponent(opts.key)}&select=num,data,question,note,author&${q}`,{headers:dbHeaders()}).then(r=>r.ok?r.json():[]).catch(()=>[]);
  const ok=x=>{ try{ opts.show(x.c); opts.judge(x.c); return true; }catch(e){ return false; } };
  const toCase=r=>({id:100000+r.num,c:r.data,question:r.question,note:r.note,author:r.author||null});
  if(ASK_ON&&PMC_DB.url) Promise.all([getRows("order=num.desc&limit=30"),want>0?getRows(`num=eq.${want}`):Promise.resolve([])]).then(([rows,w])=>{
      real=(Array.isArray(rows)?rows:[]).map(toCase).filter(ok);
      const wc=(Array.isArray(w)?w:[]).map(toCase).filter(ok)[0];
      if(wc){ real=[wc,...real.filter(x=>x.id!==wc.id)]; seen.delete(wc.id); }
      else if(want>0){ const h2=document.querySelector("#practice h2"); (h2||card).insertAdjacentHTML(h2?"afterend":"beforebegin",`<p class="small case-wait">The case you followed a link to isn’t live yet: it’s waiting for review. Try these in the meantime, and check the link again later.</p>`); }
      if((wc||real.some(x=>!seen.has(x.id))) && !card.querySelector(".reveal")) render(false); if(chart) chart(); }).catch(()=>{});
  if(opts.mine) askUI(opts);
}


// Optional breakdown of a savings total by account. After tax: RRSP/RRIF and corporate money lose tax when it comes out;
// TFSA and non-registered money don't (unrealised gains ignored). Home equity is shown but not counted.
// mode "after": the field gets the after-tax total. mode "model": the page taxes every withdrawal at t, so the field gets
// the pre-tax equivalent, RRSP + corporate + (TFSA + non-registered) / (1 - t), which is worth the same after tax.
const SPLIT=[["rrsp","RRSP, RRIF, LIRA"],["tfsa","TFSA and FHSA"],["corp","In your corporation"],["nonreg","Non-registered (taxable)"]];
function savingsSplit(form,name,o){
  const inp=form.elements[name]||form.querySelector("#"+name); if(!inp) return;
  const lab=inp.closest("label"), hint=lab.querySelector(".hint"), hint0=hint?hint.textContent:"";
  const keys=SPLIT;
  const box=document.createElement("div"); box.className="full acct-split";
  box.innerHTML=`<button type="button" class="split-tog" aria-expanded="false">Break this down by account</button><div class="split-box" hidden><div class="split-grid">`+keys.map(([k,l])=>`<label><span>${l}</span><input name="${name}_${k}" id="${name}_${k}" type="text" inputmode="decimal" data-money="1" placeholder="0"></label>`).join("")+`</div><p class="small split-sum"></p></div>`;
  lab.after(box); box.querySelectorAll("input").forEach(addStepper);
  const tog=box.querySelector(".split-tog"), pane=box.querySelector(".split-box"), out=box.querySelector(".split-sum");
  const val=k=>{ const el=box.querySelector(`[name="${name}_${k}"]`); return el?Math.max(0,parseFloat(String(el.value).replace(/[^0-9.]/g,""))||0):0; };
  const pct=t=>Math.round(t*100)+"%";
  function apply(){
    const r=val("rrsp"),tf=val("tfsa"),c=val("corp"),nr=val("nonreg"), used=r+tf+c+nr>0;
    if(used&&!inp.readOnly) inp.dataset.before=inp.value;
    if(!used&&inp.readOnly&&inp.dataset.before!==undefined){ inp.value=inp.dataset.before; delete inp.dataset.before; setTimeout(()=>inp.dispatchEvent(new Event("input",{bubbles:true}))); }
    inp.readOnly=used; lab.classList.toggle("from-split",used);
    if(!used){ out.textContent="Fill in any accounts you have. Leave the rest blank, or leave the whole thing blank and use one total."; if(hint) hint.textContent=hint0; return; }
    const t=Math.min(.6,Math.max(0,+o.tax()||0)), after=(r+c)*(1-t)+tf+nr, x=o.mode==="model"?r+c+(tf+nr)/(1-t):after;
    inp.value=Math.round(x).toLocaleString("en-CA");
    if(hint) hint.textContent="Worked out from your accounts below.";
    out.innerHTML=`After tax, about <b>${money(after)}</b>: RRSP and corporate money less ${pct(t)} tax when it comes out; TFSA and non-registered money as is.`+(o.mode==="model"?` This page takes ${pct(t)} tax off every withdrawal, so it counts this as ${money(x)} before tax.`:"")+` Simplified: corporate money is treated like RRSP money, and tax on unrealised gains is ignored.`;
  }
  tog.onclick=()=>{ pane.hidden=!pane.hidden; tog.setAttribute("aria-expanded",String(!pane.hidden)); tog.textContent=pane.hidden?"Break this down by account":"Hide the breakdown"; if(!pane.hidden) apply(); };
  form.addEventListener("input",apply); form.addEventListener("change",apply);
  box.addEventListener("focusout",ev=>{ const el=ev.target; if(el.tagName!=="INPUT") return; const v=parseFloat(String(el.value).replace(/[^0-9.]/g,"")); el.value=v?Math.round(v).toLocaleString("en-CA"):""; });
  setTimeout(()=>{ if(SPLIT.some(([k])=>val(k)>0)){ pane.hidden=false; tog.setAttribute("aria-expanded","true"); tog.textContent="Hide the breakdown"; } apply(); });
}
// Breakdown lines for a case card, if the case has them
function splitFacts(c){ const f=[]; for(const [k,l] of SPLIT) for(const key in c) if(key.endsWith("_"+k) && +c[key]>0) f.push([l,kmoney(+c[key])]); return f; }
// "Ask peers about my case": anonymous, rounded, reviewed before it appears. The instant answer comes from the calculator.
const ASK_ON=!!PMC_FEAT.ask;   // on once case_submissions.sql has been run in Supabase (see PMC_FEAT)
const GATE_ON=!!PMC_FEAT.gate;  // on once case_gate.sql has been run: invite visits, case progress, invite code hidden from the public view
const roundMoney=v=>{ const a=Math.abs(v); return a>=100000?Math.round(v/10000)*10000:a>=10000?Math.round(v/1000)*1000:a>=1000?Math.round(v/100)*100:v; };
function caseFrom(form,extra){ const o=readForm(form); for(const k in o){ let v=o[k]; if(typeof v==="string"&&/^-?\d*\.?\d+$/.test(v)) v=+v; if(typeof v==="number") v=roundMoney(v); o[k]=v; } return Object.assign(o,extra||{}); }
const myCases=()=>{ try{ return JSON.parse(localStorage.getItem("pmc-mycases")||"[]"); }catch(e){ return []; } };
async function rpc(fn,body){ const r=await fetch(`${PMC_DB.url}/rest/v1/rpc/${fn}`,{method:"POST",headers:Object.assign(dbHeaders(),{"Content-Type":"application/json"}),body:JSON.stringify(body)}); if(!r.ok) throw new Error(r.status); return r.json(); }
// Second way in: signed-in people who submit their own case for peer review get access too.
// Shown only when both sign-in (auth.js) and case submissions (ASK_ON) are on.
function grantAccess(tag){ const a=readAccess(); for(let i=0;a.ids.length<ACCESS_NEED;i++) a.ids.push(tag+":"+i); if(!a.at) a.at=Date.now(); saveAccess(a); }
// "How peers judged these cases": one dot per case with 5+ answers. Across: the number that drives the decision (opts.axis).
// Up: how far peers leaned to the first answer (all first answer = 100%, all last = 0%, the middle answer counts half).
// Colour: the calculator's verdict. Ringed: a real case from a colleague. Shown in full only once this browser has access.
// "How peers have judged these cases": hidden for now (2026-12-13, the user: empty dots imply answers). Set true to bring it back.
const PEER_CHART_ON=false;
function peerChart(opts,getReal){
  const host=document.getElementById("practice"); if(!host||!PMC_DB.url) return null;
  const sec=document.createElement("section"); sec.className="band peer-band"; sec.id="peers";
  const L=opts.options.map(o=>o.label);
  sec.innerHTML=`<div class="wrap"><h2>How peers have judged these cases</h2><p class="small">Each dot is a case with at least ${MIN_SHOW} answers. Higher means more peers said “${escH(L[0])}”. The colour is what the calculator says. The most common answer isn’t necessarily the right one: it shows where people draw the line.</p><div class="peer-body"></div></div>`;
  host.after(sec);
  const body=sec.querySelector(".peer-body"), col={y:"#3E6B4F",c:"#D9A23B",n:"#A23B2A"};
  let busy=false, again=false;
  async function draw(){
    if(busy){ again=true; return; } busy=true;
    try{
      if(!hasAccess()){ body.innerHTML=`<p class="peer-lock">Answer a case above to see how peers have judged every case.</p>`; return; }
      const r=await fetch(`${PMC_DB.url}/rest/v1/vote_counts?tool=eq.${encodeURIComponent(opts.key)}&select=case_id,y,c,n`,{headers:dbHeaders()});
      const rows=r.ok?await r.json():[], T=new Map(rows.map(x=>[+x.case_id,{y:+x.y,c:+x.c,n:+x.n}]));
      const all=opts.cases.map((c,i)=>({id:((PMC_POLLS[opts.key]||{}).base||0)+i,c,real:false})).concat(getReal().map(x=>({id:x.id,c:x.c,real:true})));
      const pts=[]; let waiting=0, votes=0;
      for(const k of all){ const t=T.get(k.id); if(!t) continue; const n=t.y+t.c+t.n; votes+=n;
        if(n<MIN_SHOW){ waiting++; continue; }
        let x, v; try{ x=+opts.axis.x(k.c); v=opts.judge(k.c).v; }catch(e){ continue; } if(!isFinite(x)) continue;
        const top=["y","c","n"].sort((a,b)=>t[b]-t[a])[0];
        pts.push({x,lean:(t.y+t.c/2)/n,n,v,real:k.real,top,t,q:(k.real&&k.c.question)||opts.show(k.c).q}); }
      const match=pts.filter(p=>p.top===p.v).length;
      if(!pts.length){ body.innerHTML=`<p class="peer-lock">No case has ${MIN_SHOW} answers yet${votes?` (${votes} answer${votes>1?"s":""} so far, across ${waiting} case${waiting>1?"s":""})`:""}. The chart fills in as more peers weigh in.</p>`; return; }
      body.innerHTML=`<div class="fig"><svg role="img" aria-label="Scatter plot of ${pts.length} cases: ${escH(opts.axis.label)} across, share of peers leaning to ${escH(L[0])} up, coloured by the calculator's verdict"></svg></div>
        <p class="legend small">${opts.options.map(o=>`<span><i style="background:${col[o.v]}"></i>Calculator: ${escH(o.label)}</span>`).join("")}<span><i class="ring"></i>Real case from a colleague</span></p>
        <p class="small">${pts.length} case${pts.length>1?"s":""} shown. On ${match} of them, peers’ most common answer was the same as the calculator’s.${waiting?` ${waiting} more ${waiting>1?"are":"is"} waiting for ${MIN_SHOW} answers.`:""}</p>`;
      const svg=body.querySelector("svg"), W=svg.clientWidth||640, H=320, m={l:54,r:18,t:16,b:44};
      let x0=Math.min(...pts.map(p=>p.x)), x1=Math.max(...pts.map(p=>p.x)); const pad=(x1-x0)*.08||Math.abs(x0)*.1||1; x0-=pad; x1+=pad;
      const X=v=>m.l+(v-x0)/(x1-x0)*(W-m.l-m.r), Y=v=>H-m.b-v*(H-m.t-m.b);
      let h="";
      for(const v of [0,.25,.5,.75,1]) h+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${m.l-8}" y="${Y(v)+4}" text-anchor="end">${v*100}%</text>`;
      const nT=Math.max(3,Math.floor(W/110)); for(let i=0;i<=nT;i++){ const v=x0+(x1-x0)*i/nT; h+=`<text x="${X(v)}" y="${H-m.b+18}" text-anchor="middle">${escH(opts.axis.fmt(v))}</text>`; }
      h+=`<text x="${(m.l+W-m.r)/2}" y="${H-6}" text-anchor="middle" class="axl">${escH(opts.axis.label)}</text>`;
      h+=`<text x="${m.l+4}" y="${m.t+10}" class="axl">↑ more “${escH(L[0])}”</text><text x="${m.l+4}" y="${H-m.b-6}" class="axl">↓ more “${escH(L[2])}”</text>`;
      for(const p of pts.sort((a,b)=>b.n-a.n)){ const rr=4+Math.min(8,Math.sqrt(p.n));
        h+=`<circle cx="${X(p.x)}" cy="${Y(p.lean)}" r="${rr}" fill="${col[p.v]}" fill-opacity=".8" stroke="${p.real?"var(--ink)":"#fff"}" stroke-width="${p.real?2.5:1}"><title>${escH(p.q)}: ${p.n} answers. ${opts.options.map(o=>`${o.label} ${Math.round(p.t[o.v]/p.n*100)}%`).join(", ")}. Calculator: ${escH(opts.options.find(o=>o.v===p.v).label)}.${p.real?" Real case.":""}</title></circle>`; }
      svg.setAttribute("viewBox",`0 0 ${W} ${H}`); svg.innerHTML=h;
    }catch(e){ body.innerHTML=`<p class="peer-lock">Couldn’t load peer answers right now.</p>`; }
    finally{ busy=false; if(again){ again=false; draw(); } }
  }
  return draw;
}
// Invite a colleague (after unlocking). Their sign-in is the verification: auth.js claims the invite for a new, verified
// account (claim_invite in invites.sql), and this browser counts the claims with invite_count. Shown only when sign-in
// and invites are both on (INVITE_ON in auth.js).
const fmtDate=t=>new Date(t).toLocaleDateString("en-CA",{year:"numeric",month:"long",day:"numeric"});
function inviteUI(after){
  const A=window.PMC_AUTH; if(!A||!A.invite||!PMC_DB.url||!after) { if(!inviteUI.wait){ inviteUI.wait=1; addEventListener("pmc-auth",()=>hasAccess()&&inviteUI(after)); } return; }
  let box=after.parentNode.querySelector(".invite");
  if(!box){ box=document.createElement("div"); box.className="invite"; after.after(box); }
  const url=inviteURL(), a=readAccess(), b=bonusOf(a), left=INVITE_MAX-b;
  box.innerHTML=`<p><b>Your access runs until ${fmtDate(accessEnd(a))}.</b> ${left>0?`Invite a colleague: when they sign up through your link and verify their account, you get 6 more months${b?"":` (for up to ${INVITE_MAX} colleagues)`}, and you can post your own cases for peer review.`:"You’ve had the most invite time there is. Thanks for spreading the word."}</p>`+
    (left>0?`<div class="inv-row"><input class="share-url" readonly value="${escH(url)}" aria-label="Your invite link"><button type="button" class="inv-copy">Copy link</button>${navigator.share?`<button type="button" class="inv-share">Share</button>`:""}</div>`:"")+
    `<p class="small">${b?`${b} colleague${b>1?"s have":" has"} joined through your link so far. `:""}Your link carries a random code, not your name. Nothing links it to your votes.</p>`;
  const msg=`I've been using these free calculators for Canadian doctors (house, incorporation, coast FI and more). Have a look: ${url}`;
  const cp=box.querySelector(".inv-copy"); if(cp) cp.onclick=()=>{ const i=box.querySelector("input"); i.select(); (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).catch(()=>document.execCommand("copy")); cp.textContent="Copied"; setTimeout(()=>cp.textContent="Copy link",2000); };
  const sh=box.querySelector(".inv-share"); if(sh) sh.onclick=()=>navigator.share({title:"mathMD",text:msg,url}).catch(()=>{});
  if(!inviteUI.asked){ inviteUI.asked=1;   // once per page: has anyone verified through this link?
    rpc("invite_count",{p_code:a.ref}).then(n=>{ const x=readAccess(); if(typeof n==="number"&&n!==(x.inv||0)){ x.inv=n; saveAccess(x); inviteUI(after); } }).catch(()=>{}); }
}
// Every input on the calculator's form, as [label, rounded value], for the peer-review case.
function formFacts(form){ const out=[], seen=new Set(); if(!form) return out;
  for(const el of form.elements){ const key=el.name||el.id; if(!key||seen.has(key)||el.type==="hidden"||el.type==="button"||el.tagName==="BUTTON"||el.closest("[hidden]")) continue; seen.add(key);
    let lab=null, val=null; const L=el.closest("label");
    if(el.type==="radio"){ const ch=form.querySelector(`input[name="${el.name}"]:checked`); if(!ch) continue; const lg=el.closest("fieldset")?.querySelector("legend"); lab=lg&&lg.textContent; val=ch.closest("label")?.textContent; }
    else if(el.type==="checkbox"){ lab=L&&(L.querySelector("span")||L).textContent; val=el.checked?"Yes":"No"; }
    else if(el.tagName==="SELECT"){ lab=L&&L.querySelector("span")?.textContent; val=el.selectedOptions[0]?.textContent; }
    else if(el.type==="range"){ const o=form.querySelector(`output[data-for="${el.name}"]`); lab=L&&L.querySelector("span")?.childNodes[0]?.textContent; val=o?o.textContent:el.value; }
    else if(el.inputMode==="text"){ const t=String(el.value).trim(); if(!t) continue; lab=L&&L.querySelector("span")?.textContent; val=t; }
    else { const n=parseFloat(String(el.value).replace(/[^0-9.\-]/g,"")); if(!Number.isFinite(n)) continue; lab=L&&L.querySelector("span")?.textContent; const r=roundMoney(n);
      val=el.step&&+el.step>=100||Math.abs(r)>=1000?(r<0?"−$":"$")+Math.abs(r).toLocaleString("en-CA"):String(r); }
    if(lab&&val!=null) out.push([lab.replace(/\s+/g," ").trim().slice(0,100),String(val).replace(/\s+/g," ").trim().slice(0,50)]); }
  return out.slice(0,30); }
function askUI(opts){
  if(!ASK_ON||!PMC_DB.url) return;
  // A big "Submit my case for peer review" button under the page intro: opens the ask box with the current inputs.
  if(!document.querySelector(".submit-case")){ const h=document.querySelector("header .wrap"); if(h){ const b=document.createElement("button");
    b.type="button"; b.className="submit-case"; b.innerHTML=`Submit my case for peer review <span>Anonymous. Other doctors vote on it.</span>`;
    b.onclick=()=>{ const tool=$("#tool"), box=tool&&tool.querySelector(".ask"); if(!box) return; tool.classList.add("asking");
      const btn=box.querySelector(".ask-btn"); if(btn&&!btn.hidden) btn.click(); box.scrollIntoView({behavior:"smooth",block:"center"}); };
    h.classList.add("has-submit"); h.prepend(b); } }
  // Signed-in visitors don't get the header button (the "Ask your peers" box under the results stays)
  { const hideIfSignedIn=()=>{ if(!(window.PMC_AUTH&&PMC_AUTH.user)) return; document.querySelector("header .submit-case")?.remove(); document.querySelector("header .wrap.has-submit")?.classList.remove("has-submit"); };
    hideIfSignedIn(); addEventListener("pmc-auth",hideIfSignedIn); }
  const run=()=>{
    const out=$("#tool .out"); if(!out||out.querySelector(".ask")) return;
    const box=document.createElement("div"); box.className="ask";
    const mine=myCases().filter(m=>m.tool===opts.key);
    box.innerHTML=`<div class="ask-top"><div><b>Still not sure? Ask your peers.</b><span>Send your case anonymously. You’ll get the calculator’s answer now, and peers’ votes and notes once it’s live.</span></div><button type="button" class="ask-btn">Ask about my case</button></div><div class="ask-form" hidden></div>`+(mine.length?`<p class="small ask-mine">Your cases: `+mine.map((m,i)=>`<a href="${location.pathname}#mycase=${encodeURIComponent(m.token)}">case ${i+1}</a>`).join(" · ")+`</p>`:"");
    const adv=out.querySelector(".share")||out.querySelector(".advice")||out.querySelector(".verdict"); (adv||out.firstChild).after(box);
    const form=box.querySelector(".ask-form");
    let c=null;
    const facts=()=>{ const F=formFacts($("#f")); return F.length?F:opts.show(c).facts.concat(splitFacts(c)); };
    const dl=()=>facts().map(f=>`<div><dt>${escH(f[0])}</dt><dd>${escH(f[1])}</dd></div>`).join("");
    // Keep the preview in step with the calculator: change a number on the left and the case updates.
    const refresh=()=>{ if(form.hidden||!form.querySelector(".ask-facts")) return; c=opts.mine(); c._facts=formFacts($("#f"));
      form.querySelector(".ask-facts").innerHTML=dl(); const q=form.querySelector(".ask-q"); if(q&&q.dataset.auto==="1") q.value=opts.show(c).q; };
    const fm=$("#f"); if(fm){ fm.addEventListener("input",()=>setTimeout(refresh)); fm.addEventListener("change",()=>setTimeout(refresh)); }
    box.querySelector(".ask-btn").onclick=()=>{
      c=opts.mine(); c._facts=formFacts($("#f")); const s=opts.show(c);
      form.hidden=false; box.querySelector(".ask-btn").hidden=true;
      form.innerHTML=`<label><span>Your question</span><input class="ask-q" maxlength="200" data-auto="1" value="${escH(s.q)}"></label>
<label><span>Anything they should know? (optional)</span><textarea class="ask-n" rows="3" maxlength="400" placeholder="e.g. planning a second child in two years. No names, places or anything that could identify you."></textarea></label>
<p class="small">Your peers will see only this, with your numbers rounded. Change anything on the left and it updates here.</p><dl class="ask-facts">${dl()}</dl>
<span class="ask-name"></span><p class="small">A person reviews every case before it appears. Unless you show your name, nothing links it to you.</p>
<div class="ask-acts"><button type="button" class="ask-send">Send my case</button><button type="button" class="ask-cancel">Cancel</button></div><div class="ask-res" aria-live="polite"></div>`;
      myName().then(nm=>{ const x=form.querySelector(".ask-name"); if(x) x.innerHTML=nameTick("ask-named",nm); });
      form.querySelector(".ask-q").oninput=function(){ this.dataset.auto="0"; };
      form.querySelector(".ask-cancel").onclick=()=>{ $("#tool").classList.remove("asking"); form.hidden=true; form.innerHTML=""; box.querySelector(".ask-btn").hidden=false; };
      form.querySelector(".ask-send").onclick=async e=>{
        const b=e.target, res=form.querySelector(".ask-res"), q=form.querySelector(".ask-q").value.trim(), nt=form.querySelector(".ask-n").value.trim();
        b.disabled=true; res.textContent="Sending…"; c=opts.mine(); c._facts=formFacts($("#f")); if(GATE_ON){ inviteURL(); c._ref=readAccess().ref; c._ans=answeredCount(); }
        try{
          const named=!!form.querySelector(".ask-named:checked"), body={p_tool:opts.key,p_data:c,p_question:q,p_note:nt};
          let r; if(named&&window.PMC_AUTH&&PMC_AUTH.sb){ const x=await PMC_AUTH.sb.rpc("submit_case",Object.assign(body,{p_named:true})); if(x.error) throw x.error; r=x.data; } else r=await rpc("submit_case",body);
          const L=myCases(); L.push({tool:opts.key,token:r.token,num:r.num,at:Date.now(),ans:c._ans}); localStorage.setItem("pmc-mycases",JSON.stringify(L));
          const signedIn=!!(window.PMC_AUTH&&PMC_AUTH.user), wasLocked=!hasAccess();
          if(signedIn&&wasLocked){ grantAccess("sub:"+r.token.slice(0,8)); const t=$("#tool"); t.classList.remove("locked","asking"); const g=t.querySelector(".gprog"); if(g) g.innerHTML=progressHTML(); }
          const j=opts.judge(c), lab=opts.options.find(o=>o.v===j.v).label, url=location.origin+location.pathname+"#mycase="+r.token;
          form.innerHTML=`<div class="ask-done"><p><b>The calculator’s answer: ${escH(lab.replace(/[.…]+$/,""))}.</b> ${escH(j.text)}</p><p><b>Your case is in.</b> It goes live after review, and your peers will see it first.</p><div class="ready-box"></div><p>Keep this <b>private</b> link (just for you) to see how they vote and what they say:</p><input class="share-url my-url" readonly value="${escH(url)}"><p class="small">It’s also saved on this browser under “Your cases”.</p>${r.num?shareBox(r.num,q):""}${signedIn&&wasLocked?`<p><b>Thanks for sharing your case. Every tool is now unlocked.</b></p>`:""}</div>`;
          form.querySelector(".my-url").onclick=function(){ this.select(); }; if(r.num) wireShare(form,r.num,q); if(GATE_ON) readyList(form.querySelector(".ready-box"));
        }catch(err){ res.textContent="Couldn’t send right now. Please try again in a minute."; b.disabled=false; }
      };
    };
  };
  document.readyState==="loading"?document.addEventListener("DOMContentLoaded",()=>setTimeout(run)):setTimeout(run);
  myCaseView(opts);
}
// The submitter's private page: #mycase=<token>
async function myCaseView(opts){
  const m=location.hash.match(/^#mycase=([0-9a-f-]{36})$/i); if(!m) return;
  const host=$("#practice .wrap"); if(!host) return;
  const p=document.createElement("div"); p.className="mycase"; p.textContent="Loading your case…"; host.prepend(p);
  try{
    const r=await rpc("my_case",{p_token:m[1]});
    if(!r||r.tool!==opts.key){ p.textContent="We couldn’t find that case."; return; }
    const tot=r.y+r.c+r.n, s=opts.show(r.data), cols={y:"var(--green)",c:"var(--amber)",n:"var(--red)"};
    const st=r.status==="approved"?(tot>=MIN_SHOW?`<p><b>What ${tot} peers said:</b></p>`+opts.options.map(o=>`<div class="vrow"><span>${escH(o.label)}</span><div class="track"><div class="fill" style="width:${r[o.v]/tot*100}%;height:100%;background:${cols[o.v]}"></div></div><span class="num">${Math.round(r[o.v]/tot*100)}%</span></div>`).join(""):`<p>It’s live. ${tot} peer${tot===1?" has":"s have"} answered so far; the split shows once ${MIN_SHOW} have.</p>`)
      :r.status==="pending"?"<p>Waiting for review. Check back soon.</p><div class=\"ready-box\"></div>":"<p>This case wasn’t published, usually because it could identify someone or wasn’t a money question.</p>";
    const notes=(r.notes||[]).filter(n=>n&&(typeof n==="string"||n.note));
    p.innerHTML=`<h3>Your case</h3><p class="q">${escH(r.question||s.q)}</p>${st}`+(r.num&&r.status!=="rejected"?shareBox(r.num,r.question||""):"")+(notes.length?`<p><b>What peers said it depends on:</b></p><ul>${notes.map(n=>typeof n==="string"?`<li>${escH(n)}</li>`:`<li>${escH(n.note)}${n.author?` <span class="small">(${escH(n.author)})</span>`:""}</li>`).join("")}</ul>`:"")+`<p class="small">Only people with this link can see this page. Doctors’ answers are opinions, not advice, and the majority isn’t automatically right.</p>`;
    if(r.num&&r.status!=="rejected") wireShare(p,r.num,r.question||""); const rb=p.querySelector(".ready-box"); if(rb&&GATE_ON) readyList(rb);
  }catch(e){ p.textContent="Couldn’t load your case right now."; }
}

// Advice warning under each page's main result
(function(){
  const PRO={
    "index":"Before you buy, talk to a mortgage broker or lender and a fee-only financial planner.",
    "incorporate":"Talk to an accountant and a lawyer who work with physicians before you incorporate.",
    "salary-dividend":"Have your accountant set your actual pay mix.",
    "leave":"Confirm your benefit with your provincial program or employer, and check your insurance, before you plan around it.",
    "coastfi":"Have a fee-only financial planner check your plan before you cut back.",
    "parttime":"Have a fee-only financial planner check your plan, and check your disability insurance, before you cut back.",
    "drawdown":"Have a fee-only financial planner check your plan before you retire or change your spending.",
    "fees":"A fee-only financial planner can help you compare options before you move money.",
    "loc":"Check with your lender and a fee-only financial planner before you change your plan.",
    "resp":"Check grant details with your RESP provider.",
    "shift":"Your accountant can confirm your actual tax rate.",
    "donate":"Check with your accountant before donating securities, especially from a corporation, and keep official receipts."
  };
  const add=()=>{
    const v=document.querySelector(".verdict"); if(!v||document.querySelector(".advice")) return;
    const page=(location.pathname.split("/").pop()||"index.html").replace(".html","")||"index";
    const p=document.createElement("p"); p.className="advice";
    p.innerHTML="<b>Not financial, tax or legal advice.</b> "+(PRO[page]||"Talk to a qualified professional before acting.");
    v.after(p);
    shareUI(p);
  };
  document.readyState==="loading"?document.addEventListener("DOMContentLoaded",add):add();
})();

// The share button was removed (2026-12-12). Links shared earlier still open, with a note.
function shareUI(after){
  if(!window.PMC_SHARE) return;
  if(SHARED){
    const n=document.createElement("div"); n.className="shared-note"; n.setAttribute("role","status");
    n.innerHTML=`<span>You’re looking at numbers someone shared with you.</span><button type="button" class="sn-keep">Keep these</button><button type="button" class="sn-mine">Use my own numbers</button>`;
    const host=document.querySelector("#tool")||document.querySelector("main .wrap"); host.parentNode.insertBefore(n,host);
    n.querySelector(".sn-mine").onclick=()=>location.replace(location.pathname+location.search);
    n.querySelector(".sn-keep").onclick=()=>{ SHARED=null; PMC_SHARE.keep(); history.replaceState(null,"",location.pathname+location.search); n.remove(); };
  }
}

// Advisor review status, shown under each calculator's intro. Set a page to {on:"2027-01-15"} (and optionally who:"…")
// once a fee-for-service financial advisor has checked it. Until then the page says plainly that it hasn't been reviewed.
// Tools that are always open (no "answer a case" gate). The house, incorporation, parental leave, Coast FI and Part-time FI
// results stay behind the gate (practiceGate). Shown as a "Free to use" tag on the page and on the Other list.
const GATED_TOOLS=["index.html","incorporate.html","leave.html","coastfi.html","parttime.html"];
const FREE_TOOLS=["yearswork.html","tax.html","shift.html","donate.html","drawdown.html","fees.html","loc.html","resp.html","salary-dividend.html","compound.html"];
const SOON_TOOLS=["drawdown.html","yearswork.html"];   // on hold while the math is rechecked: no review line or Free tag, "Coming soon" on the Other list
const REVIEW={"index.html":null,"incorporate.html":null,"leave.html":null,"coastfi.html":null,"parttime.html":null,"drawdown.html":null,
  "fees.html":null,"loc.html":null,"donate.html":null,"resp.html":null,"salary-dividend.html":null,"tax.html":null,"shift.html":null,"compound.html":null,"yearswork.html":null};
(function(){
  const page=location.pathname.split("/").pop()||"index.html"; if(!(page in REVIEW)) return;
  if(SOON_TOOLS.includes(page)){   // on hold: hide the calculator and say so
    const m=document.querySelector("main"); if(m){ m.hidden=true; m.insertAdjacentHTML("beforebegin",`<section class="band"><div class="wrap"><div class="panel soon-panel"><h2>Coming soon</h2><p>We’re double-checking the math on this calculator before it goes live. <a href="other.html">See the other calculators</a>.</p></div></div></section>`); }
    return; }
  const anchor=document.querySelector("h1~.lede")||document.querySelector("h1"); if(!anchor) return;
  const r=REVIEW[page], p=document.createElement("p"); p.className="review "+(r?"done":"todo");
  p.innerHTML=r?`<b>✓ Reviewed by a fee-for-service financial advisor</b>${r.who?` (${escH(r.who)})`:""} on ${escH(fmtDate(r.on+"T12:00"))}.`
    :`<b>Not yet reviewed by a financial advisor.</b> The math is checked against published 2026 tax rates and figures, but no fee-for-service advisor has reviewed this calculator yet.`;
  anchor.after(p);
  if(FREE_TOOLS.includes(page)){ const h=document.querySelector("h1"); if(h) h.insertAdjacentHTML("beforebegin",`<span class="free-tag">Free to use</span>`); }
})();

// News sign-up box in every footer (news.sql). Express consent: the box must be ticked; nothing is sent from the site.
// The list lives in Supabase (news_signups, admin-only) until the owner picks a mail service.
(function(){
  const foot=document.querySelector(".sitefoot .wrap"); if(!foot||location.pathname.endsWith("admin.html")) return;
  const box=document.createElement("form"); box.className="news-box"; box.setAttribute("aria-label","Sign up for news");
  box.innerHTML=`<div class="nb-h"><b>Get mathMD news</b><span>New calculators and community results, about once a month.</span></div>
   <div class="nb-row"><input type="email" name="email" required autocomplete="email" placeholder="you@example.com" aria-label="Email address"><button type="submit">Sign up</button></div>
   <label class="nb-ok"><input type="checkbox" name="ok" required> Yes, email me mathMD news. I can unsubscribe any time.</label>
   <p class="nb-msg" role="status"></p>`;
  foot.prepend(box);
  box.onsubmit=async e=>{ e.preventDefault(); const m=box.querySelector(".nb-msg"), b=box.querySelector("button");
    const email=box.email.value.trim(); if(!box.ok.checked){ m.textContent="Tick the box to agree to emails."; return; }
    b.disabled=true; m.textContent="Signing you up…";
    try{ const r=await fetch(PMC_DB.url+"/rest/v1/rpc/news_signup",{method:"POST",headers:Object.assign({"Content-Type":"application/json"},dbHeaders()),
           body:JSON.stringify({p_email:email,p_page:(location.pathname.split("/").pop()||"index.html")})});
      const t=r.ok?await r.json():null;
      if(t==="ok"){ box.innerHTML=`<p class="nb-done"><b>You’re on the list.</b> Thanks. We’ll only email you mathMD news, and every email has an unsubscribe link.</p>`; }
      else if(t==="invalid"){ m.textContent="That email doesn’t look right."; b.disabled=false; }
      else { m.textContent="Sign-up isn’t working right now. Please try again later."; b.disabled=false; }
    }catch(err){ m.textContent="Couldn’t reach the server. Please try again."; b.disabled=false; }
  };
})();

// Phones: the calculator pills scroll sideways; bring the current page's pill into view
(function(){ const go=()=>{ const row=document.querySelector(".sitenav .nav-links"), cur=row&&row.querySelector("a[aria-current=page]");
  if(cur&&row.scrollWidth>row.clientWidth) row.scrollLeft=Math.max(0,cur.offsetLeft-row.offsetLeft-16); };
  document.readyState==="loading"?document.addEventListener("DOMContentLoaded",go):go(); })();

// Someone opened a colleague's invite link (?invite=code): record the visit once, unless it's this browser's own link.
// It lets the colleague's submitted case go live (case_gate.sql). Runs before auth.js removes the code from the address.
(function(){ try{ const c=new URLSearchParams(location.search).get("invite"); if(!c||!/^[a-z0-9]{10}$/.test(c)||!PMC_DB.url) return;   // not GATE_ON: a first-time visitor has no feature flags yet
  if(c===readAccess().ref||localStorage.getItem("pmcx-visited")===c) return;
  rpc("invite_visit",{p_code:c,p_visitor:voterId()}).then(()=>localStorage.setItem("pmcx-visited",c)).catch(()=>{}); }catch(e){} })();
