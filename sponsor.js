// Sponsor line. Partners never change a calculation, a result or a recommendation (see CLAUDE.md).
(async function(){
  const S={name:"Chartificial",url:"https://chartificial.ca",line:"A free newsletter by human doctors."};
  const foot=document.querySelector(".sitefoot"); if(!foot) return;
  if(window.pmcSetting&&!(await pmcSetting("sponsor",true))) return;   // switched off on the admin page
  const home=/(^|\/)(index\.html)?$/.test(location.pathname);
  const el=document.createElement("section"); el.className="band sponsor-band"; el.setAttribute("aria-label","Partners");
  const link=`href="${S.url}" target="_blank" rel="noopener sponsored"`;
  el.innerHTML=home
    ?`<div class="wrap"><div class="sp-card"><a ${link} class="sp-img"><img src="img/chartificial.jpg" alt="Chartificial, a free newsletter by human doctors" width="220" height="233" loading="lazy"></a><div class="sp-body"><span class="sp-tag">Partner</span><a ${link} class="sp-name">${S.name}</a><p>${S.line}</p><a ${link} class="sp-cta">Sign up</a></div></div></div>`
    :`<div class="wrap sp-strip"><span class="sp-thanks">Thank you to our partner</span><a ${link} class="sp-a"><img src="img/chartificial-thumb.jpg" alt="" width="40" height="40" loading="lazy"><b>${S.name}</b><span>a free newsletter by human doctors</span></a><span class="sp-tag">Partner</span></div>`;
  // Travel partner links (Booking.com, Expedia), in their own box below the newsletter partner. Links go through Stay22.
  // Off with the "travel" setting on the admin page. Same on every page.
  if(!window.pmcSetting||await pmcSetting("travel",true)){
    const t=document.createElement("div"); t.className="wrap sp-travelbox";
    // Plain Stay22 "Allez" links: no Stay22 script on the page, so it can't read calculator pages. aid = affiliate id;
    // campaign tags (underscores only) separate this site and page in the Stay22 Hub.
    const pg=(location.pathname.split("/").pop()||"index.html").replace(/\.html$/,"").replace(/[^a-z0-9]/gi,"_");
    const allez=(prov,url)=>`https://www.stay22.com/allez/${prov}?aid=auroracanada&campaign=mathmd&campaign=${pg}&link=${encodeURIComponent(url)}`;
    const a=(u,cls,label)=>`<a class="tr-logo ${cls}" href="${u}" target="_blank" rel="noopener sponsored">${label}</a>`;
    t.innerHTML=`<span class="sp-thanks">Planning a trip?</span><div class="tr-logos">${a(allez("booking","https://www.booking.com/"),"tr-booking","Booking<span>.com</span>")}${a(allez("expedia","https://www.expedia.ca/"),"tr-expedia","Expedia")}</div><a class="sp-tag" href="about.html#partners">Partner</a>`;
    el.append(t);
  }
  el.insertAdjacentHTML("afterbegin",`<div class="wrap"><p class="sp-support">Consider supporting this free project by backing our partners through the links below. It costs you nothing extra, and partners never change what a calculator says.</p></div>`);
  el.insertAdjacentHTML("beforeend",`<div class="wrap"><p class="sp-foot">Partners never change a calculation or a result. <a href="#" class="sp-partner">Become a partner</a></p></div>`);   // at the very bottom, under the travel links
  foot.before(el);
  el.querySelector(".sp-partner").onclick=e=>{ e.preventDefault(); if(window.PMC_FB) window.PMC_FB("Partnership enquiry. What you’d like to offer, and how to reach you (email or phone): "); };
})();
