import { isSoundEnabled } from './experienceStorage'

let ctx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  if (!ctx) ctx = new AudioCtx()
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {})
  }
  return ctx
}

/**
 * Plays a deep cinematic sub-bass drone + high harmonic shimmer for the B&W intro.
 */
export function playIntroDrone(): void {
  if (!isSoundEnabled()) return
  const audio = getAudioContext()
  if (!audio) return

  const now = audio.currentTime
  const master = audio.createGain()
  master.gain.setValueAtTime(0.001, now)
  master.gain.exponentialRampToValueAtTime(0.14, now + 0.35)
  master.gain.exponentialRampToValueAtTime(0.001, now + 2.5)
  master.connect(audio.destination)

  const sub = audio.createOscillator()
  sub.type = 'sawtooth'
  sub.frequency.setValueAtTime(55, now)
  sub.frequency.exponentialRampToValueAtTime(41.2, now + 2.4)

  const filter = audio.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(180, now)
  filter.frequency.exponentialRampToValueAtTime(520, now + 1.2)
  filter.frequency.exponentialRampToValueAtTime(140, now + 2.5)

  sub.connect(filter)
  filter.connect(master)
  sub.start(now)
  sub.stop(now + 2.55)

  const shimmer = audio.createOscillator()
  shimmer.type = 'sine'
  shimmer.frequency.setValueAtTime(440, now + 0.15)
  shimmer.frequency.exponentialRampToValueAtTime(660, now + 1.8)

  const shimmerGain = audio.createGain()
  shimmerGain.gain.setValueAtTime(0.001, now)
  shimmerGain.gain.exponentialRampToValueAtTime(0.03, now + 0.6)
  shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 2.2)

  shimmer.connect(shimmerGain)
  shimmerGain.connect(audio.destination)
  shimmer.start(now + 0.15)
  shimmer.stop(now + 2.25)
}

/**
 * Plays a smooth filtered sweep + crisp chime when minimizing to the header.
 */
export function playMinimizeWhoosh(): void {
  if (!isSoundEnabled()) return
  const audio = getAudioContext()
  if (!audio) return

  const now = audio.currentTime
  const osc = audio.createOscillator()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(220, now)
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.45)

  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.001, now)
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.12)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55)

  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(now)
  osc.stop(now + 0.6)
}

/**
 * Plays a subtle digital mining tick for Proof-of-Work chunk verification.
 */
export function playMineTick(): void {
  if (!isSoundEnabled()) return
  const audio = getAudioContext()
  if (!audio) return

  const now = audio.currentTime
  const osc = audio.createOscillator()
  osc.type = 'square'
  osc.frequency.setValueAtTime(980 + Math.random() * 260, now)

  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.018, now)
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.04)

  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(now)
  osc.stop(now + 0.045)
}

/**
 * Plays a clean two-note harmonic chime when a transfer completes.
 */
export function playTransferComplete(): void {
  if (!isSoundEnabled()) return
  const audio = getAudioContext()
  if (!audio) return

  const now = audio.currentTime
  ;[523.25, 659.25].forEach((freq, idx) => {
    const osc = audio.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + idx * 0.09)

    const gain = audio.createGain()
    gain.gain.setValueAtTime(0.001, now + idx * 0.09)
    gain.gain.exponentialRampToValueAtTime(0.07, now + idx * 0.09 + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.35)

    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start(now + idx * 0.09)
    osc.stop(now + idx * 0.09 + 0.38)
  })
}
