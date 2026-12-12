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
  (window.PMC_GATES=window.PMC_GATES||{})[opts.key]=opts;
  const P=window.PMC_POLLS&&PMC_POLLS[opts.key];   // headings, answer labels, notes and headlines edited in cases.js
  if(P){
    if(P.options) opts.options=opts.options.map((o,i)=>Object.assign({},o,{label:P.options[i]||o.label}));
    const h=document.querySelector("#practice h2"); if(h&&P.heading) h.textContent=P.heading;
    const sh=opts.autoShow=opts.show; opts.show=c=>{ const s=sh(c); if(c&&c.q) s.q=c.q; if(P.note&&opts.cases.includes(c)) s.note=P.note; return s; };
  }
  const tool=$("#tool"), card=$("#gcase"), score=$("#gscore"), K="pmc-g-"+opts.key;
  let st={i:0,v:0,agree:0}; try{ st=Object.assign(st,JSON.parse(localStorage.getItem(K)||"{}")); }catch(e){}
  const save=()=>{ try{localStorage.setItem(K,JSON.stringify(st));}catch(e){} };
  let real=[], cur=null; const seen=new Set(st.done||[]);
  const pick=()=>{ const r=real.find(x=>!seen.has(x.id)); if(r) return r; const i=st.i%opts.cases.length; return {id:i,c:opts.cases[i],idx:i}; };
  tool.querySelector(".out").insertAdjacentHTML("afterbegin",`<div class="gate"><div class="gbox"><p>Weigh in on 3 peer cases to unlock your results</p><span class="small gprog"></span><a href="#practice">Answer a case</a><span class="small">About a minute. Unlocks every tool for a year.</span><p class="gor" hidden>or <button type="button" class="glink">sign in and submit your own case for peer review</button></p></div></div>`);
  gateAsk(opts);
  const unlock=()=>{ const ok=hasAccess(); tool.classList.toggle("locked",!ok); const g=tool.querySelector(".gprog"); if(g) g.innerHTML=progressHTML(); };
  function render(voted){
    if(!voted) cur=pick(); const c=cur.c, s=opts.show(c), isReal=cur.idx===undefined;
    let h=(isReal?`<p class="small real-tag">Real case, submitted anonymously</p>`:`<p class="small">Example ${cur.idx+1} of ${opts.cases.length} (invented)</p>`)+`<p class="q">${escH(isReal&&cur.question?cur.question:s.q)}</p>`+(isReal&&cur.note?`<p class="small">They add: “${escH(cur.note)}”</p>`:"")+`<dl>`+s.facts.concat(splitFacts(c)).map(f=>`<div><dt>${escH(f[0])}</dt><dd>${escH(f[1])}</dd></div>`).join("")+`</dl>`+(s.note?`<p class="small">${escH(s.note)}</p>`:"");
    if(!voted) h+=`<div class="vote">`+opts.options.map(o=>`<button class="${o.cls}" data-v="${o.v}">${escH(o.label)}</button>`).join("")+`</div><button type="button" class="gskip" id="gskip">Skip this one, show me another</button>`;
    else { const j=opts.judge(c), lab=opts.options.find(o=>o.v===j.v).label;
      h+=`<div class="reveal"><p><b>${voted===j.v?"You matched the calculator.":"The calculator disagrees."}</b> It says <b>${escH(lab)}</b>. ${escH(j.text)}</p>${voted==="c"?`<label class="fb"><span>What’s the “but”? Tell your peers what it depends on.</span><textarea id="gnote" rows="3" maxlength="500" placeholder="e.g. only if they keep 6 months of cash after closing"></textarea></label><button id="gsend" type="button">Share note</button><span id="gsent" class="small" aria-live="polite"></span>`:""}<div id="gcomm" class="small">${!hasAccess()?`Answer ${ACCESS_NEED-Math.min(ACCESS_NEED,readAccess().ids.length)} more to see what your peers said.`:PMC_DB.url?"Loading what your peers said…":"Community answers open soon."}</div></div><button class="pri" id="gnext" style="margin-top:10px">Next case</button>`; }
    card.innerHTML=h;
    score.innerHTML=`<span class="gprog2">${progressHTML()}</span>`+(st.v?`<br>On this tool you’ve answered ${st.v} case${st.v>1?"s":""} and matched the calculator ${st.agree} time${st.agree===1?"":"s"}.`:"");
  }
  card.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;
    if(b.id==="gnext"||b.id==="gskip"){ if(cur.idx===undefined){ seen.add(cur.id); st.done=[...seen]; } else st.i++; save(); render(false); return; }
    if(b.id==="gsend"){ const t=$("#gnote").value.trim(), out=$("#gsent");
      if(t.length<3){ out.textContent="Add a few words first."; return; }
      b.disabled=true; out.textContent="Sending…";
      sendNote(opts.key,cur.id,t).then(ok=>{ out.textContent=ok?"Thanks: your note helps the next person with this question.":"Couldn’t send right now. Please try again."; if(!ok) b.disabled=false; else $("#gnote").disabled=true; });
      return; }
    const id=cur.id, j=opts.judge(cur.c); st.v++; if(b.dataset.v===j.v) st.agree++; save(); countAnswer(opts.key,id); render(b.dataset.v); unlock();
    community(id,b.dataset.v); });
  async function community(id,mine){
    if(!PMC_DB.url) return;
    await sendVote(opts.key,id,mine); if(!hasAccess()) return; const t=await getTally(opts.key,id), el=$("#gcomm"); if(!el) return;
    if(!t){ el.textContent="Couldn’t load community answers right now."; return; }
    const tot=t.y+t.c+t.n;
    if(tot<MIN_SHOW){ el.textContent=`${tot} peer${tot===1?" has":"s have"} answered this case so far. The split shows once ${MIN_SHOW} have.`; return; }
    const cols={y:"var(--green)",c:"var(--amber)",n:"var(--red)"};
    el.innerHTML=`<p><b>What ${tot} peers said:</b></p>`+opts.options.map(o=>`<div class="vrow"><span>${escH(o.label)}</span><div class="track"><div class="fill" style="width:${t[o.v]/tot*100}%;height:100%;background:${cols[o.v]}"></div></div><span class="num">${Math.round(t[o.v]/tot*100)}%</span></div>`).join("");
  }
  unlock(); render(false);
  // Real, approved cases go first, newest first, until this browser has answered or skipped them
  if(ASK_ON&&PMC_DB.url) fetch(`${PMC_DB.url}/rest/v1/approved_cases?tool=eq.${encodeURIComponent(opts.key)}&select=num,data,question,note&order=num.desc&limit=30`,{headers:dbHeaders()})
    .then(r=>r.ok?r.json():[]).then(rows=>{ real=(Array.isArray(rows)?rows:[]).map(r=>({id:100000+r.num,c:r.data,question:r.question,note:r.note})).filter(x=>{ try{ opts.show(x.c); opts.judge(x.c); return true; }catch(e){ return false; } });
      if(real.some(x=>!seen.has(x.id)) && !card.querySelector(".reveal")) render(false); }).catch(()=>{});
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
  lab.after(box);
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
const ASK_ON=false;   // switch on once case_submissions.sql has been run in Supabase
const roundMoney=v=>{ const a=Math.abs(v); return a>=100000?Math.round(v/10000)*10000:a>=10000?Math.round(v/1000)*1000:a>=1000?Math.round(v/100)*100:v; };
function caseFrom(form,extra){ const o=readForm(form); for(const k in o){ let v=o[k]; if(typeof v==="string"&&/^-?\d*\.?\d+$/.test(v)) v=+v; if(typeof v==="number") v=roundMoney(v); o[k]=v; } return Object.assign(o,extra||{}); }
const myCases=()=>{ try{ return JSON.parse(localStorage.getItem("pmc-mycases")||"[]"); }catch(e){ return []; } };
async function rpc(fn,body){ const r=await fetch(`${PMC_DB.url}/rest/v1/rpc/${fn}`,{method:"POST",headers:Object.assign(dbHeaders(),{"Content-Type":"application/json"}),body:JSON.stringify(body)}); if(!r.ok) throw new Error(r.status); return r.json(); }
// Second way in: signed-in people who submit their own case for peer review get access too.
// Shown only when both sign-in (auth.js) and case submissions (ASK_ON) are on.
function grantAccess(tag){ const a=readAccess(); for(let i=0;a.ids.length<ACCESS_NEED;i++) a.ids.push(tag+":"+i); if(!a.at) a.at=Date.now(); saveAccess(a); }
function gateAsk(opts){
  if(!ASK_ON||!opts.mine) return;
  const tool=$("#tool"), line=tool.querySelector(".gor");
  const ready=()=>{ const A=window.PMC_AUTH; if(!A) return; line.hidden=false;
    if(A.user&&sessionStorage.getItem("pmc-ask")===opts.key){ sessionStorage.removeItem("pmc-ask"); openAsk(); } };
  function openAsk(){ const box=tool.querySelector(".ask"); if(!box) return setTimeout(openAsk,200);
    tool.classList.add("asking"); box.querySelector(".ask-btn").click(); box.scrollIntoView({behavior:"smooth",block:"center"}); }
  tool.querySelector(".glink").onclick=()=>{ const A=window.PMC_AUTH; if(!A) return;
    if(A.user) openAsk(); else { sessionStorage.setItem("pmc-ask",opts.key); A.open(); } };
  addEventListener("pmc-auth",ready); ready();
}
function askUI(opts){
  if(!ASK_ON||!PMC_DB.url) return;
  const run=()=>{
    const out=$("#tool .out"); if(!out||out.querySelector(".ask")) return;
    const box=document.createElement("div"); box.className="ask";
    const mine=myCases().filter(m=>m.tool===opts.key);
    box.innerHTML=`<div class="ask-top"><div><b>Still not sure? Ask your peers.</b><span>Send your case anonymously. You’ll get the calculator’s answer now, and peers’ votes and notes once it’s live.</span></div><button type="button" class="ask-btn">Ask about my case</button></div><div class="ask-form" hidden></div>`+(mine.length?`<p class="small ask-mine">Your cases: `+mine.map((m,i)=>`<a href="${location.pathname}#mycase=${encodeURIComponent(m.token)}">case ${i+1}</a>`).join(" · ")+`</p>`:"");
    const adv=out.querySelector(".share")||out.querySelector(".advice")||out.querySelector(".verdict"); (adv||out.firstChild).after(box);
    const form=box.querySelector(".ask-form");
    box.querySelector(".ask-btn").onclick=()=>{
      const c=opts.mine(), s=opts.show(c);
      form.hidden=false; box.querySelector(".ask-btn").hidden=true;
      form.innerHTML=`<label><span>Your question</span><input class="ask-q" maxlength="200" value="${escH(s.q)}"></label>
<label><span>Anything they should know? (optional)</span><textarea class="ask-n" rows="3" maxlength="400" placeholder="e.g. planning a second child in two years. No names, places or anything that could identify you."></textarea></label>
<p class="small">Your peers will see only this, with your numbers rounded:</p><dl>${s.facts.concat(splitFacts(c)).map(f=>`<div><dt>${escH(f[0])}</dt><dd>${escH(f[1])}</dd></div>`).join("")}</dl>
<p class="small">A person reviews every case before it appears. Nothing links it to you.</p>
<div class="ask-acts"><button type="button" class="ask-send">Send my case</button><button type="button" class="ask-cancel">Cancel</button></div><div class="ask-res" aria-live="polite"></div>`;
      form.querySelector(".ask-cancel").onclick=()=>{ $("#tool").classList.remove("asking"); form.hidden=true; form.innerHTML=""; box.querySelector(".ask-btn").hidden=false; };
      form.querySelector(".ask-send").onclick=async e=>{
        const b=e.target, res=form.querySelector(".ask-res"), q=form.querySelector(".ask-q").value.trim(), nt=form.querySelector(".ask-n").value.trim();
        b.disabled=true; res.textContent="Sending…";
        try{
          const r=await rpc("submit_case",{p_tool:opts.key,p_data:c,p_question:q,p_note:nt});
          const L=myCases(); L.push({tool:opts.key,token:r.token,at:Date.now()}); localStorage.setItem("pmc-mycases",JSON.stringify(L));
          const signedIn=!!(window.PMC_AUTH&&PMC_AUTH.user), wasLocked=!hasAccess();
          if(signedIn&&wasLocked){ grantAccess("sub:"+r.token.slice(0,8)); const t=$("#tool"); t.classList.remove("locked","asking"); const g=t.querySelector(".gprog"); if(g) g.innerHTML=progressHTML(); }
          const j=opts.judge(c), lab=opts.options.find(o=>o.v===j.v).label, url=location.href.split("#")[0]+"#mycase="+r.token;
          form.innerHTML=`<div class="ask-done"><p><b>The calculator’s answer: ${escH(lab.replace(/[.…]+$/,""))}.</b> ${escH(j.text)}</p><p>Your case is waiting for review. Once it’s live, your peers will see it first. Keep this private link to see how they vote and what they say:</p><input class="share-url" readonly value="${escH(url)}"><p class="small">It’s also saved on this browser under “Your cases”.</p>${signedIn&&wasLocked?`<p><b>Thanks for sharing your case. Every tool is now unlocked.</b></p>`:""}</div>`;
          form.querySelector("input").onclick=function(){ this.select(); };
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
      :r.status==="pending"?"<p>Waiting for review. Check back soon.</p>":"<p>This case wasn’t published, usually because it could identify someone or wasn’t a money question.</p>";
    const notes=(r.notes||[]).filter(Boolean);
    p.innerHTML=`<h3>Your case</h3><p class="q">${escH(r.question||s.q)}</p>${st}`+(notes.length?`<p><b>What peers said it depends on:</b></p><ul>${notes.map(n=>`<li>${escH(n)}</li>`).join("")}</ul>`:"")+`<p class="small">Only people with this link can see this page. Doctors’ answers are opinions, not advice, and the majority isn’t automatically right.</p>`;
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
