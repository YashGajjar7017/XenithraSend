import { useEffect, useState } from 'react'
import { zLayer } from '../../zLayer'

const STORAGE_KEY = 'xenithrasend.doomsday.target'
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000

function getOrCreateTargetMs(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? Number(raw) : NaN
    if (Number.isFinite(parsed) && parsed > Date.now()) {
      return parsed
    }
    const target = Date.now() + ONE_YEAR_MS
    window.localStorage.setItem(STORAGE_KEY, String(target))
    return target
  } catch {
    return Date.now() + ONE_YEAR_MS
  }
}

interface CountdownParts {
  days: number
  hours: string
  minutes: string
  seconds: string
}

function formatRemaining(targetMs: number, nowMs: number): CountdownParts {
  const diff = Math.max(0, targetMs - nowMs)
  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    days,
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds)
  }
}

type Phase = 'intro' | 'minimizing' | 'header'

/**
 * Displays the Doomsday startup theme ("App developer will return into Doomsday")
 * with a 1-year countdown timer, then smoothly minimizes and docks into the header.
 */
export function DoomsdayCountdown() {
  const [targetMs] = useState(getOrCreateTargetMs)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [phase, setPhase] = useState<Phase>('intro')

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (phase !== 'intro') return
    const t1 = window.setTimeout(() => setPhase('minimizing'), 2600)
    return () => window.clearTimeout(t1)
  }, [phase])

  useEffect(() => {
    if (phase !== 'minimizing') return
    const t2 = window.setTimeout(() => setPhase('header'), 700)
    return () => window.clearTimeout(t2)
  }, [phase])

  const { days, hours, minutes, seconds } = formatRemaining(targetMs, nowMs)
  const compactText = `${days}d ${hours}h ${minutes}m ${seconds}s`

  const skipIntro = () => {
    if (phase === 'intro') setPhase('minimizing')
  }

  return (
    <>
      {phase !== 'header' && (
        <div
          onClick={skipIntro}
          role='dialog'
          aria-label='Doomsday countdown'
          style={{
            zIndex: zLayer.interrupt,
            background:
              phase === 'intro'
                ? 'radial-gradient(circle at 50% 42%, rgba(185, 28, 28, 0.28) 0%, rgba(15, 10, 14, 0.96) 62%, rgba(7, 7, 10, 0.99) 100%)'
                : 'transparent',
            pointerEvents: phase === 'intro' ? 'auto' : 'none'
          }}
          className={`fixed inset-0 flex items-center justify-center transition-all duration-700 ease-out ${
            phase === 'minimizing' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className={`flex flex-col items-center rounded-2xl border border-red-500/35 bg-[#120b0e]/90 px-10 py-8 text-center shadow-[0_0_80px_rgba(220,38,38,0.28)] backdrop-blur-md transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              phase === 'minimizing'
                ? 'translate-x-[36vw] -translate-y-[44vh] scale-[0.22] opacity-0'
                : 'translate-x-0 translate-y-0 scale-100 opacity-100'
            }`}
          >
            <span className='mb-3 inline-flex items-center gap-2 rounded-full border border-red-500/40 bg-red-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-red-300'>
              <span className='h-2 w-2 animate-pulse rounded-full bg-red-500' />
              XenithraSend • Doomsday Protocol
            </span>

            <h2 className='m-0 text-[26px] font-bold tracking-[-0.02em] text-white'>
              App developer will return into Doomsday
            </h2>

            <p className='mb-6 mt-2 text-[13px] text-red-200/75'>
              1-year countdown active — minimizing to header
            </p>

            <div className='flex items-center gap-3 font-mono text-white'>
              {[
                { val: String(days), label: 'DAYS' },
                { val: hours, label: 'HRS' },
                { val: minutes, label: 'MIN' },
                { val: seconds, label: 'SEC' }
              ].map((unit) => (
                <div
                  key={unit.label}
                  className='flex min-w-[74px] flex-col items-center rounded-xl border border-red-500/30 bg-black/50 px-3 py-2.5'
                >
                  <span className='text-[28px] font-bold leading-none text-red-400'>
                    {unit.val}
                  </span>
                  <span className='mt-1.5 text-[10px] tracking-[0.16em] text-red-200/60'>
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        type='button'
        onClick={() => setPhase('intro')}
        title='App developer will return into Doomsday — click to expand'
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        className={`mr-4 inline-flex items-center gap-2 rounded-full border border-red-500/35 bg-red-500/10 px-3 py-1 text-[11px] font-medium text-red-300 transition-all duration-500 hover:border-red-400/60 hover:bg-red-500/20 ${
          phase === 'header'
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-2 scale-90 opacity-0'
        }`}
      >
        <span className='h-1.5 w-1.5 animate-pulse rounded-full bg-red-500' />
        <span className='hidden sm:inline text-red-200/80'>Doomsday Return:</span>
        <span className='font-mono font-semibold text-red-300'>{compactText}</span>
      </button>
    </>
  )
}
