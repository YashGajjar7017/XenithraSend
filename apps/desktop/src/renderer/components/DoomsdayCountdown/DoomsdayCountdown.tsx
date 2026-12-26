import { useEffect, useState } from 'react'
import {
  getOrCreateCountdownTargetMs,
  subscribeExperience,
  subscribeReplayIntro
} from '../../lifecycle/experienceStorage'
import { playHeroicFanfare, playMinimizeWhoosh } from '../../lifecycle/soundEngine'
import { XenithraLogo } from '../XenithraLogo'
import { zLayer } from '../../zLayer'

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

type Phase = 'logo' | 'countdown' | 'minimizing' | 'header'

/**
 * Full-screen Black & White intro:
 * 1) XenithraSend logo reveal with heroic Web Audio fanfare
 * 2) "All Coders Will Return In {time}" 1-year countdown
 * 3) Smooth minimize animation into the header countdown pill
 * Pauses timer ticks when document is hidden to save CPU/RAM.
 */
export function DoomsdayCountdown() {
  const [targetMs, setTargetMs] = useState(getOrCreateCountdownTargetMs)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [phase, setPhase] = useState<Phase>('logo')

  useEffect(() => {
    let interval: number | null = null
    const start = () => {
      if (interval !== null) return
      setNowMs(Date.now())
      interval = window.setInterval(() => setNowMs(Date.now()), 1000)
    }
    const stop = () => {
      if (interval !== null) {
        window.clearInterval(interval)
        interval = null
      }
    }
    const onVis = () => (document.hidden ? stop() : start())
    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  useEffect(() => {
    return subscribeExperience(() => setTargetMs(getOrCreateCountdownTargetMs()))
  }, [])

  useEffect(() => {
    return subscribeReplayIntro(() => setPhase('logo'))
  }, [])

  useEffect(() => {
    if (phase === 'logo') {
      playHeroicFanfare()
      const t = window.setTimeout(() => setPhase('countdown'), 2000)
      return () => window.clearTimeout(t)
    }
    if (phase === 'countdown') {
      const t = window.setTimeout(() => {
        playMinimizeWhoosh()
        setPhase('minimizing')
      }, 2800)
      return () => window.clearTimeout(t)
    }
    if (phase === 'minimizing') {
      const t = window.setTimeout(() => setPhase('header'), 850)
      return () => window.clearTimeout(t)
    }
  }, [phase])

  const { days, hours, minutes, seconds } = formatRemaining(targetMs, nowMs)
  const compactText = `${days}d ${hours}h ${minutes}m ${seconds}s`

  const skipIntro = () => {
    if (phase === 'logo') {
      setPhase('countdown')
    } else if (phase === 'countdown') {
      playMinimizeWhoosh()
      setPhase('minimizing')
    }
  }

  return (
    <>
      {phase !== 'header' && (
        <div
          onClick={skipIntro}
          role='dialog'
          aria-label='All coders will return countdown'
          style={{
            zIndex: zLayer.interrupt,
            pointerEvents: phase === 'minimizing' ? 'none' : 'auto'
          }}
          className={`fixed inset-0 flex items-center justify-center overflow-hidden bg-black transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            phase === 'minimizing' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            aria-hidden
            className='pointer-events-none absolute inset-0 opacity-20'
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '42px 42px'
            }}
          />

          {phase === 'logo' ? (
            <div className='relative flex flex-col items-center justify-center text-center animate-[as-scale-in_0.7s_ease-out]'>
              <div className='rounded-3xl border border-white/30 bg-black p-8 shadow-[0_0_120px_rgba(255,255,255,0.18)]'>
                <XenithraLogo size={76} monochrome />
              </div>
              <p className='mt-6 text-[18px] font-bold uppercase tracking-[0.38em] text-white'>
                XenithraSend
              </p>
            </div>
          ) : (
            <div
              className={`relative flex flex-col items-center rounded-2xl border border-white/25 bg-black/95 px-12 py-10 text-center shadow-[0_0_100px_rgba(255,255,255,0.14)] transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                phase === 'minimizing'
                  ? 'translate-x-[38vw] -translate-y-[45vh] scale-[0.16] opacity-0'
                  : 'translate-x-0 translate-y-0 scale-100 opacity-100 animate-[as-scale-in_0.55s_ease-out]'
              }`}
            >
              <div className='mb-4 flex items-center gap-2.5'>
                <XenithraLogo size={22} monochrome />
                <span className='rounded-full border border-white/30 bg-white/10 px-3 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-white'>
                  Standby Protocol
                </span>
              </div>

              <h2 className='m-0 text-[28px] font-extrabold uppercase tracking-[0.06em] text-white'>
                All Coders Will Return In
              </h2>

              <div className='my-7 flex items-center gap-3.5 font-mono text-white'>
                {[
                  { val: String(days), label: 'DAYS' },
                  { val: hours, label: 'HRS' },
                  { val: minutes, label: 'MIN' },
                  { val: seconds, label: 'SEC' }
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className='flex min-w-[82px] flex-col items-center rounded-xl border border-white/25 bg-white/[0.04] px-3.5 py-3'
                  >
                    <span className='text-[32px] font-bold leading-none tracking-tight text-white'>
                      {unit.val}
                    </span>
                    <span className='mt-2 text-[10px] tracking-[0.2em] text-white/60'>
                      {unit.label}
                    </span>
                  </div>
                ))}
              </div>

              <p className='m-0 text-[11px] uppercase tracking-[0.18em] text-white/50'>
                Click anywhere to minimize
              </p>
            </div>
          )}
        </div>
      )}

      <button
        type='button'
        onClick={() => setPhase('logo')}
        title='All coders will return — click to expand'
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        className={`mr-4 inline-flex items-center gap-2 rounded-full border border-border-primary bg-background-subtle px-3 py-1 text-[11px] font-medium text-text-primary transition-all duration-500 hover:border-text-secondary ${
          phase === 'header'
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-2 scale-90 opacity-0'
        }`}
      >
        <span className='h-1.5 w-1.5 animate-pulse rounded-full bg-text-primary' />
        <span className='hidden sm:inline text-text-muted'>All coders return in</span>
        <span className='font-mono font-semibold text-text-primary'>{compactText}</span>
      </button>
    </>
  )
}
