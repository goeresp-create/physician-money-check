// Site-wide feedback button: errors and suggestions, anonymous, stored in Supabase site_feedback (insert-only)
(function(){
  const URL="https://hwsnjijmyajvjesegfqs.supabase.co/rest/v1/site_feedback", KEY="sb_publishable_NiP7TvW61AEtVGP8_QMWXQ_mxG7X94a";
  const page=(location.pathname.split("/").pop()||"index.html");
  const b=document.createElement("button"); b.type="button"; b.className="fb-btn"; b.innerHTML='<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h11A1.5 1.5 0 0 1 17 4.5v8a1.5 1.5 0 0 1-1.5 1.5H8l-3.5 3v-3h0A1.5 1.5 0 0 1 3 12.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Feedback</span>'; b.setAttribute("aria-haspopup","dialog");
  const d=document.createElement("div"); d.className="fb-box"; d.hidden=true; d.setAttribute("role","dialog"); d.setAttribute("aria-label","Send feedback");
  d.innerHTML=`<form>
    <div class="fb-h"><div><b>Send feedback</b><span>Spotted an error, or have an idea?</span></div><button type="button" class="fb-x" aria-label="Close">×</button></div>
    <div class="fb-k" role="radiogroup" aria-label="Type"><label><input type="radio" name="fbk" value="error" checked><span>Something’s wrong</span></label><label><input type="radio" name="fbk" value="idea"><span>Suggestion</span></label></div>
    <textarea name="fbm" rows="4" maxlength="2000" required aria-label="Your feedback" placeholder="What did you notice? If a number looks off, tell us what you entered."></textarea>
    <div class="fb-f"><p class="fb-n">Anonymous, so we can’t reply. No names or patient details, please.</p><button type="submit">Send</button></div>
    <p class="fb-s" aria-live="polite"></p>
  </form>`;
  document.body.append(b,d);
  document.querySelectorAll(".sitefoot .wrap").forEach(w=>{ const l=document.createElement("a"); l.href="#"; l.textContent="Send feedback"; l.onclick=e=>{e.preventDefault(); open(true);}; w.append(" · ",l); });
  const f=d.querySelector("form"), st=d.querySelector(".fb-s"), ta=f.fbm;
  function open(v){ d.hidden=!v; b.setAttribute("aria-expanded",v); if(v){ st.textContent=""; ta.focus(); } else b.focus(); }
  // Used by the sponsor "Become a partner" link: opens the panel as a suggestion with a starter message
  window.PMC_FB=text=>{ f.fbk.value="idea"; ta.value=text||""; open(true); ta.setSelectionRange(ta.value.length,ta.value.length); };
  b.onclick=()=>open(d.hidden); d.querySelector(".fb-x").onclick=()=>open(false);
  d.addEventListener("keydown",e=>{ if(e.key==="Escape") open(false); });
  f.onsubmit=async e=>{
    e.preventDefault(); const msg=ta.value.trim(); if(msg.length<3) return;
    const btn=f.querySelector("[type=submit]"); btn.disabled=true; st.textContent="Sending…";
    try{
      const r=await fetch(URL,{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({kind:f.fbk.value,page,message:msg.slice(0,2000)})});
      if(!r.ok) throw 0; ta.value=""; st.textContent="Thanks, got it."; setTimeout(()=>open(false),1500);
    }catch(_){ st.textContent="Couldn't send just now. Please try again later."; }
    btn.disabled=false;
  };
})();
