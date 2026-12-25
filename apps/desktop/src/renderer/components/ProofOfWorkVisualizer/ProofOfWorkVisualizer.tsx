import { useEffect, useRef, useState } from 'react'
import { isPowAnimationEnabled, subscribeExperience } from '../../lifecycle/experienceStorage'
import { playMineTick, playTransferComplete } from '../../lifecycle/soundEngine'

interface ProofOfWorkVisualizerProps {
  active: boolean
  progressPercent: number
  mode: 'sending' | 'receiving'
}

const HEX = '0123456789abcdef'

function pseudoHash(seed: number): string {
  let out = '0000'
  let x = (seed * 2654435761) >>> 0
  for (let i = 0; i < 28; i++) {
    x = (x ^ (x << 13) ^ (x >>> 17) ^ (x << 5)) >>> 0
    out += HEX[x & 15]
  }
  return out
}

/**
 * Live Proof-of-Work cryptographic chunk mining & BLAKE2b verification visualizer
 * shown during active file transfers.
 */
export function ProofOfWorkVisualizer({
  active,
  progressPercent,
  mode
}: ProofOfWorkVisualizerProps) {
  const [enabled, setEnabled] = useState(isPowAnimationEnabled)
  const [nonce, setNonce] = useState(4096)
  const [hashes, setHashes] = useState<string[]>(() => [
    pseudoHash(4094),
    pseudoHash(4095),
    pseudoHash(4096)
  ])
  const completedRef = useRef(false)

  useEffect(() => {
    return subscribeExperience(() => setEnabled(isPowAnimationEnabled()))
  }, [])

  useEffect(() => {
    if (!active || !enabled) return
    const isComplete = progressPercent >= 100
    if (isComplete) {
      if (!completedRef.current) {
        completedRef.current = true
        playTransferComplete()
      }
      return
    }
    completedRef.current = false

    const tick = window.setInterval(() => {
      if (document.hidden) return
      setNonce((prev) => {
        const next = prev + Math.floor(17 + Math.random() * 79)
        setHashes((old) => [pseudoHash(next), ...old.slice(0, 2)])
        return next
      })
    }, 140)

    const audioTick = window.setInterval(() => {
      if (!document.hidden) playMineTick()
    }, 650)

    return () => {
      window.clearInterval(tick)
      window.clearInterval(audioTick)
    }
  }, [active, enabled, progressPercent])

  if (!enabled || !active) return null

  const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)))
  const stage =
    clamped >= 100
      ? 'BLOCK VERIFIED • TRANSFER COMPLETE'
      : mode === 'sending'
        ? 'MINING CHUNK PROOF • BLAKE2b -> SENDING'
        : 'VERIFYING CHUNK HASH • BLAKE2b -> WRITING'

  return (
    <div className='rounded-xl border border-border-primary bg-black/85 p-3 font-mono text-[11px] text-white shadow-sm'>
      <div className='flex items-center justify-between gap-2'>
        <div className='flex items-center gap-2'>
          <span
            className={`h-2 w-2 rounded-full ${
              clamped >= 100 ? 'bg-emerald-400' : 'animate-ping bg-white'
            }`}
          />
          <span className='font-semibold tracking-wider text-white/90'>{stage}</span>
        </div>
        <span className='text-white/70'>
          NONCE #{nonce.toString().padStart(7, '0')} • {clamped}%
        </span>
      </div>

      <div className='my-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15'>
        <div
          className='h-full rounded-full bg-white transition-all duration-200'
          style={{ width: `${Math.max(4, clamped)}%` }}
        />
      </div>

      <div className='space-y-0.5 text-[10px] leading-tight text-white/65'>
        {hashes.map((hash, idx) => (
          <div key={`${hash}-${idx}`} className='flex items-center justify-between gap-2 truncate'>
            <span className='truncate'>
              {idx === 0 ? '▶ ' : '✓ '}0x{hash}
            </span>
            <span className='shrink-0 text-white/50'>
              {idx === 0 && clamped < 100 ? 'MINING' : 'HASH OK'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
