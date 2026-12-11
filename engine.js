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
  let fed = Math.max(0, brackets(ti,T.fed) - (T.fedBPA+extraCredit)*T.fed[0][1]) - g*T.fedDTC;
  let onb = Math.max(0, brackets(ti,T.on) - (T.onBPA+extraCredit)*T.on[0][1]);
  const sur = Math.max(0,onb-T.sur1[0])*T.sur1[1] + Math.max(0,onb-T.sur2[0])*T.sur2[1];
  const on = Math.max(0, onb + sur - g*T.onDTC);
  return Math.max(0,fed) + on + healthPremium(ti);
}
function cppSelf(net){ const b=Math.max(0,Math.min(net,T.ympe)-T.cppExempt)*T.cppBase, e=Math.max(0,Math.min(net,T.yampe)-T.ympe)*T.cpp2; return b+e; }
// solve for x where f(x)=target, f increasing
function solve(f, target, lo=0, hi=5e6){ for(let i=0;i<70;i++){ const m=(lo+hi)/2; if(f(m)<target) lo=m; else hi=m; } return (lo+hi)/2; }
const money = v => (v<0?"−":"")+"$"+Math.round(Math.abs(v)).toLocaleString("en-CA");
const kmoney = v => { const a=Math.abs(v), s=v<0?"−":""; return a>=1e6? s+"$"+(a/1e6).toFixed(a>=1e7?1:2)+"M" : a>=1e4? s+"$"+Math.round(a/1e3)+"k" : money(v); };
const pct = v => (v*100).toFixed(v<.1&&v>-.1?1:0)+"%";
const $ = s => document.querySelector(s);
function readForm(form){ const o={}; for(const el of form.elements){ if(!el.name) continue; o[el.name]= el.type==="checkbox"? el.checked : el.tagName==="SELECT"? el.value : parseFloat(el.value)||0; } return o; }
function persist(form, key, update){
  try{ const s=JSON.parse(localStorage.getItem(key)||"{}"); for(const el of form.elements){ if(el.name && s[el.name]!==undefined){ if(el.type==="checkbox") el.checked=s[el.name]; else el.value=s[el.name]; } } }catch(e){}
  const run=()=>{ const v={}; for(const el of form.elements){ if(el.name) v[el.name]= el.type==="checkbox"?el.checked:el.value; } try{localStorage.setItem(key,JSON.stringify(v));}catch(e){} update(); };
  form.addEventListener("input",run); form.addEventListener("change",run); form.addEventListener("submit",e=>e.preventDefault()); update();
}
function setForm(form, vals){ for(const [k,v] of Object.entries(vals)){ const el=form.elements[k]; if(!el) continue; if(el.type==="checkbox") el.checked=v; else el.value=v; } form.dispatchEvent(new Event("change")); }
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
  for(const v of nice(x0,x1,Math.max(3,Math.floor(W/90))).filter(v=>Number.isInteger(v))) h+=`<text x="${X(v)}" y="${H-m.b+20}" text-anchor="middle">${(opts.xfmt||String)(v)}</text>`;
  if(opts.zero && y0<0) h+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--ink)"/>`;
  for(const mk of opts.marks||[]) h+=`<line x1="${X(mk.x)}" x2="${X(mk.x)}" y1="${m.t}" y2="${H-m.b}" stroke="var(--mute)" class="dash"/><text x="${X(mk.x)+4}" y="${m.t+12}">${mk.label}</text>`;
  for(const s of series){
    if(s.area){ h+=`<path d="M${X(s.pts[0][0])},${Y(Math.max(y0,0))} ${s.pts.map(p=>`L${X(p[0])},${Y(p[1])}`).join(" ")} L${X(s.pts.at(-1)[0])},${Y(Math.max(y0,0))}Z" fill="${s.color}" opacity=".14"/>`; }
    h+=`<path d="${s.pts.map((p,i)=>(i?"L":"M")+X(p[0])+","+Y(p[1])).join(" ")}" fill="none" stroke="${s.color}" stroke-width="${s.w||2.5}" ${s.dash?'class="dash"':''}/>`;
  }
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`); svg.innerHTML=h;
}
