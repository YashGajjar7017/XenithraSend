interface XenithraLogoProps {
  size?: number
  showWordmark?: boolean
  monochrome?: boolean
  className?: string
}

/**
 * Simple, clean XenithraSend geometric mark on a white rounded square.
 */
export function XenithraLogo({
  size = 24,
  showWordmark = false,
  monochrome = false,
  className = ''
}: XenithraLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox='0 0 36 36'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        aria-hidden='true'
      >
        <rect
          x='1.5'
          y='1.5'
          width='33'
          height='33'
          rx='9'
          fill='#ffffff'
          stroke='#e4e4e7'
          strokeWidth='1.5'
        />
        <path
          d='M10.5 11L17.2 18L10.5 25M25.5 11L18.8 18L25.5 25'
          stroke='#09090b'
          strokeWidth='2.8'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>

      {showWordmark ? (
        <span
          className={`font-bold tracking-[-0.025em] ${
            monochrome ? 'text-white' : 'text-text-primary'
          }`}
          style={{ fontSize: Math.round(size * 0.72) }}
        >
          XenithraSend
        </span>
      ) : null}
    </span>
  )
}
