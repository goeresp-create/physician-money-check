// Sponsor line. Sponsors never change a calculation, a result or a recommendation (see CLAUDE.md).
(function(){
  const S={name:"Chartificial",url:"https://chartificial.ca",line:"A newsletter by human doctors: AI and tech news, tech tools, side gigs and AI research updates.",meta:"Weekly · 4-minute read · free"};
  const foot=document.querySelector(".sitefoot"); if(!foot) return;
  const home=/(^|\/)(index\.html)?$/.test(location.pathname);
  const el=document.createElement("section"); el.className="band sponsor-band"; el.setAttribute("aria-label","Sponsor");
  const link=`href="${S.url}" target="_blank" rel="noopener sponsored"`;
  el.innerHTML=home
    ?`<div class="wrap"><div class="sp-card"><a ${link} class="sp-img"><img src="img/chartificial.jpg" alt="Chartificial, a newsletter by human doctors" width="220" height="233" loading="lazy"></a><div class="sp-body"><span class="sp-tag">Sponsor</span><a ${link} class="sp-name">${S.name}</a><p>${S.line}</p><p class="sp-meta">${S.meta}</p><a ${link} class="sp-cta">Read it at chartificial.ca</a></div></div><p class="sp-foot">Sponsors never change a calculation or a result. <a href="#" class="sp-partner">Become a partner</a></p></div>`
    :`<div class="wrap sp-strip"><span class="sp-thanks">Thank you to our sponsor</span><a ${link} class="sp-a"><img src="img/chartificial-thumb.jpg" alt="" width="40" height="40" loading="lazy"><b>${S.name}</b><span>a free newsletter by human doctors</span></a><span class="sp-tag">Sponsor</span><a href="#" class="sp-partner">Become a partner →</a></div>`;
  foot.before(el);
  el.querySelector(".sp-partner").onclick=e=>{ e.preventDefault(); if(window.PMC_FB) window.PMC_FB("Partnership enquiry. What you’d like to offer, and how to reach you (email or phone): "); };
})();
