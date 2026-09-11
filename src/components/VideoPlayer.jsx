import React, { useEffect, useMemo, useRef } from 'react';
import { previewMediaUrl } from '../utils/mediaRefs';
import { getVideoEmbedUrl, initVideoPlayers, parseVideoSource, VIDEO_TOGGLE_CSS } from '../utils/video';

const VideoError = ({ href, background = false }) => (
  <p data-blx-video-error hidden role="alert" style={background
    ? { position: 'absolute', left: 16, bottom: 16, zIndex: 11, pointerEvents: 'auto', margin: 0, color: '#fff', background: '#7f1d1d', padding: '8px 12px', borderRadius: 6 }
    : { margin: '12px 0 0', textAlign: 'center', color: '#b91c1c' }}>
    <span>Não foi possível reproduzir o vídeo. </span>
    <a href={href} target="_blank" rel="noopener noreferrer">Abrir vídeo na origem</a>
  </p>
);

const VideoPlayer = ({ value, projectId, autoplay = false, loop = false, muted = false, controls = true, background = false, poster = '', style }) => {
  const rootRef = useRef(null);
  const source = useMemo(() => parseVideoSource(value, { projectId, fileOnly: background }), [value, projectId, background]);
  const reducedMotion = background && typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const shouldAutoplay = autoplay && !reducedMotion;
  const resolvedSourceUrl = source?.type === 'file' ? previewMediaUrl(source.url) : source?.url;
  const renderKey = `${resolvedSourceUrl}:${shouldAutoplay}:${loop}:${muted}:${controls}:${poster}`;

  useEffect(() => source && rootRef.current ? initVideoPlayers(rootRef.current) : undefined, [source, renderKey]);

  if (!source) return null;
  if (source.type === 'file') {
    return (
      <div key={renderKey} ref={rootRef} data-blx-video="file" data-autoplay={autoplay ? '1' : '0'} data-muted={muted ? '1' : '0'} {...(background ? { 'data-blx-hero-video': '' } : {})} style={background ? { position: 'absolute', inset: 0, pointerEvents: 'none' } : { width: '100%' }}>
        <video
          src={resolvedSourceUrl}
          autoPlay={shouldAutoplay}
          loop={loop || background}
          muted={muted || shouldAutoplay || background}
          controls={!background && controls}
          playsInline
          poster={poster ? previewMediaUrl(poster) : undefined}
          style={background ? { width: '100%', height: '100%', objectFit: 'cover' } : { display: 'block', width: '100%', height: 'auto', ...style }}
        />
        {(background || !controls) && (
          <button type="button" className="blx-video-toggle" data-blx-video-toggle aria-label={shouldAutoplay ? 'Pausar vídeo' : 'Reproduzir vídeo'} style={background ? { position: 'absolute', right: 16, bottom: 16, zIndex: 11, pointerEvents: 'auto' } : undefined}>
            {shouldAutoplay ? 'Pausar' : 'Reproduzir'}
          </button>
        )}
        <VideoError href={resolvedSourceUrl} background={background} />
        <style>{VIDEO_TOGGLE_CSS}</style>
      </div>
    );
  }

  const origin = typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol) ? window.location.origin : undefined;
  const src = getVideoEmbedUrl(source, { autoplay: shouldAutoplay, loop, muted, origin });
  return (
    <div key={renderKey} ref={rootRef} data-blx-video={source.type} data-autoplay={shouldAutoplay ? '1' : '0'} data-muted={muted ? '1' : '0'} style={{ width: '100%' }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9' }}>
        <iframe src={src} title="Vídeo" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
      </div>
      <VideoError href={source.url} />
      <style>{VIDEO_TOGGLE_CSS}</style>
    </div>
  );
};

export default VideoPlayer;
