import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  getOrCreateCountdownTargetMs,
  subscribeExperience,
  subscribeReplayIntro
} from '../../lifecycle/experienceStorage'
import { playHeroicFanfare, playMinimizeWhoosh } from '../../lifecycle/soundEngine'
import { XenithraLogo } from '../XenithraLogo'
import { zLayer } from '../../zLayer'

const FIRST_RUN_KEY = 'xenithrasend.intro.firstRunSeen'

function isFirstRun(): boolean {
  try {
    return window.localStorage.getItem(FIRST_RUN_KEY) !== '1'
  } catch {
    return true
  }
}

function markFirstRunSeen(): void {
  try {
    window.localStorage.setItem(FIRST_RUN_KEY, '1')
  } catch {}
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
  return { days, hours: pad(hours), minutes: pad(minutes), seconds: pad(seconds) }
}

type Phase = 'battle' | 'logo' | 'countdown' | 'minimizing' | 'header'

/**
 * Full-screen portal cinematic intro (never clipped by header backdrop-filter):
 * 1) Neon Gradient Humans vs. AI Robot Sentinels energy clash
 * 2) Multi-ring Prism XenithraSend logo reveal with classic warm Web Audio pad
 * 3) Gradient "All Coders Will Return In {time}" countdown -> smooth dock to header
 */
export function DoomsdayCountdown() {
  const [targetMs, setTargetMs] = useState(getOrCreateCountdownTargetMs)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [phase, setPhase] = useState<Phase>(() => (isFirstRun() ? 'battle' : 'header'))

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
    return subscribeReplayIntro(() => setPhase('battle'))
  }, [])

  useEffect(() => {
    if (phase === 'battle') {
      playHeroicFanfare()
      const t = window.setTimeout(() => setPhase('logo'), 2500)
      return () => window.clearTimeout(t)
    }
    if (phase === 'logo') {
      const t = window.setTimeout(() => setPhase('countdown'), 1900)
      return () => window.clearTimeout(t)
    }
    if (phase === 'countdown') {
      const t = window.setTimeout(() => {
        playMinimizeWhoosh()
        markFirstRunSeen()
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
    if (phase === 'battle') setPhase('logo')
    else if (phase === 'logo') setPhase('countdown')
    else if (phase === 'countdown') {
      playMinimizeWhoosh()
      markFirstRunSeen()
      setPhase('minimizing')
    }
  }

  const overlay =
    phase !== 'header' && typeof document !== 'undefined'
      ? createPortal(
          <div
            onClick={skipIntro}
            role='dialog'
            aria-label='Cinematic intro'
            style={{
              zIndex: zLayer.interrupt,
              pointerEvents: phase === 'minimizing' ? 'none' : 'auto',
              background:
                'radial-gradient(circle at 25% 25%, rgba(56, 189, 248, 0.24), transparent 45%), radial-gradient(circle at 75% 75%, rgba(217, 70, 239, 0.24), transparent 45%), #04060e'
            }}
            className={`fixed inset-0 flex items-center justify-center overflow-hidden transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              phase === 'minimizing' ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {/* Orbiting prism glow rings */}
            <div
              aria-hidden
              className='pointer-events-none absolute h-[540px] w-[540px] rounded-full border border-cyan-400/20 animate-[spin_18s_linear_infinite]'
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(56,189,248,0.18), rgba(168,85,247,0.18), rgba(236,72,153,0.18), transparent)'
              }}
            />
            <div
              aria-hidden
              className='pointer-events-none absolute h-[380px] w-[380px] rounded-full border border-fuchsia-400/25 animate-[spin_12s_linear_infinite_reverse]'
            />

            {phase === 'battle' ? (
              <div className='relative flex w-full max-w-[820px] flex-col items-center px-6 text-center animate-[as-scale-in_0.65s_ease-out]'>
                <span className='mb-5 rounded-full border border-cyan-400/40 bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-fuchsia-500/20 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.26em] text-cyan-200 backdrop-blur-xl'>
                  Quantum Resistance • Humans vs AI Sentinels
                </span>

                <div className='relative flex w-full items-center justify-between gap-6 rounded-3xl border border-white/25 bg-white/[0.06] px-10 py-9 shadow-[0_0_120px_rgba(139,92,246,0.28),inset_0_1px_1px_rgba(255,255,255,0.35)] backdrop-blur-2xl'>
                  {/* Human Resistance */}
                  <div className='flex flex-col items-center gap-2.5'>
                    <div className='relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/25 to-blue-600/25 p-2 shadow-[0_0_40px_rgba(56,189,248,0.45)]'>
                      <svg width='92' height='92' viewBox='0 0 112 112' fill='none'>
                        <circle
                          cx='56'
                          cy='56'
                          r='48'
                          stroke='url(#humanGrad)'
                          strokeWidth='2.5'
                          strokeDasharray='8 4'
                        />
                        <circle cx='56' cy='38' r='14' fill='#e0f2fe' />
                        <path
                          d='M32 86C32 68 42 58 56 58C70 58 80 68 80 86'
                          fill='url(#humanGrad)'
                        />
                        <defs>
                          <linearGradient id='humanGrad' x1='0' y1='0' x2='112' y2='112'>
                            <stop offset='0%' stopColor='#38bdf8' />
                            <stop offset='100%' stopColor='#818cf8' />
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>
                    <span className='bg-gradient-to-r from-cyan-300 to-indigo-300 bg-clip-text font-mono text-[12px] font-bold uppercase tracking-widest text-transparent'>
                      Human Resistance
                    </span>
                  </div>

                  {/* Energy Clash */}
                  <div className='flex flex-1 flex-col items-center justify-center gap-3'>
                    <div className='h-1.5 w-full rounded-full bg-gradient-to-r from-cyan-400 via-white to-fuchsia-500 shadow-[0_0_28px_rgba(232,121,249,0.75)] animate-pulse' />
                    <span className='bg-gradient-to-r from-cyan-200 via-white to-pink-300 bg-clip-text font-mono text-[14px] font-black tracking-[0.26em] text-transparent'>
                      FIGHT FOR CONTROL
                    </span>
                    <div className='h-0.5 w-4/5 rounded-full bg-gradient-to-r from-sky-400/70 via-violet-300 to-rose-500/70 animate-ping' />
                  </div>

                  {/* AI Robot Sentinels */}
                  <div className='flex flex-col items-center gap-2.5'>
                    <div className='relative flex h-28 w-28 items-center justify-center rounded-3xl bg-gradient-to-br from-rose-500/25 to-fuchsia-600/25 p-2 shadow-[0_0_40px_rgba(244,63,94,0.45)]'>
                      <svg width='92' height='92' viewBox='0 0 112 112' fill='none'>
                        <polygon
                          points='34,26 78,26 88,56 72,86 40,86 24,56'
                          fill='#140b18'
                          stroke='url(#aiGrad)'
                          strokeWidth='2.5'
                        />
                        <rect x='38' y='45' width='13' height='6' rx='2' fill='#fb7185' />
                        <rect x='61' y='45' width='13' height='6' rx='2' fill='#fb7185' />
                        <path
                          d='M44 68H68'
                          stroke='#f43f5e'
                          strokeWidth='3'
                          strokeLinecap='round'
                        />
                        <defs>
                          <linearGradient id='aiGrad' x1='0' y1='0' x2='112' y2='112'>
                            <stop offset='0%' stopColor='#fb7185' />
                            <stop offset='100%' stopColor='#d946ef' />
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>
                    <span className='bg-gradient-to-r from-rose-300 to-fuchsia-300 bg-clip-text font-mono text-[12px] font-bold uppercase tracking-widest text-transparent'>
                      AI Robot Sentinels
                    </span>
                  </div>
                </div>

                <p className='mt-5 text-[11.5px] uppercase tracking-[0.2em] text-white/60'>
                  Click anywhere to advance
                </p>
              </div>
            ) : phase === 'logo' ? (
              <div className='relative flex flex-col items-center justify-center text-center animate-[as-scale-in_0.7s_ease-out]'>
                <div className='rounded-3xl border border-white/35 bg-gradient-to-br from-cyan-400/20 via-violet-500/20 to-fuchsia-500/20 p-9 shadow-[0_0_130px_rgba(139,92,246,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] backdrop-blur-2xl'>
                  <XenithraLogo size={82} monochrome />
                </div>
                <p className='mt-6 bg-gradient-to-r from-cyan-300 via-white to-fuchsia-300 bg-clip-text text-[24px] font-black uppercase tracking-[0.38em] text-transparent'>
                  XenithraSend
                </p>
              </div>
            ) : (
              <div
                className={`relative flex flex-col items-center rounded-3xl border border-white/30 bg-white/[0.08] px-12 py-10 text-center shadow-[0_0_120px_rgba(56,189,248,0.28),inset_0_1px_1px_rgba(255,255,255,0.4)] backdrop-blur-2xl transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  phase === 'minimizing'
                    ? 'translate-x-[38vw] -translate-y-[45vh] scale-[0.16] opacity-0'
                    : 'translate-x-0 translate-y-0 scale-100 opacity-100 animate-[as-scale-in_0.55s_ease-out]'
                }`}
              >
                <div className='mb-4 flex items-center gap-2.5'>
                  <XenithraLogo size={24} monochrome />
                  <span className='rounded-full border border-white/30 bg-gradient-to-r from-cyan-400/20 to-fuchsia-400/20 px-3 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-cyan-200'>
                    Standby Protocol
                  </span>
                </div>

                <h2 className='m-0 bg-gradient-to-r from-cyan-200 via-white to-fuchsia-200 bg-clip-text text-[28px] font-extrabold uppercase tracking-[0.06em] text-transparent'>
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
                      className='flex min-w-[84px] flex-col items-center rounded-2xl border border-white/25 bg-gradient-to-b from-white/15 to-white/[0.03] px-3.5 py-3 shadow-inner'
                    >
                      <span className='bg-gradient-to-b from-white to-cyan-200 bg-clip-text text-[32px] font-bold leading-none tracking-tight text-transparent'>
                        {unit.val}
                      </span>
                      <span className='mt-2 text-[10px] tracking-[0.2em] text-white/70'>
                        {unit.label}
                      </span>
                    </div>
                  ))}
                </div>

                <p className='m-0 text-[11px] uppercase tracking-[0.18em] text-white/60'>
                  Click anywhere to minimize
                </p>
              </div>
            )}
          </div>,
          document.body
        )
      : null

  return (
    <>
      {overlay}
      <button
        type='button'
        onClick={() => setPhase('battle')}
        title='All coders will return — click to replay cinematic intro'
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        className={`mr-1 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.08] px-3 py-1 text-[11px] font-medium text-text-primary backdrop-blur-xl transition-all duration-500 hover:border-cyan-300/60 hover:bg-white/[0.14] ${
          phase === 'header'
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-2 scale-90 opacity-0'
        }`}
      >
        <span className='h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400' />
        <span className='hidden sm:inline text-text-muted'>All coders return in</span>
        <span className='font-mono font-semibold text-text-primary'>{compactText}</span>
      </button>
    </>
  )
}
