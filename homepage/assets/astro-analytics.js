(() => {
  'use strict';
  if (location.hostname !== 'astro-market.jp') return;
  const id = 'G-8LGJ0CB508';
  const key = 'astro-main-analytics-choice-v1';
  const banner = document.getElementById('astro-analytics-choice');
  if (!banner) return;
  const read = () => { try { return localStorage.getItem(key); } catch { return null; } };
  let choice = read();
  let active = false;
  let tracker;
  const disabled = 'ga-disable-' + id;
  window[disabled] = true;
  const denyAds = {ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  const page = location.origin + location.pathname;
  let referrer = '';
  try { const u = new URL(document.referrer); if (/^https?:$/.test(u.protocol)) referrer = u.origin === location.origin ? u.origin + u.pathname : u.origin; } catch {}
  const allowed = new Set([
    'corporate_mobile_calculation_start','corporate_mobile_calculation_complete','corporate_mobile_save','corporate_mobile_print',
    'family_tool_start','family_tool_complete','family_tool_print','family_tool_save','family_tool_share',
    'erp_tool_start','erp_tool_complete','erp_tool_print','guide_to_service','service_to_contact','contact_submit_success','business_inquiry_success'
  ]);
  // The Google library can read browser URLs itself. Never load it on a
  // URL with unsolicited parameters, even if our own event sanitizes them.
  function collectableUrl(u) {
    return !u.search || (u.origin === location.origin && u.pathname === '/contact.html' && /^\?topic=(mobile|erp|ec|editorial|other)$/.test(u.search));
  }
  function start(){
    if (active || choice !== 'allow' || !collectableUrl(location)) return;
    if (location.hash && !document.getElementById(location.hash.slice(1))) return;
    try { const prior = new URL(document.referrer); if (!collectableUrl(prior) || prior.hash) return; } catch {}
    window[disabled] = false;
    window.dataLayer = window.dataLayer || [];
    tracker = function(){ window.dataLayer.push(arguments); };
    tracker('consent','default',{...denyAds,analytics_storage:'granted'});
    tracker('js',new Date());
    tracker('config',id,{cookie_domain:'none',cookie_prefix:'am_portal',allow_google_signals:false,allow_ad_personalization_signals:false,send_page_view:false,page_location:page,page_referrer:referrer});
    tracker('event','page_view',{send_to:id,page_location:page,page_referrer:referrer});
    const script = document.createElement('script');
    script.async = true; script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
    active = true;
  }
  window.addEventListener('astro:metric', e => {
    const name = e.detail && e.detail.event;
    if (!active || choice !== 'allow' || !allowed.has(name)) return;
    tracker('event',name === 'business_inquiry_success' ? 'generate_lead' : name,{send_to:id,page_location:page,page_referrer:referrer});
  });
  const settings = document.querySelectorAll('[data-astro-analytics-settings]');
  const status = banner.querySelector('[role="status"]');
  function updateLabel(){ status.textContent = choice === 'allow' ? '現在：利用状況の計測を許可' : choice === 'deny' ? '現在：利用状況の計測を許可しない' : ''; }
  function setChoice(value){
    choice = value;
    let saved = true;
    try { localStorage.setItem(key,choice); } catch { saved = false; }
    if (choice === 'allow') start(); else {
      window[disabled] = true;
      for (const c of document.cookie.split(';')){
        const n=c.split('=')[0].trim();
        if (/^_?am_portal(?:_|$)/.test(n)) document.cookie=n+'=; Max-Age=0; Path=/; Secure; SameSite=Lax';
      }
      if (active && saved) { location.reload(); return; }
    }
    updateLabel(); banner.hidden = true; settings[0]?.focus({preventScroll:true});
  }
  banner.querySelector('[data-allow]').addEventListener('click',()=>setChoice('allow'));
  banner.querySelector('[data-deny]').addEventListener('click',()=>setChoice('deny'));
  for(const button of settings)button.addEventListener('click',()=>{
    updateLabel(); banner.hidden = !banner.hidden;
    if (!banner.hidden) banner.querySelector('[data-deny]').focus({preventScroll:true});
  });
  updateLabel();
  if (choice === 'allow') start();
  if (choice !== 'allow' && choice !== 'deny') banner.hidden = false;
})();
