// Optional sign-in (Google, Apple, Microsoft or an emailed link). Signed-out visitors keep the "answer 3 cases" access in this browser.
// Signed-in visitors get their access, case answers and calculator inputs saved to their account
// (public.user_state, readable and writable only by its owner). Access lasts 6 months, plus 6 per colleague invited.
// Switches itself on once a provider is enabled in Supabase Auth and the user_state table exists (see auth-setup.md).
(function(){
  // On by itself once a provider is enabled in Supabase and user_state exists (engine.js PMC_FEAT); FORCE_ON for testing.
  let FEAT={}; try{ FEAT=JSON.parse(localStorage.getItem("pmcx-ready")||"{}"); }catch(e){}
  const FORCE_ON=false;
  const EMAIL_LINK=true;   // custom SMTP (Resend, mathmd.ca, noreply@mathmd.ca) set up 2026-12-13
  const AUTH_ON=FORCE_ON||!!FEAT.auth;
  const PROVIDERS=(FEAT.providers&&FEAT.providers.length?FEAT.providers:["google"]).concat(EMAIL_LINK?["email"]:[]);   // azure = Microsoft
  const INVITE_ON=!!FEAT.invite;   // "invite a colleague" (engine.js inviteUI): on once invites.sql has been run
  if(!AUTH_ON) return;
  // A colleague's invite link (?invite=code): remember it until this visitor signs in, then claim it once.
  const INV_KEY="pmcx-invite";   // not "pmc-", so it never syncs to an account
  const qi=new URLSearchParams(location.search).get("invite");
  if(INVITE_ON&&qi&&/^[a-z0-9]{10}$/.test(qi)){ localStorage.setItem(INV_KEY,qi); history.replaceState(null,"",location.pathname+location.hash); }
  const URL="https://hwsnjijmyajvjesegfqs.supabase.co", KEY="sb_publishable_NiP7TvW61AEtVGP8_QMWXQ_mxG7X94a";
  const SYNC=k=>k.startsWith("pmc-")&&k!=="pmc-signedin";
  let sb=null, user=null, timer=null, pushing=false;

  const nav=document.querySelector(".sitenav"); if(!nav) return;
  const box=document.createElement("span"); box.className="acct"; (nav.querySelector(".nav-links")||nav).append(box);
  function paint(){
    if(!user){ box.innerHTML=`<button type="button" class="acct-in" aria-haspopup="true" aria-expanded="false">Sign in</button>`+panel();
      const b=box.querySelector(".acct-in"), m=box.querySelector(".acct-menu");
      b.onclick=()=>{ m.hidden=!m.hidden; b.setAttribute("aria-expanded",String(!m.hidden)); if(!m.hidden) (m.querySelector("button,input")||b).focus(); };
      m.querySelectorAll("[data-p]").forEach(x=>x.onclick=()=>signIn(x.dataset.p));
      const f=m.querySelector("form"); if(f) f.onsubmit=emailLink;
      announce(()=>{ m.hidden=false; b.setAttribute("aria-expanded","true"); b.scrollIntoView({block:"nearest"}); (m.querySelector("button,input")||b).focus(); });
      return; }
    const name=(user.user_metadata&&(user.user_metadata.full_name||user.user_metadata.name))||user.email||"Account";
    box.innerHTML=`<button type="button" class="acct-me" aria-haspopup="true" aria-expanded="false"><span class="acct-av">${esc(name.trim()[0]||"?").toUpperCase()}</span><span class="acct-nm">${esc(name.split(" ")[0])}</span></button>
      <div class="acct-menu" hidden><p>Signed in as <b>${/@privaterelay\.appleid\.com$/i.test(user.email||"")?"your Apple ID (private email)":esc(user.email||name)}</b>. Your access, answers and calculator inputs are saved to your account.</p><a class="acct-link" href="account.html">My account</a><button type="button" class="acct-out">Sign out</button></div>`;
    const me=box.querySelector(".acct-me"), menu=box.querySelector(".acct-menu");
    me.onclick=()=>{ menu.hidden=!menu.hidden; me.setAttribute("aria-expanded",String(!menu.hidden)); };
    box.querySelector(".acct-out").onclick=signOut;
    announce(()=>{});
  }
  // lets the page offer "sign in and submit your case" (engine.js gateAsk)
  function announce(open){ window.PMC_AUTH={user,open,invite:INVITE_ON,sb}; dispatchEvent(new Event("pmc-auth")); if(!user) inviteBanner(open); }
  function inviteBanner(open){
    const code=localStorage.getItem(INV_KEY); if(!INVITE_ON||!code||document.querySelector(".inv-banner")) return;
    const d=document.createElement("div"); d.className="inv-banner"; d.setAttribute("role","note");
    d.innerHTML=`<p><b>A colleague invited you.</b> Every tool here is free. If you sign in with a new account (optional), they get 6 more months of access. Your votes stay anonymous either way.</p><button type="button" class="inv-in">Sign in</button><button type="button" class="inv-x" aria-label="Dismiss">×</button>`;
    d.querySelector(".inv-in").onclick=()=>{ d.remove(); open(); };
    d.querySelector(".inv-x").onclick=()=>d.remove();
    nav.after(d);
  }
  async function claimInvite(){
    const code=localStorage.getItem(INV_KEY); if(!INVITE_ON||!code) return;
    let own=""; try{ own=JSON.parse(localStorage.getItem("pmc-access")||"{}").ref||""; }catch(e){}
    if(code!==own){ const {error}=await sb.rpc("claim_invite",{p_code:code}); if(error) return; }   // keep it to retry later on a network error
    localStorage.removeItem(INV_KEY);
  }
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  const LOGO={
    google:`<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.4-5.7c-2.1 1.4-4.8 2.2-8.4 2.2-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`,
    apple:`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z"/></svg>`,
    azure:`<svg viewBox="0 0 23 23" width="18" height="18" aria-hidden="true"><path fill="#F25022" d="M1 1h10v10H1z"/><path fill="#7FBA00" d="M12 1h10v10H12z"/><path fill="#00A4EF" d="M1 12h10v10H1z"/><path fill="#FFB900" d="M12 12h10v10H12z"/></svg>`};
  const NAME={google:"Google",apple:"Apple",azure:"Microsoft"};
  function panel(){
    const oauth=PROVIDERS.filter(p=>NAME[p]).map(p=>`<button type="button" class="acct-p" data-p="${p}">${LOGO[p]}<span>Continue with ${NAME[p]}</span></button>`).join("");
    const mail=PROVIDERS.includes("email")?`${oauth?`<p class="acct-or"><span>or</span></p>`:""}<form class="acct-mail"><label><span>Email</span><input type="email" required autocomplete="email" placeholder="you@example.com"></label><button type="submit">Email me a sign-in link</button><p class="acct-msg small" aria-live="polite"></p></form>`:"";
    return `<div class="acct-menu acct-login" hidden><p class="acct-h"><b>Sign in</b> to keep your access, answers and inputs on every device. Optional, and your votes stay anonymous.</p>${oauth}${mail}<p class="small"><a href="account.html">What’s saved on this browser</a></p></div>`;
  }
  const back=()=>location.href.split("#")[0];
  function signIn(p){ sb.auth.signInWithOAuth({provider:p,options:Object.assign({redirectTo:back()},p==="azure"?{scopes:"email"}:{})}); }
  async function emailLink(e){
    e.preventDefault(); const f=e.target, i=f.querySelector("input"), msg=f.querySelector(".acct-msg"), b=f.querySelector("button");
    b.disabled=true; msg.textContent="Sending…";
    const {error}=await sb.auth.signInWithOtp({email:i.value.trim(),options:{emailRedirectTo:back()}});
    b.disabled=false; msg.textContent=error?"Couldn’t send the link right now. Please try again in a minute.":"Check your email for a sign-in link. You can close this.";
  }
  async function signOut(){
    await push(); await sb.auth.signOut(); localStorage.removeItem("pmc-signedin");
    // leave this browser as a signed-out visitor: keep nothing that came from the account
    Object.keys(localStorage).filter(SYNC).forEach(k=>localStorage.removeItem(k)); location.reload();
  }

  const local=()=>Object.fromEntries(Object.keys(localStorage).filter(SYNC).map(k=>[k,localStorage.getItem(k)]));
  function mergeAccess(a,b){ try{ const x=JSON.parse(a||"{}"), y=JSON.parse(b||"{}");
    const ids=[...new Set([...(x.ids||[]),...(y.ids||[])])], at=Math.min(x.at||Infinity,y.at||Infinity);
    const out={ids,at:isFinite(at)?at:0,migrated:1}, ref=y.ref||x.ref;   // the account's invite code wins, so it's the same on every device
    if(ref){ out.ref=ref; const other=y.ref&&x.ref!==y.ref; out.inv=other?(y.inv||0):Math.max(x.inv||0,y.inv||0); out.used=other?(y.used||0):Math.max(x.used||0,y.used||0); }
    return JSON.stringify(out); }catch(e){ return a||b; } }
  async function pull(){
    const {data,error}=await sb.from("user_state").select("data").eq("user_id",user.id).maybeSingle();
    if(error) return false;
    const remote=(data&&data.data)||{}, mine=local(); let changed=false;
    for(const [k,v] of Object.entries(remote)){
      const nv=k==="pmc-access"?mergeAccess(mine[k],v):(mine[k]??v);
      if(localStorage.getItem(k)!==nv){ localStorage.setItem(k,nv); changed=true; }
    }
    return changed;
  }
  async function push(){
    if(!user||pushing) return; pushing=true;
    try{ await sb.from("user_state").upsert({user_id:user.id,data:local(),updated_at:new Date().toISOString()}); }catch(e){}
    pushing=false;
  }
  // save to the account shortly after any change on the page
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){ set.call(this,k,v); if(this===localStorage&&user&&SYNC(String(k))){ clearTimeout(timer); timer=setTimeout(push,1500); } };
  addEventListener("pagehide",()=>{ if(user) push(); });

  const s=document.createElement("script");
  s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
  s.onload=async()=>{
    sb=window.supabase.createClient(URL,KEY);
    const {data:{session}}=await sb.auth.getSession(); user=session?session.user:null; paint();
    if(user){
      localStorage.setItem("pmc-signedin","1");
      const changed=await pull(); await push(); await claimInvite();
      if(changed&&!sessionStorage.getItem("pmc-synced")){ sessionStorage.setItem("pmc-synced","1"); location.reload(); }
    }
    sb.auth.onAuthStateChange((ev,ses)=>{ if(ev==="SIGNED_IN"&&!user){ user=ses.user; location.reload(); } });
  };
  s.onerror=()=>{ box.remove(); };
  document.head.append(s);
})();
