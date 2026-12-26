import { useId } from 'react'

interface XenithraLogoProps {
  size?: number
  showWordmark?: boolean
  monochrome?: boolean
  className?: string
}

/**
 * Sleek XenithraSend geometric interlocking-chevron X-portal emblem and wordmark.
 */
export function XenithraLogo({
  size = 24,
  showWordmark = false,
  monochrome = false,
  className = ''
}: XenithraLogoProps) {
  const gradId = useId().replace(/:/g, '')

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
        <defs>
          <linearGradient id={`${gradId}-bg`} x1='0' y1='0' x2='36' y2='36' gradientUnits='userSpaceOnUse'>
            <stop offset='0%' stopColor={monochrome ? '#000000' : '#0f172a'} />
            <stop offset='100%' stopColor={monochrome ? '#111111' : '#1e1b4b'} />
          </linearGradient>
          <linearGradient id={`${gradId}-stroke`} x1='7' y1='7' x2='29' y2='29' gradientUnits='userSpaceOnUse'>
            <stop offset='0%' stopColor={monochrome ? '#ffffff' : '#38bdf8'} />
            <stop offset='50%' stopColor={monochrome ? '#e5e5e5' : '#818cf8'} />
            <stop offset='100%' stopColor={monochrome ? '#ffffff' : '#e879f9'} />
          </linearGradient>
        </defs>

        <rect
          x='1.5'
          y='1.5'
          width='33'
          height='33'
          rx='9.5'
          fill={`url(#${gradId}-bg)`}
          stroke={`url(#${gradId}-stroke)`}
          strokeWidth='1.75'
          strokeOpacity={monochrome ? 0.85 : 0.75}
        />

        {/* Interlocking aerodynamic transfer chevrons forming an X */}
        <path
          d='M10 10.5L17.2 17.7L10 25.5'
          stroke={`url(#${gradId}-stroke)`}
          strokeWidth='2.8'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
        <path
          d='M26 10.5L18.8 17.7L26 25.5'
          stroke={`url(#${gradId}-stroke)`}
          strokeWidth='2.8'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
        <circle
          cx='18'
          cy='18'
          r='2.2'
          fill={monochrome ? '#ffffff' : '#38bdf8'}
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
