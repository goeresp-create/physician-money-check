// Travel partner card (Parental leave and Part-time FI only). Plain Booking.com and Expedia links; the Stay22 script
// turns them into affiliate links when clicked, and the Stay22 Hub tracks clicks, bookings and earnings for this domain.
// Partner links never change a calculation or a result (see CLAUDE.md). Disclosed by the "Partner" tag and on About.
(async function(){
  const STAY22_ID="6b1d5e1ecd8f26fb21619e85";   // Stay22 script id: use the one the Hub generates for this site's domain
  const foot=document.querySelector(".sitefoot"); if(!foot) return;
  if(window.pmcSetting&&!(await pmcSetting("travel",true))) return;   // switched off on the admin page
  const page=(location.pathname.split("/").pop()||"").replace(".html","");
  const line=page==="leave"?"Taking parental leave? Book the trip you’ll actually have time for.":"Working less? Find a place to stay for the time you free up.";
  const el=document.createElement("section"); el.className="band travel-band"; el.setAttribute("aria-label","Travel");
  const a=(url,label)=>`<a class="tr-btn" href="${url}" target="_blank" rel="noopener sponsored">${label}</a>`;
  el.innerHTML=`<div class="wrap tr-card"><div class="tr-body"><p class="tr-h">Planning time off? <a class="sp-tag tr-tag" href="about.html#partners">Partner</a></p><p class="small">${line}</p></div><div class="tr-links">${a("https://www.booking.com/","Booking.com")}${a("https://www.expedia.ca/","Expedia")}</div></div>`;
  const sp=document.querySelector(".sponsor-band"); (sp||foot).before(el);
  // Stay22 (loaded on this page only)
  if(!window.Stay22||!window.Stay22.params){ window.Stay22=window.Stay22||{}; window.Stay22.params={lmaID:STAY22_ID};
  const s=document.createElement("script"); s.async=true; s.src="https://lma.stay22.com/letmeallez.js"; document.head.append(s); }
})();
