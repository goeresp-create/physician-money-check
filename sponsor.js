// Sponsor line. Partners never change a calculation, a result or a recommendation (see CLAUDE.md).
(async function(){
  const S={name:"Chartificial",url:"https://chartificial.ca",line:"A free newsletter by human doctors."};
  const foot=document.querySelector(".sitefoot"); if(!foot) return;
  if(window.pmcSetting&&!(await pmcSetting("sponsor",true))) return;   // switched off on the admin page
  const home=/(^|\/)(index\.html)?$/.test(location.pathname);
  const el=document.createElement("section"); el.className="band sponsor-band"; el.setAttribute("aria-label","Partners");
  const link=`href="${S.url}" target="_blank" rel="noopener sponsored"`;
  el.innerHTML=home
    ?`<div class="wrap"><div class="sp-card"><a ${link} class="sp-img"><img src="img/chartificial.jpg" alt="Chartificial, a free newsletter by human doctors" width="220" height="233" loading="lazy"></a><div class="sp-body"><span class="sp-tag">Partner</span><a ${link} class="sp-name">${S.name}</a><p>${S.line}</p><a ${link} class="sp-cta">Sign up</a></div></div><p class="sp-foot">Partners never change a calculation or a result. <a href="#" class="sp-partner">Become a partner</a></p></div>`
    :`<div class="wrap sp-strip"><span class="sp-thanks">Thank you to our partner</span><a ${link} class="sp-a"><img src="img/chartificial-thumb.jpg" alt="" width="40" height="40" loading="lazy"><b>${S.name}</b><span>a free newsletter by human doctors</span></a><span class="sp-tag">Partner</span><a href="#" class="sp-partner">Become a partner →</a></div>`;
  // Tentative travel partner links (Booking.com, Expedia) beside the partner. Switched off with the "travel" setting on the admin page.
  if(!window.pmcSetting||await pmcSetting("travel",true)){
    const t=document.createElement("span"); t.className="sp-travel";
    t.innerHTML=`<span class="sp-thanks">Travel:</span> <a href="https://www.booking.com/" target="_blank" rel="noopener sponsored">Booking.com</a> <a href="https://www.expedia.ca/" target="_blank" rel="noopener sponsored">Expedia</a> <a class="sp-tag" href="about.html#partners">Partner</a>`;
    const tgt=el.querySelector(".sp-strip .sp-partner")||el.querySelector(".sp-body .sp-cta");
    if(el.querySelector(".sp-strip")) tgt.before(t); else el.querySelector(".sp-body").append(t);
    if(!window.Stay22||!window.Stay22.params){ window.Stay22=window.Stay22||{}; window.Stay22.params={lmaID:"6b1d5e1ecd8f26fb21619e85"};
      const sc=document.createElement("script"); sc.async=true; sc.src="https://lma.stay22.com/letmeallez.js"; document.head.append(sc); }
  }
  foot.before(el);
  el.querySelector(".sp-partner").onclick=e=>{ e.preventDefault(); if(window.PMC_FB) window.PMC_FB("Partnership enquiry. What you’d like to offer, and how to reach you (email or phone): "); };
})();
