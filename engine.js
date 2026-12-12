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
  let on = Math.max(0, onb + sur - g*T.onDTC);
  on = Math.max(0, on - Math.max(0, 2*300 - on));   // Ontario tax reduction (basic amount ~$300 in 2026)
  return Math.max(0,fed) + on + healthPremium(ti);
}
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
    if(s.area){ h+=`<path d="M${X(s.pts[0][0])},${Y(Math.max(y0,0))} ${s.pts.map(p=>`L${X(p[0])},${Y(p[1])}`).join(" ")} L${X(s.pts.at(-1)[0])},${Y(Math.max(y0,0))}Z" fill="${s.fill||s.color}" opacity="${s.fill?1:.14}"/>`; }
    h+=`<path d="${s.pts.map((p,i)=>(i?"L":"M")+X(p[0])+","+Y(p[1])).join(" ")}" fill="none" stroke="${s.color}" stroke-width="${s.w||2.5}" ${s.dash?'class="dash"':''}/>`;
  }
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`); svg.innerHTML=(opts.defs?`<defs>${opts.defs}</defs>`:"")+h;
  return {X,Y,W,H,m,x0,x1,y0,y1};
}
// Seeded random numbers, so example cases are the same for every visitor.
function seeded(a){ return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; }
const escH=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// Community answers. Paste your Supabase project URL and its public "anon" key to switch voting on.
// Until then, votes stay in each visitor's browser and no community numbers are shown.
const PMC_DB={url:"https://hwsnjijmyajvjesegfqs.supabase.co",key:"sb_publishable_NiP7TvW61AEtVGP8_QMWXQ_mxG7X94a"};
const dbHeaders=()=>Object.assign({apikey:PMC_DB.key},PMC_DB.key.startsWith("eyJ")?{Authorization:"Bearer "+PMC_DB.key}:{});
const MIN_SHOW=5; // show the community split once a case has this many votes
function voterId(){ try{ let v=localStorage.getItem("pmc-voter"); if(!v){ v=crypto.randomUUID(); localStorage.setItem("pmc-voter",v); } return v; }catch(e){ return crypto.randomUUID(); } }
async function sendVote(tool,id,vote){
  if(!PMC_DB.url) return;
  try{ await fetch(PMC_DB.url+"/rest/v1/votes",{method:"POST",headers:Object.assign(dbHeaders(),{"Content-Type":"application/json",Prefer:"return=minimal"}),body:JSON.stringify({tool,case_id:id,vote,voter:voterId()})}); }catch(e){}
}
async function sendNote(tool,id,note){
  if(!PMC_DB.url) return false;
  try{ const r=await fetch(PMC_DB.url+"/rest/v1/feedback",{method:"POST",headers:Object.assign(dbHeaders(),{"Content-Type":"application/json",Prefer:"return=minimal"}),body:JSON.stringify({tool,case_id:id,vote:"c",note:note.slice(0,500),voter:voterId()})});
    return r.ok||r.status===409; }catch(e){ return false; }
}
async function getTally(tool,id){
  if(!PMC_DB.url) return null;
  try{ const r=await fetch(`${PMC_DB.url}/rest/v1/vote_counts?tool=eq.${encodeURIComponent(tool)}&case_id=eq.${id}&select=y,c,n`,{headers:dbHeaders()});
    const j=await r.json(); const t=j[0]||{y:0,c:0,n:0}; return {y:+t.y,c:+t.c,n:+t.n}; }catch(e){ return null; }
}
// Give-to-get: answer 3 example cases (on any tool) to unlock every result and the community answers for a year.
const ACCESS_KEY="pmc-access", ACCESS_NEED=3, ACCESS_DAYS=365;
function readAccess(){
  let a={ids:[],at:0}; try{ a=Object.assign(a,JSON.parse(localStorage.getItem(ACCESS_KEY)||"{}")); }catch(e){}
  if(!a.migrated){ // credit answers given under the old one-case-per-tool gate
    for(const k of ["afford","inc","leave","coast"]){ try{ const o=JSON.parse(localStorage.getItem("pmc-g-"+k)||"{}"); for(let i=0;i<Math.min(o.v||0,ACCESS_NEED);i++) a.ids.push(k+":prev"+i); }catch(e){} }
    a.migrated=1; if(a.ids.length>=ACCESS_NEED && !a.at) a.at=Date.now(); saveAccess(a);
  }
  if(a.at && !localStorage.getItem("pmc-signedin") && Date.now()-a.at>ACCESS_DAYS*864e5){ a.ids=[]; a.at=0; saveAccess(a); }   // yearly renewal
  return a;
}
function saveAccess(a){ try{ localStorage.setItem(ACCESS_KEY,JSON.stringify(a)); }catch(e){} }
const hasAccess=()=>readAccess().ids.length>=ACCESS_NEED;
function countAnswer(tool,id){ const a=readAccess(), k=tool+":"+id; if(!a.ids.includes(k)){ a.ids.push(k); if(a.ids.length>=ACCESS_NEED && !a.at) a.at=Date.now(); saveAccess(a); } return a.ids.length; }
function progressHTML(){ const n=Math.min(readAccess().ids.length,ACCESS_NEED);
  return `<span class="prog" role="img" aria-label="${n} of ${ACCESS_NEED} cases answered">`+Array.from({length:ACCESS_NEED},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")+`</span> ${n>=ACCESS_NEED?"Access unlocked":`${n} of ${ACCESS_NEED} completed`}`; }
// opts: key, cases[], options:[{v,label,cls}], show(case)->{q,facts:[[label,value]],note}, judge(case)->{v,text}
function practiceGate(opts){
  const tool=$("#tool"), card=$("#gcase"), score=$("#gscore"), K="pmc-g-"+opts.key;
  let st={i:0,v:0,agree:0}; try{ st=Object.assign(st,JSON.parse(localStorage.getItem(K)||"{}")); }catch(e){}
  const save=()=>{ try{localStorage.setItem(K,JSON.stringify(st));}catch(e){} };
  tool.querySelector(".out").insertAdjacentHTML("afterbegin",`<div class="gate"><div class="gbox"><p>Weigh in on 3 doctor cases to unlock your results</p><span class="small gprog"></span><a href="#practice">Answer a case</a><span class="small">About a minute. Unlocks every tool for a year.</span></div></div>`);
  const unlock=()=>{ const ok=hasAccess(); tool.classList.toggle("locked",!ok); const g=tool.querySelector(".gprog"); if(g) g.innerHTML=progressHTML(); };
  function render(voted){
    const c=opts.cases[st.i%opts.cases.length], s=opts.show(c);
    let h=`<p class="small">Example ${st.i%opts.cases.length+1} of ${opts.cases.length}</p><p class="q">${escH(s.q)}</p><dl>`+s.facts.map(f=>`<div><dt>${escH(f[0])}</dt><dd>${escH(f[1])}</dd></div>`).join("")+`</dl>`+(s.note?`<p class="small">${escH(s.note)}</p>`:"");
    if(!voted) h+=`<div class="vote">`+opts.options.map(o=>`<button class="${o.cls}" data-v="${o.v}">${escH(o.label)}</button>`).join("")+`</div><button type="button" class="gskip" id="gskip">Skip this one, show me another</button>`;
    else { const j=opts.judge(c), lab=opts.options.find(o=>o.v===j.v).label;
      h+=`<div class="reveal"><p><b>${voted===j.v?"You matched the calculator.":"The calculator disagrees."}</b> It says <b>${escH(lab)}</b>. ${escH(j.text)}</p>${voted==="c"?`<label class="fb"><span>What’s the “but”? Tell other doctors what it depends on.</span><textarea id="gnote" rows="3" maxlength="500" placeholder="e.g. only if they keep 6 months of cash after closing"></textarea></label><button id="gsend" type="button">Share note</button><span id="gsent" class="small" aria-live="polite"></span>`:""}<div id="gcomm" class="small">${!hasAccess()?`Answer ${ACCESS_NEED-Math.min(ACCESS_NEED,readAccess().ids.length)} more to see what other doctors said.`:PMC_DB.url?"Loading what other doctors said…":"Community answers open soon."}</div></div><button class="pri" id="gnext" style="margin-top:10px">Next case</button>`; }
    card.innerHTML=h;
    score.innerHTML=`<span class="gprog2">${progressHTML()}</span>`+(st.v?`<br>On this tool you’ve answered ${st.v} case${st.v>1?"s":""} and matched the calculator ${st.agree} time${st.agree===1?"":"s"}.`:"");
  }
  card.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;
    if(b.id==="gnext"||b.id==="gskip"){ st.i++; save(); render(false); return; }
    if(b.id==="gsend"){ const t=$("#gnote").value.trim(), out=$("#gsent");
      if(t.length<3){ out.textContent="Add a few words first."; return; }
      b.disabled=true; out.textContent="Sending…";
      sendNote(opts.key,st.i%opts.cases.length,t).then(ok=>{ out.textContent=ok?"Thanks: your note helps the next doctor with this question.":"Couldn’t send right now. Please try again."; if(!ok) b.disabled=false; else $("#gnote").disabled=true; });
      return; }
    const id=st.i%opts.cases.length, j=opts.judge(opts.cases[id]); st.v++; if(b.dataset.v===j.v) st.agree++; save(); countAnswer(opts.key,id); render(b.dataset.v); unlock();
    community(id,b.dataset.v); });
  async function community(id,mine){
    if(!PMC_DB.url) return;
    await sendVote(opts.key,id,mine); if(!hasAccess()) return; const t=await getTally(opts.key,id), el=$("#gcomm"); if(!el) return;
    if(!t){ el.textContent="Couldn’t load community answers right now."; return; }
    const tot=t.y+t.c+t.n;
    if(tot<MIN_SHOW){ el.textContent=`${tot} doctor${tot===1?" has":"s have"} answered this case so far. The split shows once ${MIN_SHOW} have.`; return; }
    const cols={y:"var(--green)",c:"var(--amber)",n:"var(--red)"};
    el.innerHTML=`<p><b>What ${tot} doctors said:</b></p>`+opts.options.map(o=>`<div class="vrow"><span>${escH(o.label)}</span><div class="track"><div class="fill" style="width:${t[o.v]/tot*100}%;height:100%;background:${cols[o.v]}"></div></div><span class="num">${Math.round(t[o.v]/tot*100)}%</span></div>`).join("");
  }
  unlock(); render(false);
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
    "donate":"Check with your accountant before donating shares, especially from a corporation, and keep official receipts."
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

// "Share these numbers" under each result, and a note when someone opens a shared link
function shareUI(after){
  if(!window.PMC_SHARE) return;
  const box=document.createElement("div"); box.className="share";
  box.innerHTML=`<button type="button" class="share-btn"><svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M10 3v9M6.5 6.5 10 3l3.5 3.5M4 11v4.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>Share these numbers</button><span class="share-s" aria-live="polite">The link carries the numbers on this page, so a colleague sees the same case. Nothing is stored by us.</span>`;
  after.after(box);
  const st=box.querySelector(".share-s");
  box.querySelector("button").onclick=async()=>{
    const url=location.href.split("#")[0]+"#s="+encodeVals(PMC_SHARE.get()), title=document.title.split(" · ")[0];
    if(navigator.share && matchMedia("(pointer:coarse)").matches){ try{ await navigator.share({title,text:"Try these numbers:",url}); return; }catch(e){ if(e&&e.name==="AbortError") return; } }
    try{ await navigator.clipboard.writeText(url); st.textContent="Link copied. Paste it into a text, email or chat."; }
    catch(e){ st.innerHTML=""; const i=document.createElement("input"); i.value=url; i.className="share-url"; i.readOnly=true; st.append("Copy this link: ",i); i.select(); }
  };
  if(SHARED){
    const n=document.createElement("div"); n.className="shared-note"; n.setAttribute("role","status");
    n.innerHTML=`<span>You’re looking at numbers someone shared with you.</span><button type="button" class="sn-keep">Keep these</button><button type="button" class="sn-mine">Use my own numbers</button>`;
    const host=document.querySelector("#tool")||document.querySelector("main .wrap"); host.parentNode.insertBefore(n,host);
    n.querySelector(".sn-mine").onclick=()=>location.replace(location.pathname+location.search);
    n.querySelector(".sn-keep").onclick=()=>{ SHARED=null; PMC_SHARE.keep(); history.replaceState(null,"",location.pathname+location.search); n.remove(); };
  }
}
