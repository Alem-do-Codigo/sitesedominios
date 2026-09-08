const jsonForScript = (value) => JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
const escapeAttr = (value) => String(value || '').replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

function revision(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}

export function generateCookieConsentHtml(context, normalizeImageUrl) {
  const cc = context.cookieConsent || {};
  if (!cc.enabled && !context.ga4MeasurementId && !context.metaPixelId) return '';

  const policyLink = context.cookiePolicyContent?.trim()
    ? `<button type="button" data-blx-open-cookie-policy style="background:none;border:0;padding:0;font:inherit;color:${cc.linkColor};text-decoration:underline;cursor:pointer">Política de Cookies</button>`
    : cc.policyLinkUrl
      ? `<a href="${escapeAttr(cc.policyLinkUrl)}" target="_blank" rel="noopener noreferrer" style="color:${cc.linkColor}">Política de Cookies</a>`
      : '<span>Política de Cookies</span>';
  const iconUrl = cc.iconUrl ? normalizeImageUrl(cc.iconUrl) : '';
  const icon = (size) => iconUrl
    ? `<img src="${escapeAttr(iconUrl)}" width="${size}" height="${size}" alt="" style="object-fit:contain">`
    : `<i data-lucide="cookie" aria-hidden="true" style="width:${size}px;height:${size}px;color:${cc.borderColor}"></i>`;
  const config = {
    projectId: String(context.projectId || 'preview'),
    revision: revision(JSON.stringify({
      ga4MeasurementId: context.ga4MeasurementId || '', metaPixelId: context.metaPixelId || '',
      cookiePolicyContent: context.cookiePolicyContent || '', policyLinkUrl: cc.policyLinkUrl || '',
    })),
    trackingEnabled: context.trackingEnabled === true,
    ga4: context.ga4MeasurementId || '', meta: context.metaPixelId || '',
  };

  return `
  <style>
    #blx-cookie-banner[style*="display: block"] ~ #blx-whatsapp-float { bottom:calc(var(--blx-cookie-banner-height, 0px) + 20px) !important; }
    #blx-cookie-preferences::backdrop { background:rgba(0,0,0,.6); }
    @media(max-width:640px){#blx-cookie-actions{width:100%}#blx-cookie-actions button{flex:1 1 120px}}
  </style>
  <div id="blx-cookie-banner" role="region" aria-label="Consentimento de cookies" style="position:fixed;left:0;right:0;bottom:0;z-index:99998;display:none;background:${cc.bgColor};border-top:2px solid ${cc.borderColor};color:${cc.textColor};padding:16px 24px;box-shadow:0 -4px 24px rgba(0,0,0,.2);font-family:inherit">
    <div style="max-width:1200px;margin:auto;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <span style="flex:0 0 auto">${icon(24)}</span>
      <p style="flex:1;min-width:240px;margin:0;font-size:14px;line-height:1.5">Usamos cookies necessários e, com a sua autorização, cookies de estatística e marketing. Consulte a ${policyLink}.</p>
      <div id="blx-cookie-actions" style="display:flex;gap:8px;flex-wrap:wrap">
        <button id="blx-cookie-reject" type="button" style="background:transparent;color:${cc.linkColor};border:1px solid ${cc.borderColor};padding:10px 14px;border-radius:8px;cursor:pointer">Rejeitar opcionais</button>
        <button id="blx-cookie-customize" type="button" style="background:transparent;color:${cc.linkColor};border:1px solid ${cc.borderColor};padding:10px 14px;border-radius:8px;cursor:pointer">Personalizar</button>
        <button id="blx-cookie-accept" type="button" style="background:${cc.buttonBgColor};color:${cc.buttonTextColor};border:0;padding:10px 14px;border-radius:8px;font-weight:700;cursor:pointer">Aceitar todos</button>
      </div>
    </div>
  </div>
  <button id="blx-cookie-float" type="button" aria-label="Preferências de cookies" title="Preferências de cookies" style="position:fixed;left:20px;bottom:20px;z-index:99997;display:none;width:56px;height:56px;border:1px solid ${cc.borderColor};border-radius:50%;background:${cc.bgColor};align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.25)">${icon(28)}</button>
  <dialog id="blx-cookie-preferences" aria-labelledby="blx-cookie-title" style="border:0;border-radius:15px;padding:24px;width:min(520px,calc(100% - 32px));color:${cc.textColor};background:${cc.bgColor}">
    <h2 id="blx-cookie-title" style="font-size:20px;font-weight:700;margin:0 0 16px">Preferências de cookies</h2>
    <label style="display:flex;justify-content:space-between;gap:16px;margin:12px 0"><span><strong>Necessários</strong><br><small>Sempre ativos para o funcionamento do site.</small></span><input id="blx-cookie-necessary" type="checkbox" checked disabled></label>
    <label style="display:flex;justify-content:space-between;gap:16px;margin:12px 0"><span><strong>Estatística</strong><br><small>Ajuda a medir a utilização do site.</small></span><input id="blx-cookie-statistics" type="checkbox"></label>
    <label style="display:flex;justify-content:space-between;gap:16px;margin:12px 0"><span><strong>Marketing</strong><br><small>Permite medir campanhas de publicidade.</small></span><input id="blx-cookie-marketing" type="checkbox"></label>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:20px"><button id="blx-cookie-cancel" type="button">Cancelar</button><button id="blx-cookie-save" type="button" style="background:${cc.buttonBgColor};color:${cc.buttonTextColor};border:0;padding:10px 14px;border-radius:8px;font-weight:700">Guardar preferências</button></div>
  </dialog>
  <script>
  (function(){
    var C=${jsonForScript(config)},KEY='blx_cookie_consent:'+C.projectId,MAX_AGE=180*86400000;
    var banner=document.getElementById('blx-cookie-banner'),floating=document.getElementById('blx-cookie-float'),dialog=document.getElementById('blx-cookie-preferences');
    var statistics=document.getElementById('blx-cookie-statistics'),marketing=document.getElementById('blx-cookie-marketing'),current=null,gaState='idle',gaInitialized=false,metaState='idle',metaInitialized=false;
    function gtag(){window.dataLayer=window.dataLayer||[];window.dataLayer.push(arguments)}
    function gaConsent(value){gtag('consent',value,{analytics_storage:value==='default'?'denied':current&&current.statistics?'granted':'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})}
    if(C.trackingEnabled&&C.ga4)gaConsent('default');
    function valid(value){var now=Date.now();return value&&value.version===1&&value.revision===C.revision&&typeof value.expiresAt==='number'&&isFinite(value.expiresAt)&&value.expiresAt>now&&value.expiresAt<=now+MAX_AGE&&typeof value.statistics==='boolean'&&typeof value.marketing==='boolean'}
    try{var stored=JSON.parse(localStorage.getItem(KEY));if(valid(stored))current=stored}catch(e){}
    function load(src,ready,failed){var script=document.createElement('script');script.async=true;script.src=src;script.onload=ready;script.onerror=failed;(document.head||document.documentElement).appendChild(script)}
    function initGa(){if(gaInitialized||gaState!=='ready'||!current||!current.statistics)return;gaInitialized=true;gtag('js',new Date());gtag('config',C.ga4)}
    function enableGa(){
      if(!C.trackingEnabled||!C.ga4||!current||!current.statistics)return;
      window['ga-disable-'+C.ga4]=false;gaConsent('update');
      if(gaState==='ready'){initGa();return}if(gaState==='loading')return;
      gaState='loading';load('https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(C.ga4),function(){gaState='ready';initGa()},function(){gaState='idle'});
    }
    function ensureFbq(){
      if(window.fbq)return;
      var fbq=window.fbq=function(){fbq.callMethod?fbq.callMethod.apply(fbq,arguments):fbq.queue.push(arguments)};
      if(!window._fbq)window._fbq=fbq;fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';fbq.queue=[];
    }
    function initMeta(){if(metaInitialized||metaState!=='ready'||!current||!current.marketing)return;metaInitialized=true;window.fbq('consent','grant');window.fbq('init',C.meta);window.fbq('track','PageView')}
    function enableMeta(){
      if(!C.trackingEnabled||!C.meta||!current||!current.marketing)return;
      ensureFbq();if(metaInitialized){window.fbq('consent','grant');return}
      if(metaState==='ready'){initMeta();return}if(metaState==='loading')return;
      metaState='loading';load('https://connect.facebook.net/en_US/fbevents.js',function(){metaState='ready';initMeta()},function(){metaState='idle'});
    }
    function removeCookies(kind){
      var names=document.cookie.split(';').map(function(value){return value.split('=')[0].trim()}).filter(function(name){return kind==='ga'?(name==='_ga'||name.indexOf('_ga_')===0):(name==='_fbp'||name==='_fbc')});
      var host=(window.location&&window.location.hostname)||'',domains=[''];
      if(host){var parts=host.split('.');for(var i=0;i<parts.length-1;i+=1){var domain=parts.slice(i).join('.');domains.push(domain,'.'+domain)}}
      var pathname=(window.location&&window.location.pathname)||'/',paths=['/'];
      pathname.split('/').filter(Boolean).reduce(function(parent,part){parent+='/'+part;paths.push(parent);return parent},'');
      names.forEach(function(name){domains.forEach(function(domain){paths.forEach(function(path){document.cookie=name+'=; Max-Age=0; path='+path+(domain?'; domain='+domain:'')+'; SameSite=Lax'})})});
    }
    function apply(){
      if(!C.trackingEnabled)return;
      if(C.ga4&&(!current||!current.statistics)){window['ga-disable-'+C.ga4]=true;gaConsent('update');removeCookies('ga')}else enableGa();
      if(C.meta&&(!current||!current.marketing)){if(metaInitialized&&window.fbq)window.fbq('consent','revoke');removeCookies('meta')}else enableMeta();
    }
    function bannerHeight(){document.documentElement.style.setProperty('--blx-cookie-banner-height',banner.style.display==='block'?banner.getBoundingClientRect().height+'px':'0px')}
    function showFloat(){banner.style.display='none';floating.style.display='flex';bannerHeight()}
    function save(stat,market){current={version:1,revision:C.revision,expiresAt:Date.now()+MAX_AGE,statistics:stat,marketing:market};try{localStorage.setItem(KEY,JSON.stringify(current))}catch(e){}apply();if(dialog.open)dialog.close();showFloat()}
    function preferences(){statistics.checked=!!(current&&current.statistics);marketing.checked=!!(current&&current.marketing);dialog.showModal();statistics.focus()}
    document.getElementById('blx-cookie-accept').addEventListener('click',function(){save(true,true)});
    document.getElementById('blx-cookie-reject').addEventListener('click',function(){save(false,false)});
    document.getElementById('blx-cookie-customize').addEventListener('click',preferences);floating.addEventListener('click',preferences);
    document.getElementById('blx-cookie-save').addEventListener('click',function(){save(statistics.checked,marketing.checked)});
    document.getElementById('blx-cookie-cancel').addEventListener('click',function(){dialog.close()});
    Array.prototype.forEach.call(document.querySelectorAll('[data-blx-open-cookie-policy]'),function(button){button.addEventListener('click',function(){window.blxOpenLegal&&window.blxOpenLegal('cookies')})});
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(bannerHeight).observe(banner);window.addEventListener('resize',bannerHeight);
    if(current){apply();showFloat()}else{apply();banner.style.display='block';floating.style.display='none';bannerHeight()}
  })();
  </script>`;
}
