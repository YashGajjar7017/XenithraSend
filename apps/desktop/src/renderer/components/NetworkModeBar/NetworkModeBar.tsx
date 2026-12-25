import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@altersend/components'
import { bridgeApi } from '../../api/bridgeApi'
import {
  getCustomRelay,
  getCustomRelayFallback,
  isRelayEnabled,
  relayStoragePort
} from '../../lifecycle/relayStorage'

export type NetworkShareMode = 'wifi' | 'internet'

/**
 * LocalSend-style Wi-Fi (LAN direct, relay off) vs Internet Sharing (relay on) switcher.
 */
export function NetworkModeBar() {
  const [mode, setMode] = useState<NetworkShareMode>(() =>
    isRelayEnabled() ? 'internet' : 'wifi'
  )

  const handleChange = (next: string) => {
    const shareMode = next as NetworkShareMode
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
      <Tabs size='sm' value={mode} onValueChange={handleChange}>
        <TabsList>
          <TabsTrigger value='wifi'>LocalSend (Wi-Fi)</TabsTrigger>
          <TabsTrigger value='internet'>Internet Sharing</TabsTrigger>
        </TabsList>
      </Tabs>
      <span className='text-[12px] text-text-muted'>
        {mode === 'wifi'
          ? 'Direct LAN / Wi-Fi transfer • Unlimited size, no relay'
          : 'Works across networks • P2P with relay & web link fallback'}
      </span>
    </div>
  )
}
