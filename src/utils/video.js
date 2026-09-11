export const VIDEO_MIME_TYPES = ['video/mp4', 'video/webm', 'video/ogg'];
export const VIDEO_TOGGLE_CSS = '.blx-video-toggle{padding:8px 12px;min-height:44px;border:1px solid rgba(255,255,255,.7);border-radius:6px;background:#0f172a;color:#fff;font:inherit;line-height:1.2;cursor:pointer}';

const YOUTUBE_HOSTS = new Set(['youtu.be', 'youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com']);
const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);
const YOUTUBE_ID = /^[\w-]{11}$/;
const VIMEO_HASH = /^[a-zA-Z0-9]+$/;

export const parseVideoSource = (value, { projectId, fileOnly = false } = {}) => {
  const url = typeof value === 'string' ? value.trim() : '';
  if (!url || [...url].some((char) => char.charCodeAt(0) <= 31 || char.charCodeAt(0) === 127) || /[<>"'\\]/.test(url) || url.startsWith('/')) return null;

  if (!/^[a-z][a-z\d+.-]*:/i.test(url)) {
    if (url.includes(':')) return null;
    const parts = url.replace(/^\/+/, '').split('/');
    if (parts.some((part) => {
      try {
        const decoded = decodeURIComponent(part);
        return !decoded || decoded === '.' || decoded === '..' || decoded.includes('/') || decoded.includes('\\');
      } catch {
        return true;
      }
    })) return null;
    if (projectId && parts[0] !== String(projectId)) return null;
    if (!/\.(?:mp4|webm|ogg|ogv)$/i.test(parts.at(-1))) return null;
    return { type: 'file', url };
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return null;
  if (/\/storage\/v1\/object\/sign\//i.test(parsed.pathname)) return null;

  if (YOUTUBE_HOSTS.has(parsed.hostname)) {
    if (fileOnly) return null;
    const segments = parsed.pathname.split('/').filter(Boolean);
    if ((parsed.hostname === 'youtu.be' && segments.length !== 1) || (parsed.pathname !== '/watch' && parsed.hostname !== 'youtu.be' && segments.length !== 2)) return null;
    const videoId = parsed.hostname === 'youtu.be'
      ? segments[0]
      : parsed.pathname === '/watch'
        ? parsed.searchParams.get('v')
        : ['embed', 'shorts', 'live'].includes(segments[0])
          ? segments[1]
          : null;
    return YOUTUBE_ID.test(videoId || '') ? { type: 'youtube', url, videoId } : null;
  }

  if (VIMEO_HOSTS.has(parsed.hostname)) {
    if (fileOnly) return null;
    const segments = parsed.pathname.split('/').filter(Boolean);
    const idIndex = parsed.hostname === 'player.vimeo.com' && segments[0] === 'video' ? 1 : 0;
    if ((idIndex === 1 && segments.length !== 2) || (idIndex === 0 && (segments.length < 1 || segments.length > 2))) return null;
    const videoId = segments[idIndex];
    const hash = parsed.searchParams.get('h') || segments[idIndex + 1];
    if (!/^\d+$/.test(videoId || '') || (hash && !VIMEO_HASH.test(hash))) return null;
    return { type: 'vimeo', url, videoId, ...(hash ? { hash } : {}) };
  }

  if (parsed.hostname.includes('youtube') || parsed.hostname.includes('youtu.be') || parsed.hostname.includes('vimeo')) return null;

  return { type: 'file', url };
};

export const getVideoEmbedUrl = (source, { autoplay = false, loop = false, muted = false, origin } = {}) => {
  if (!source || source.type === 'file') return source?.url || '';
  const params = new URLSearchParams();
  params.set('autoplay', autoplay ? '1' : '0');
  params.set('loop', loop ? '1' : '0');
  params.set('controls', '1');

  if (source.type === 'youtube') {
    params.set('autoplay', '0');
    params.set('enablejsapi', '1');
    params.set('playsinline', '1');
    if (loop) params.set('playlist', source.videoId);
    if (origin) params.set('origin', origin);
    return `https://www.youtube-nocookie.com/embed/${source.videoId}?${params}`;
  }

  params.set('dnt', '1');
  params.set('muted', autoplay || muted ? '1' : '0');
  if (source.hash) params.set('h', source.hash);
  return `https://player.vimeo.com/video/${source.videoId}?${params}`;
};

export const initVideoPlayers = (root = document) => {
  var players = [];
  var cleanups = [];
  var disposed = false;
  function showError(root) {
    var error = root && root.querySelector('[data-blx-video-error]');
    if (!error) return;
    error.hidden = false;
    if (root.hasAttribute('data-blx-hero-video')) {
      var failedVideo = root.querySelector('video');
      if (failedVideo) failedVideo.style.display = 'none';
    }
    if (location.origin === 'null') error.firstChild.textContent = 'O vídeo não pôde abrir nesta prévia isolada. Feche esta janela para abrir a prévia normal. ';
  }
  function setToggle(button, paused) {
    if (!button) return;
    button.textContent = paused ? 'Reproduzir' : 'Pausar';
    button.setAttribute('aria-label', paused ? 'Reproduzir vídeo' : 'Pausar vídeo');
  }
  function showFallback(video, button) {
    video.style.display = 'none';
    video.pause();
    setToggle(button, true);
  }
  function roots(selector) {
    var found = Array.prototype.slice.call(root.querySelectorAll(selector));
    if (root.matches && root.matches(selector)) found.unshift(root);
    return found;
  }
  roots('[data-blx-video="file"]').forEach(function(wrapper){
    var video = wrapper.querySelector('video');
    var button = wrapper.querySelector('[data-blx-video-toggle]');
    if (!video) return;
    var hero = wrapper.hasAttribute('data-blx-hero-video');
    var viewport = hero ? matchMedia('(max-width: 768px)') : null;
    var desktopPoster = video.getAttribute('poster') || '';
    var selectedSource = function(){
      var sources = Array.prototype.slice.call(video.querySelectorAll('source'));
      var selected = sources.find(function(source){ return !source.media || matchMedia(source.media).matches; });
      return selected ? selected.getAttribute('src') || '' : video.getAttribute('src') || '';
    };
    var activeSource = selectedSource();
    if (viewport && viewport.matches && wrapper.dataset.mobilePoster) video.poster = wrapper.dataset.mobilePoster;
    var wantsAutoplay = viewport && viewport.matches && wrapper.dataset.mobileAutoplay !== undefined ? wrapper.dataset.mobileAutoplay === '1' : wrapper.dataset.autoplay === '1';
    var motion = hero ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    var hasActiveVideo = !(viewport && viewport.matches && wrapper.dataset.mobileVideo === '0');
    video.autoplay = hasActiveVideo && wantsAutoplay && !(motion && motion.matches);
    if (!hasActiveVideo) showFallback(video, button);
    else if (motion && motion.matches) { video.autoplay = false; showFallback(video, button); }
    else if (wantsAutoplay) video.play().catch(function(){ hero ? showFallback(video, button) : setToggle(button, true); });
    else { video.pause(); setToggle(button, true); }
    var onPlay = function(){
      video.style.display = '';
      var error = wrapper.querySelector('[data-blx-video-error]');
      if (error) error.hidden = true;
      setToggle(button, false);
    };
    var onPause = function(){ setToggle(button, true); };
    var onError = function(){ showError(wrapper); };
    var onToggle = function(){
      if (video.paused) {
        video.style.display = '';
        video.play().catch(onError);
      } else video.pause();
    };
    var onMotion = function(event){
      hasActiveVideo = !(viewport && viewport.matches && wrapper.dataset.mobileVideo === '0');
      video.autoplay = hasActiveVideo && !event.matches && wantsAutoplay;
      if (event.matches) showFallback(video, button);
      else if (!hasActiveVideo) showFallback(video, button);
      else if (wantsAutoplay) { video.style.display = ''; video.play().catch(function(){ showFallback(video, button); }); }
      else { video.style.display = ''; video.pause(); setToggle(button, true); }
    };
    var onViewport = function(event){
      var previousAutoplay = wantsAutoplay;
      var previousActiveVideo = hasActiveVideo;
      wantsAutoplay = event.matches && wrapper.dataset.mobileAutoplay !== undefined ? wrapper.dataset.mobileAutoplay === '1' : wrapper.dataset.autoplay === '1';
      hasActiveVideo = !(event.matches && wrapper.dataset.mobileVideo === '0');
      video.autoplay = hasActiveVideo && wantsAutoplay && !(motion && motion.matches);
      video.poster = event.matches && wrapper.dataset.mobilePoster ? wrapper.dataset.mobilePoster : desktopPoster;
      var nextSource = selectedSource();
      var sourceChanged = nextSource !== activeSource;
      var optionsChanged = wantsAutoplay !== previousAutoplay || hasActiveVideo !== previousActiveVideo;
      activeSource = nextSource;
      if (sourceChanged) video.load();
      if (!hasActiveVideo || (motion && motion.matches)) showFallback(video, button);
      else if (sourceChanged || optionsChanged) {
        if (wantsAutoplay) { video.style.display = ''; video.play().catch(function(){ showFallback(video, button); }); }
        else { video.style.display = ''; video.pause(); setToggle(button, true); }
      } else { video.style.display = ''; setToggle(button, video.paused); }
    };
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('error', onError);
    if (button) button.addEventListener('click', onToggle);
    if (motion) motion.addEventListener('change', onMotion);
    if (viewport) viewport.addEventListener('change', onViewport);
    setToggle(button, video.paused);
    cleanups.push(function(){
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('error', onError);
      if (button) button.removeEventListener('click', onToggle);
      if (motion) motion.removeEventListener('change', onMotion);
      if (viewport) viewport.removeEventListener('change', onViewport);
    });
  });
  function initYouTube(){
    if (disposed) return;
    roots('[data-blx-video="youtube"]').forEach(function(wrapper){
      var iframe = wrapper.querySelector('iframe');
      if (!iframe || iframe.dataset.blxReady) return;
      iframe.dataset.blxReady = '1';
      if (window.origin && window.origin !== 'null' && /^https?:\/\//.test(window.origin)) {
        var iframeUrl = new URL(iframe.src);
        if (!iframeUrl.searchParams.has('origin')) {
          iframeUrl.searchParams.set('origin', window.origin);
          iframe.src = iframeUrl.toString();
        }
      }
      var player = new window.YT.Player(iframe, { events: {
        onReady: function(event){
          if (disposed) return;
          if (wrapper.dataset.muted === '1' || wrapper.dataset.autoplay === '1') event.target.mute();
          if (wrapper.dataset.autoplay === '1') event.target.playVideo();
        },
        onError: function(){ if (!disposed) showError(wrapper); }
      }});
      players.push(player);
    });
  }
  if (roots('[data-blx-video="youtube"]').length) {
    if (window.YT && window.YT.Player) initYouTube();
    else {
      if (!window.__blxYoutubeApiPromise) {
        window.__blxYoutubeApiPromise = new Promise(function(resolve, reject){
          var previous = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = function(){ if (previous) previous(); resolve(window.YT); };
          if (!document.querySelector('script[data-blx-youtube-api]')) {
            var script = document.createElement('script');
            script.dataset.blxYoutubeApi = '1';
            script.src = 'https://www.youtube.com/iframe_api';
            script.onerror = reject;
            document.head.appendChild(script);
          }
        });
      }
      window.__blxYoutubeApiPromise.then(initYouTube).catch(function(){ if (!disposed) roots('[data-blx-video="youtube"]').forEach(showError); });
    }
  }
  roots('[data-blx-video="vimeo"]').forEach(function(wrapper){
    var iframe = wrapper.querySelector('iframe');
    var subscribed = false;
    var subscribe = function(){
      if (!iframe || !iframe.contentWindow || subscribed) return;
      subscribed = true;
      iframe.contentWindow.postMessage(JSON.stringify({ method: 'addEventListener', value: 'error' }), 'https://player.vimeo.com');
    };
    var ping = function(){ if (iframe && iframe.contentWindow) iframe.contentWindow.postMessage(JSON.stringify({ method: 'ping' }), 'https://player.vimeo.com'); };
    var onMessage = function(event){
      if (!iframe || event.source !== iframe.contentWindow || event.origin !== 'https://player.vimeo.com') return;
      try {
        var message = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (message && (message.event === 'ready' || message.method === 'ping')) subscribe();
        if (message && (message.event === 'error' || message.error)) showError(wrapper);
      } catch { return; }
    };
    if (iframe) iframe.addEventListener('load', ping);
    addEventListener('message', onMessage);
    ping();
    cleanups.push(function(){
      if (iframe) iframe.removeEventListener('load', ping);
      removeEventListener('message', onMessage);
    });
  });
  return function(){
    disposed = true;
    cleanups.forEach(function(cleanup){ cleanup(); });
    players.forEach(function(player){ if (player.destroy) player.destroy(); });
  };
};

export const getVideoRuntimeScript = () => `<script>(function(){var cleanup=(${initVideoPlayers.toString()})(document);addEventListener('beforeunload',cleanup);})();</script>`;
