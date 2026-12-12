// Site-wide feedback button: errors and suggestions, anonymous, stored in Supabase site_feedback (insert-only)
(function(){
  const URL="https://hwsnjijmyajvjesegfqs.supabase.co/rest/v1/site_feedback", KEY="sb_publishable_NiP7TvW61AEtVGP8_QMWXQ_mxG7X94a";
  const page=(location.pathname.split("/").pop()||"index.html");
  const b=document.createElement("button"); b.type="button"; b.className="fb-btn"; b.textContent="Feedback"; b.setAttribute("aria-haspopup","dialog");
  const d=document.createElement("div"); d.className="fb-box"; d.hidden=true; d.setAttribute("role","dialog"); d.setAttribute("aria-label","Send feedback");
  d.innerHTML=`<form>
    <div class="fb-h"><b>Spot an error? Have an idea?</b><button type="button" class="fb-x" aria-label="Close">×</button></div>
    <div class="fb-k"><label><input type="radio" name="fbk" value="error" checked><span>Error</span></label><label><input type="radio" name="fbk" value="idea"><span>Suggestion</span></label></div>
    <textarea name="fbm" rows="5" maxlength="2000" required placeholder="What did you notice? If a number looks wrong, tell us what you entered."></textarea>
    <p class="fb-n">Anonymous, so we can't reply. Please leave out names and patient details.</p>
    <div class="fb-f"><span class="fb-s" aria-live="polite"></span><button type="submit" class="pri">Send</button></div>
  </form>`;
  document.body.append(b,d);
  const f=d.querySelector("form"), st=d.querySelector(".fb-s"), ta=f.fbm;
  const open=v=>{ d.hidden=!v; b.setAttribute("aria-expanded",v); if(v){ st.textContent=""; ta.focus(); } else b.focus(); };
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
