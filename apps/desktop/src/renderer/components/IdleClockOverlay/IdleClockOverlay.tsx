import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { zLayer } from '../../zLayer'

const IDLE_TIMEOUT_MS = 2 * 60 * 1000 // 2 minutes

/**
 * Displays a full-screen Apple Liquid Glass clock & botanical-aurora wallpaper
 * when the user is idle for 2 minutes. Wakes immediately on any input.
 */
export function IdleClockOverlay() {
  const [idle, setIdle] = useState(false)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timer: number | null = null

    const resetIdle = () => {
      setIdle(false)
      if (timer !== null) window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        setNow(new Date())
        setIdle(true)
      }, IDLE_TIMEOUT_MS)
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'] as const
    for (const ev of events) {
      window.addEventListener(ev, resetIdle, { passive: true })
    }
    resetIdle()

    return () => {
      if (timer !== null) window.clearTimeout(timer)
      for (const ev of events) {
        window.removeEventListener(ev, resetIdle)
      }
    }
  }, [])

  useEffect(() => {
    if (!idle) return
    const tick = window.setInterval(() => {
      if (!document.hidden) setNow(new Date())
    }, 1000)
    return () => window.clearInterval(tick)
  }, [idle])

  if (!idle || typeof document === 'undefined') return null

  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })

  return createPortal(
    <div
      role='dialog'
      aria-label='Idle clock screensaver'
      style={{
        zIndex: zLayer.interrupt + 10,
        backgroundColor: '#030d08',
        backgroundImage:
          'radial-gradient(ellipse 55% 48% at 50% 42%, rgba(251, 146, 60, 0.45), transparent 55%), radial-gradient(ellipse 75% 60% at 20% 82%, rgba(16, 185, 129, 0.36), transparent 60%), radial-gradient(ellipse 70% 55% at 85% 75%, rgba(5, 150, 105, 0.32), transparent 58%)'
      }}
      className='fixed inset-0 flex flex-col items-center justify-center overflow-hidden select-none animate-[as-fade-in_0.6s_ease-out]'
    >
      <p className='m-0 mb-3 text-[15px] font-medium tracking-[0.18em] uppercase text-white/75'>
        {dateLabel}
      </p>

      {/* Refractive Liquid Glass Clock Numerals */}
      <div
        className='flex items-center justify-center rounded-[44px] border border-white/25 bg-white/[0.06] px-12 py-6 shadow-[inset_0_2px_4px_rgba(255,255,255,0.45),inset_0_-2px_6px_rgba(0,0,0,0.35),0_30px_90px_rgba(0,0,0,0.55)] backdrop-blur-[24px]'
      >
        <span
          className='font-sans text-[128px] font-extrabold leading-none tracking-[-0.04em] text-transparent sm:text-[164px]'
          style={{
            backgroundImage:
              'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.35) 52%, rgba(251,146,60,0.55) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextStroke: '1.5px rgba(255,255,255,0.48)'
          }}
        >
          {hours}:{minutes}
        </span>
      </div>

      <p className='m-0 mt-8 text-[12px] uppercase tracking-[0.22em] text-white/50'>
        XenithraSend Standby • Move mouse or press any key to wake
      </p>
    </div>,
    document.body
  )
}
