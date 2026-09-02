export default function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  }

  return (
    <img
      src="/quadrado_pin.png"
      alt=""
      aria-hidden="true"
      className={`animate-spin ${sizes[size]} ${className}`.trim()}
      style={{ animationDuration: '1.5s' }}
    />
  )
}
