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
 * Plays a warm, classic ambient chord pad + soft piano-like arpeggio for the B&W intro.
 */
export function playHeroicFanfare(): void {
  if (!isSoundEnabled() || (typeof document !== 'undefined' && document.hidden)) return
  const audio = getAudioContext()
  if (!audio) return

  const now = audio.currentTime
  const filter = audio.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(680, now)
  filter.frequency.exponentialRampToValueAtTime(1250, now + 1.8)
  filter.frequency.exponentialRampToValueAtTime(540, now + 3.8)

  const master = audio.createGain()
  master.gain.setValueAtTime(0.0001, now)
  master.gain.exponentialRampToValueAtTime(0.11, now + 0.65)
  master.gain.exponentialRampToValueAtTime(0.075, now + 2.4)
  master.gain.exponentialRampToValueAtTime(0.0001, now + 4.0)
  filter.connect(master)
  master.connect(audio.destination)

  // Warm detuned sine/triangle pad (C2, G2, C3, Eb3, G3)
  const padFreqs = [65.41, 98.0, 130.81, 155.56, 196.0]
  for (const freq of padFreqs) {
    for (const detune of [-4, 4]) {
      const osc = audio.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now)
      osc.detune.setValueAtTime(detune, now)
      osc.connect(filter)
      osc.start(now)
      osc.stop(now + 4.05)
    }
  }

  // Soft classic arpeggio chime over the warm pad
  const arp = [261.63, 311.13, 392.0, 523.25]
  arp.forEach((freq, idx) => {
    const start = now + 0.35 + idx * 0.38
    const osc = audio.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, start)

    const noteGain = audio.createGain()
    noteGain.gain.setValueAtTime(0.0001, start)
    noteGain.gain.exponentialRampToValueAtTime(0.032, start + 0.06)
    noteGain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45)

    osc.connect(noteGain)
    noteGain.connect(audio.destination)
    osc.start(start)
    osc.stop(start + 1.5)
  })
}

export function playIntroDrone(): void {
  playHeroicFanfare()
}

/**
 * Plays a gentle, smooth crystalline chime when minimizing to the header.
 */
export function playMinimizeWhoosh(): void {
  if (!isSoundEnabled() || (typeof document !== 'undefined' && document.hidden)) return
  const audio = getAudioContext()
  if (!audio) return

  const now = audio.currentTime
  const osc = audio.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(392.0, now)
  osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.45)

  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.12)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65)

  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(now)
  osc.stop(now + 0.7)
}

/**
 * Plays a subtle soft tick for Proof-of-Work chunk verification.
 */
export function playMineTick(): void {
  if (!isSoundEnabled() || (typeof document !== 'undefined' && document.hidden)) return
  const audio = getAudioContext()
  if (!audio) return

  const now = audio.currentTime
  const osc = audio.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(740 + Math.random() * 140, now)

  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.014, now)
  gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.045)

  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(now)
  osc.stop(now + 0.05)
}

/**
 * Plays a clean two-note harmonic chime when a transfer completes.
 */
export function playTransferComplete(): void {
  if (!isSoundEnabled() || (typeof document !== 'undefined' && document.hidden)) return
  const audio = getAudioContext()
  if (!audio) return

  const now = audio.currentTime
  ;[523.25, 659.25].forEach((freq, idx) => {
    const osc = audio.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + idx * 0.09)

    const gain = audio.createGain()
    gain.gain.setValueAtTime(0.0001, now + idx * 0.09)
    gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.09 + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.4)

    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start(now + idx * 0.09)
    osc.stop(now + idx * 0.09 + 0.45)
  })
}
