// Optional Google sign-in. Signed-out visitors keep the "answer 3 cases" access in this browser.
// Signed-in visitors get their access, case answers and calculator inputs saved to their account
// (public.user_state, readable and writable only by its owner), with no yearly expiry.
// Switch on only after Google is enabled in Supabase Auth: set AUTH_ON to true.
(function(){
  const AUTH_ON=false;
  if(!AUTH_ON) return;
  const URL="https://hwsnjijmyajvjesegfqs.supabase.co", KEY="sb_publishable_NiP7TvW61AEtVGP8_QMWXQ_mxG7X94a";
  const SYNC=k=>k.startsWith("pmc-")&&k!=="pmc-signedin";
  let sb=null, user=null, timer=null, pushing=false;

  const nav=document.querySelector(".sitenav"); if(!nav) return;
  const box=document.createElement("span"); box.className="acct"; nav.append(box);
  function paint(){
    if(!user){ box.innerHTML=`<button type="button" class="acct-in">Sign in</button>`; box.querySelector("button").onclick=signIn; return; }
    const name=(user.user_metadata&&(user.user_metadata.full_name||user.user_metadata.name))||user.email||"Account";
    box.innerHTML=`<button type="button" class="acct-me" aria-haspopup="true" aria-expanded="false"><span class="acct-av">${esc(name.trim()[0]||"?").toUpperCase()}</span><span class="acct-nm">${esc(name.split(" ")[0])}</span></button>
      <div class="acct-menu" hidden><p>Signed in as <b>${esc(user.email||name)}</b>. Your access, answers and calculator inputs are saved to your account.</p><button type="button" class="acct-out">Sign out</button></div>`;
    const me=box.querySelector(".acct-me"), menu=box.querySelector(".acct-menu");
    me.onclick=()=>{ menu.hidden=!menu.hidden; me.setAttribute("aria-expanded",String(!menu.hidden)); };
    box.querySelector(".acct-out").onclick=signOut;
  }
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  function signIn(){ sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.href.split("#")[0]}}); }
  async function signOut(){
    await push(); await sb.auth.signOut(); localStorage.removeItem("pmc-signedin");
    // leave this browser as a signed-out visitor: keep nothing that came from the account
    Object.keys(localStorage).filter(SYNC).forEach(k=>localStorage.removeItem(k)); location.reload();
  }

  const local=()=>Object.fromEntries(Object.keys(localStorage).filter(SYNC).map(k=>[k,localStorage.getItem(k)]));
  function mergeAccess(a,b){ try{ const x=JSON.parse(a||"{}"), y=JSON.parse(b||"{}");
    const ids=[...new Set([...(x.ids||[]),...(y.ids||[])])], at=Math.min(x.at||Infinity,y.at||Infinity);
    return JSON.stringify({ids,at:isFinite(at)?at:0,migrated:1}); }catch(e){ return a||b; } }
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
      const changed=await pull(); await push();
      if(changed&&!sessionStorage.getItem("pmc-synced")){ sessionStorage.setItem("pmc-synced","1"); location.reload(); }
    }
    sb.auth.onAuthStateChange((ev,ses)=>{ if(ev==="SIGNED_IN"&&!user){ user=ses.user; location.reload(); } });
  };
  s.onerror=()=>{ box.remove(); };
  document.head.append(s);
})();
