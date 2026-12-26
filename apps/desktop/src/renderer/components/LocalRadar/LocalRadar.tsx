import { useEffect, useState } from 'react'
import { useTransferStore } from '@altersend/domain'
import { isRelayEnabled, subscribeRelayEnabled } from '../../lifecycle/relayStorage'

interface RadarBlip {
  id: string
  label: string
  port: number
  x: number
  y: number
}

function hashToCoord(key: string): { x: number; y: number } {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const angle = ((h >>> 0) % 360) * (Math.PI / 180)
  const radius = 18 + ((h >>> 8) % 24)
  return {
    x: 50 + Math.cos(angle) * radius,
    y: 50 + Math.sin(angle) * radius
  }
}

/**
 * Pure black radar scanner displayed in Local Request (Wi-Fi LAN) mode.
 * Plots static green dots ONLY when real peers are active/connected on the local port.
 */
export function LocalRadar() {
  const [localMode, setLocalMode] = useState(() => !isRelayEnabled())
  const connectedPeers = useTransferStore((s) => s.connectedPeers)

  useEffect(() => {
    return subscribeRelayEnabled(() => setLocalMode(!isRelayEnabled()))
  }, [])

  if (!localMode) return null

  const blips: RadarBlip[] = Object.keys(connectedPeers).map((key) => {
    const pos = hashToCoord(key)
    return {
      id: key,
      label: `Peer-${key.slice(0, 8)}`,
      port: 49737,
      x: pos.x,
      y: pos.y
    }
  })

  return (
    <div className='mb-3 flex items-center gap-4 rounded-xl border border-emerald-500/30 bg-black p-3 text-white shadow-[0_0_24px_rgba(34,197,94,0.12)]'>
      <div className='relative h-24 w-24 shrink-0 overflow-hidden rounded-full border border-emerald-500/45 bg-black'>
        <div className='absolute inset-3 rounded-full border border-emerald-500/25' />
        <div className='absolute inset-7 rounded-full border border-emerald-500/20' />
        <div className='absolute inset-x-0 top-1/2 h-px bg-emerald-500/20' />
        <div className='absolute inset-y-0 left-1/2 w-px bg-emerald-500/20' />

        <div
          className='absolute inset-0 rounded-full animate-[spin_3.2s_linear_infinite]'
          style={{
            background:
              'conic-gradient(from 0deg, rgba(34,197,94,0.45) 0deg, rgba(34,197,94,0.08) 55deg, transparent 90deg)'
          }}
        />

        {blips.map((blip) => (
          <span
            key={blip.id}
            title={`${blip.label}:${blip.port}`}
            className='absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 shadow-[0_0_10px_#22c55e]'
            style={{ left: `${blip.x}%`, top: `${blip.y}%` }}
          >
            <span className='absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75' />
          </span>
        ))}
      </div>

      <div className='min-w-0 flex-1'>
        <div className='flex items-center gap-2'>
          <span className='h-2 w-2 animate-pulse rounded-full bg-emerald-400' />
          <p className='m-0 font-mono text-[12px] font-semibold uppercase tracking-wider text-emerald-300'>
            Local Radar Active • Static Port 49737
          </p>
        </div>
        <p className='m-0 mt-1 text-[11.5px] text-white/65'>
          {blips.length > 0
            ? `${blips.length} connected peer(s) locked on static LAN endpoint:`
            : 'Listening on LAN port 49737 • Waiting for active device on same IP/port…'}
        </p>
        {blips.length > 0 ? (
          <div className='mt-2 flex flex-wrap gap-1.5'>
            {blips.map((blip) => (
              <span
                key={blip.id}
                className='inline-flex items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10.5px] text-emerald-300'
              >
                <span className='h-1.5 w-1.5 rounded-full bg-emerald-400' />
                {blip.label}:{blip.port}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
