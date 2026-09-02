import LoadingSpinner from './LoadingSpinner';

export default function PublishOverlay({ visible, progress = 0, label = 'Publicando...' }) {
  if (!visible) return null;

  const pct = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(8, 12, 22, 0.8)',
        backdropFilter: 'blur(3px)',
        zIndex: 100000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '18px',
      }}
    >
      <LoadingSpinner size="lg" />
      <div
        style={{
          color: '#fff',
          fontSize: '12px',
          fontWeight: 700,
          textAlign: 'center',
          width: '260px',
          minHeight: '32px',
          lineHeight: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {label}
      </div>
      <div
        style={{
          width: '280px',
          maxWidth: '70vw',
          height: '8px',
          background: 'rgba(255,255,255,0.15)',
          borderRadius: '999px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: 'linear-gradient(90deg, var(--primary-color, #2563eb), #60a5fa)',
            borderRadius: '999px',
            transition: 'width 0.35s ease',
          }}
        />
      </div>
      <div
        style={{
          color: 'rgba(255,255,255,0.75)',
          fontSize: '12px',
          fontWeight: 700,
          letterSpacing: '0.5px',
        }}
      >
        {pct}%
      </div>
    </div>
  );
}
