interface XenithraLogoProps {
  size?: number
  showWordmark?: boolean
  monochrome?: boolean
  className?: string
}

/**
 * Crisp vector XenithraSend emblem and optional wordmark.
 */
export function XenithraLogo({
  size = 24,
  showWordmark = false,
  monochrome = false,
  className = ''
}: XenithraLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox='0 0 32 32'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        aria-hidden='true'
      >
        <rect
          x='1.5'
          y='1.5'
          width='29'
          height='29'
          rx='8'
          fill={monochrome ? '#000000' : 'currentColor'}
          fillOpacity={monochrome ? 1 : 0.12}
          stroke={monochrome ? '#ffffff' : 'currentColor'}
          strokeWidth='2'
        />
        <path
          d='M9.5 9.5L22.5 22.5M22.5 9.5L9.5 22.5'
          stroke={monochrome ? '#ffffff' : 'currentColor'}
          strokeWidth='2.6'
          strokeLinecap='round'
        />
        <circle cx='16' cy='16' r='2.5' fill={monochrome ? '#ffffff' : 'currentColor'} />
      </svg>
      {showWordmark ? (
        <span
          className={`font-bold tracking-[-0.02em] ${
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
