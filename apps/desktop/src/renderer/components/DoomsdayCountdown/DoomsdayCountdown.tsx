import { useEffect, useState } from 'react'
import {
  getOrCreateCountdownTargetMs,
  subscribeExperience,
  subscribeReplayIntro
} from '../../lifecycle/experienceStorage'
import { playIntroDrone, playMinimizeWhoosh } from '../../lifecycle/soundEngine'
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

type Phase = 'intro' | 'minimizing' | 'header'

/**
 * Full-screen Black & White intro ("The Coders Will Return in {time}")
 * with Web Audio synthesized sound effects and smooth transition to the header.
 */
export function DoomsdayCountdown() {
  const [targetMs, setTargetMs] = useState(getOrCreateCountdownTargetMs)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [phase, setPhase] = useState<Phase>('intro')

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    return subscribeExperience(() => {
      setTargetMs(getOrCreateCountdownTargetMs())
    })
  }, [])

  useEffect(() => {
    return subscribeReplayIntro(() => {
      setPhase('intro')
    })
  }, [])

  useEffect(() => {
    if (phase !== 'intro') return
    playIntroDrone()
    const t1 = window.setTimeout(() => {
      playMinimizeWhoosh()
      setPhase('minimizing')
    }, 3000)
    return () => window.clearTimeout(t1)
  }, [phase])

  useEffect(() => {
    if (phase !== 'minimizing') return
    const t2 = window.setTimeout(() => setPhase('header'), 750)
    return () => window.clearTimeout(t2)
  }, [phase])

  const { days, hours, minutes, seconds } = formatRemaining(targetMs, nowMs)
  const compactText = `${days}d ${hours}h ${minutes}m ${seconds}s`

  const skipIntro = () => {
    if (phase === 'intro') {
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
          aria-label='The coders will return countdown'
          style={{
            zIndex: zLayer.interrupt,
            pointerEvents: phase === 'intro' ? 'auto' : 'none'
          }}
          className={`fixed inset-0 flex items-center justify-center overflow-hidden bg-black transition-opacity duration-700 ease-out ${
            phase === 'minimizing' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {/* Subtle B&W radial & grid atmosphere */}
          <div
            aria-hidden
            className='pointer-events-none absolute inset-0 opacity-25'
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '42px 42px'
            }}
          />
          <div
            aria-hidden
            className='pointer-events-none absolute h-[520px] w-[520px] rounded-full bg-white/[0.06] blur-[110px]'
          />

          <div
            className={`relative flex flex-col items-center rounded-2xl border border-white/25 bg-black/90 px-12 py-10 text-center shadow-[0_0_100px_rgba(255,255,255,0.12)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              phase === 'minimizing'
                ? 'translate-x-[38vw] -translate-y-[45vh] scale-[0.18] opacity-0'
                : 'translate-x-0 translate-y-0 scale-100 opacity-100'
            }`}
          >
            <span className='mb-4 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-white'>
              <span className='h-2 w-2 animate-ping rounded-full bg-white' />
              XenithraSend • Standby Protocol
            </span>

            <h2 className='m-0 text-[28px] font-extrabold uppercase tracking-[0.06em] text-white'>
              The Coders Will Return In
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
                  className='flex min-w-[82px] flex-col items-center rounded-xl border border-white/25 bg-white/[0.04] px-3.5 py-3 shadow-inner'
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

            <p className='m-0 text-[11.5px] uppercase tracking-[0.18em] text-white/50'>
              Initializing P2P Engine • Click anywhere to dock
            </p>
          </div>
        </div>
      )}

      <button
        type='button'
        onClick={() => {
          playIntroDrone()
          setPhase('intro')
        }}
        title='The coders will return — click to expand'
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        className={`mr-4 inline-flex items-center gap-2 rounded-full border border-border-primary bg-background-subtle px-3 py-1 text-[11px] font-medium text-text-primary transition-all duration-500 hover:border-text-secondary ${
          phase === 'header'
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-2 scale-90 opacity-0'
        }`}
      >
        <span className='h-1.5 w-1.5 animate-pulse rounded-full bg-text-primary' />
        <span className='hidden sm:inline text-text-muted'>Coders return in</span>
        <span className='font-mono font-semibold text-text-primary'>{compactText}</span>
      </button>
    </>
  )
}
