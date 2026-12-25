import { useEffect, useState } from 'react'
import { Button, Tabs, TabsList, TabsTrigger } from '@altersend/components'
import { bridgeApi } from '../../api/bridgeApi'
import {
  getCustomRelay,
  getCustomRelayFallback,
  isRelayEnabled,
  relayStoragePort,
  subscribeRelayEnabled
} from '../../lifecycle/relayStorage'

export type NetworkShareMode = 'wifi' | 'internet'

interface NetworkModeBarProps {
  onQuickWifiSend?: () => void
  onQuickWifiReceive?: () => void
}

/**
 * LocalSend-style Wi-Fi (LAN direct, relay off) vs Internet Sharing (relay on) switcher,
 * with quick Wi-Fi Send & Wi-Fi Receive convenience buttons.
 */
export function NetworkModeBar({ onQuickWifiSend, onQuickWifiReceive }: NetworkModeBarProps) {
  const [mode, setMode] = useState<NetworkShareMode>(() =>
    isRelayEnabled() ? 'internet' : 'wifi'
  )

  useEffect(() => {
    return subscribeRelayEnabled(() => {
      setMode(isRelayEnabled() ? 'internet' : 'wifi')
    })
  }, [])

  const applyMode = (shareMode: NetworkShareMode) => {
    setMode(shareMode)
    const enabled = shareMode === 'internet'
    relayStoragePort.setEnabled(enabled)
    bridgeApi.worker
      .setRelayConfig({
        enabled,
        customRelay: getCustomRelay(),
        customRelayFallback: getCustomRelayFallback()
      })
      .catch((error) => console.error('NetworkModeBar: setRelayConfig failed', error))
  }

  return (
    <div className='mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-primary bg-background-subtle px-3 py-2'>
      <div className='flex flex-wrap items-center gap-2'>
        <Tabs size='sm' value={mode} onValueChange={(next) => applyMode(next as NetworkShareMode)}>
          <TabsList>
            <TabsTrigger value='wifi'>LocalSend (Wi-Fi)</TabsTrigger>
            <TabsTrigger value='internet'>Internet Sharing</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className='flex items-center gap-1.5'>
          <Button
            size='sm'
            variant='secondary'
            onClick={() => {
              applyMode('wifi')
              onQuickWifiSend?.()
            }}
          >
            Wi-Fi Send
          </Button>
          <Button
            size='sm'
            variant='secondary'
            onClick={() => {
              applyMode('wifi')
              onQuickWifiReceive?.()
            }}
          >
            Wi-Fi Receive
          </Button>
        </div>
      </div>

      <span className='text-[11.5px] text-text-muted'>
        {mode === 'wifi'
          ? 'Direct LAN / Wi-Fi • Unlimited size'
          : 'Cross-network • P2P + relay & web links'}
      </span>
    </div>
  )
}
