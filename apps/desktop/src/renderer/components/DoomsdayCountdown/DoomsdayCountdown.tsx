import { useEffect, useState } from 'react'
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
 * First-run cinematic intro:
 * 1) Humans vs. AI Robots animated battleground
 * 2) XenithraSend logo reveal with classic warm Web Audio pad
 * 3) "All Coders Will Return In {time}" 1-year countdown -> smooth dock to header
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
      const t = window.setTimeout(() => setPhase('logo'), 2400)
      return () => window.clearTimeout(t)
    }
    if (phase === 'logo') {
      const t = window.setTimeout(() => setPhase('countdown'), 1800)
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

  return (
    <>
      {phase !== 'header' && (
        <div
          onClick={skipIntro}
          role='dialog'
          aria-label='Cinematic intro'
          style={{
            zIndex: zLayer.interrupt,
            pointerEvents: phase === 'minimizing' ? 'none' : 'auto'
          }}
          className={`fixed inset-0 flex items-center justify-center overflow-hidden bg-black transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            phase === 'minimizing' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {/* Cinematic letterbox bars */}
          <div className='pointer-events-none absolute inset-x-0 top-0 h-10 bg-black/95 border-b border-white/10' />
          <div className='pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-black/95 border-t border-white/10' />

          {phase === 'battle' ? (
            <div className='relative flex w-full max-w-[780px] flex-col items-center px-6 text-center animate-[as-scale-in_0.65s_ease-out]'>
              <span className='mb-4 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-white/85'>
                Cinematic Sequence • Humans vs AI Sentinels
              </span>

              <div className='relative flex w-full items-center justify-between gap-4 rounded-3xl border border-white/20 bg-white/[0.03] px-8 py-8 shadow-[0_0_90px_rgba(255,255,255,0.08)]'>
                {/* Human Resistance Fighters */}
                <div className='flex flex-col items-center gap-2'>
                  <svg width='112' height='112' viewBox='0 0 112 112' fill='none'>
                    <circle cx='56' cy='56' r='50' stroke='#38bdf8' strokeOpacity='0.35' strokeWidth='2' strokeDasharray='6 4' />
                    {/* Human silhouette + visor */}
                    <circle cx='56' cy='38' r='14' fill='#ffffff' />
                    <path d='M32 86C32 68 42 58 56 58C70 58 80 68 80 86' fill='#ffffff' />
                    <path d='M86 30L94 56L86 82' stroke='#38bdf8' strokeWidth='4' strokeLinecap='round' />
                  </svg>
                  <span className='font-mono text-[11px] font-bold uppercase tracking-widest text-sky-300'>
                    Human Resistance
                  </span>
                </div>

                {/* Energy Clash Arcs */}
                <div className='flex flex-1 flex-col items-center justify-center gap-2'>
                  <div className='h-1 w-full rounded-full bg-gradient-to-r from-sky-400 via-white to-red-500 animate-pulse shadow-[0_0_24px_rgba(255,255,255,0.6)]' />
                  <span className='font-mono text-[12px] font-extrabold tracking-[0.24em] text-white'>
                    FIGHT FOR CONTROL
                  </span>
                  <div className='h-0.5 w-3/4 rounded-full bg-gradient-to-r from-sky-400/60 via-white/80 to-red-500/60 animate-ping' />
                </div>

                {/* AI Robot Sentinels */}
                <div className='flex flex-col items-center gap-2'>
                  <svg width='112' height='112' viewBox='0 0 112 112' fill='none'>
                    <rect x='14' y='14' width='84' height='84' rx='22' stroke='#ef4444' strokeOpacity='0.45' strokeWidth='2' />
                    {/* Angular AI Robot Face */}
                    <polygon points='34,30 78,30 86,56 72,82 40,82 26,56' fill='#18181b' stroke='#ffffff' strokeWidth='2.2' />
                    {/* Glowing crimson robot eyes */}
                    <rect x='39' y='46' width='12' height='5' rx='2' fill='#ef4444' />
                    <rect x='61' y='46' width='12' height='5' rx='2' fill='#ef4444' />
                    <path d='M44 66H68' stroke='#ef4444' strokeWidth='2.5' strokeLinecap='round' />
                  </svg>
                  <span className='font-mono text-[11px] font-bold uppercase tracking-widest text-red-400'>
                    AI Robot Sentinels
                  </span>
                </div>
              </div>

              <p className='mt-5 text-[11.5px] uppercase tracking-[0.2em] text-white/50'>
                Click anywhere to advance
              </p>
            </div>
          ) : phase === 'logo' ? (
            <div className='relative flex flex-col items-center justify-center text-center animate-[as-scale-in_0.7s_ease-out]'>
              <div className='rounded-3xl border border-white/30 bg-white/5 p-8 shadow-[0_0_120px_rgba(255,255,255,0.18)]'>
                <XenithraLogo size={76} monochrome />
              </div>
              <p className='mt-6 text-[20px] font-bold uppercase tracking-[0.38em] text-white'>
                XenithraSend
              </p>
            </div>
          ) : (
            <div
              className={`relative flex flex-col items-center rounded-3xl border border-white/25 bg-black/95 px-12 py-10 text-center shadow-[0_0_100px_rgba(255,255,255,0.14)] transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
                    className='flex min-w-[82px] flex-col items-center rounded-2xl border border-white/25 bg-white/[0.04] px-3.5 py-3'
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
        onClick={() => setPhase('battle')}
        title='All coders will return — click to replay cinematic intro'
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        className={`mr-2 inline-flex items-center gap-2 rounded-full border border-border-primary bg-background-subtle px-3 py-1 text-[11px] font-medium text-text-primary transition-all duration-500 hover:border-text-secondary ${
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
