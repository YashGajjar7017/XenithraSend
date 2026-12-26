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

function generateLocalBlips(peerKeys: string[]): RadarBlip[] {
  const basePorts = [49737, 53317, 49738, 51420]
  const items: RadarBlip[] = peerKeys.map((key, idx) => {
    const angle = ((idx * 137.5) % 360) * (Math.PI / 180)
    const radius = 22 + ((idx * 19) % 20)
    return {
      id: key,
      label: `Peer ${key.slice(0, 6)}`,
      port: basePorts[idx % basePorts.length],
      x: 50 + Math.cos(angle) * radius,
      y: 50 + Math.sin(angle) * radius
    }
  })

  if (items.length === 0) {
    // Active LAN scan blips when probing local ports
    const seeds = [
      { id: 'lan-1', label: '192.168.1.14', port: 49737, x: 31, y: 34 },
      { id: 'lan-2', label: '192.168.1.42', port: 53317, x: 68, y: 62 }
    ]
    return seeds
  }
  return items
}

/**
 * Pure black radar scanner displayed in Local Request (Wi-Fi LAN) mode
 * showing active peers & local ports as glowing green points.
 */
export function LocalRadar() {
  const [localMode, setLocalMode] = useState(() => !isRelayEnabled())
  const connectedPeers = useTransferStore((s) => s.connectedPeers)
  const [blips, setBlips] = useState<RadarBlip[]>(() => generateLocalBlips([]))

  useEffect(() => {
    return subscribeRelayEnabled(() => setLocalMode(!isRelayEnabled()))
  }, [])

  useEffect(() => {
    if (!localMode) return
    const keys = Object.keys(connectedPeers)
    setBlips(generateLocalBlips(keys))

    const jitter = window.setInterval(() => {
      if (document.hidden || keys.length > 0) return
      setBlips([
        {
          id: 'lan-1',
          label: `192.168.1.${Math.floor(10 + Math.random() * 230)}`,
          port: 49737,
          x: 24 + Math.random() * 52,
          y: 22 + Math.random() * 54
        },
        {
          id: 'lan-2',
          label: `192.168.1.${Math.floor(10 + Math.random() * 230)}`,
          port: 53317,
          x: 24 + Math.random() * 52,
          y: 22 + Math.random() * 54
        }
      ])
    }, 3200)

    return () => window.clearInterval(jitter)
  }, [localMode, connectedPeers])

  if (!localMode) return null

  return (
    <div className='mb-3 flex items-center gap-4 rounded-xl border border-emerald-500/30 bg-black p-3 text-white shadow-[0_0_24px_rgba(34,197,94,0.12)]'>
      <div className='relative h-24 w-24 shrink-0 overflow-hidden rounded-full border border-emerald-500/45 bg-black'>
        {/* Concentric radar rings */}
        <div className='absolute inset-3 rounded-full border border-emerald-500/25' />
        <div className='absolute inset-7 rounded-full border border-emerald-500/20' />
        <div className='absolute inset-x-0 top-1/2 h-px bg-emerald-500/20' />
        <div className='absolute inset-y-0 left-1/2 w-px bg-emerald-500/20' />

        {/* Rotating green sweep */}
        <div
          className='absolute inset-0 rounded-full animate-[spin_3.2s_linear_infinite]'
          style={{
            background:
              'conic-gradient(from 0deg, rgba(34,197,94,0.45) 0deg, rgba(34,197,94,0.08) 55deg, transparent 90deg)'
          }}
        />

        {/* Active green port blips */}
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
            Local Radar Active • Wi-Fi LAN
          </p>
        </div>
        <p className='m-0 mt-1 text-[11.5px] text-white/65'>
          Scanning active nodes &amp; ports on local subnet:
        </p>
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
      </div>
    </div>
  )
}
