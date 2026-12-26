import { useEffect, useState } from 'react'
import {
  DownloadIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  SendIcon,
  SlidersHorizontalIcon,
  UploadIcon,
  WaypointsIcon
} from '@altersend/components/icons'
import { continueShare, useTransferStore } from '@altersend/domain'
import { useTranslation } from '@altersend/locales'
import { Button, ListItem } from '@altersend/components'
import { bridgeApi } from '../../api/bridgeApi'
import {
  getCustomRelay,
  getCustomRelayFallback,
  isRelayEnabled,
  relayStoragePort,
  subscribeRelayEnabled
} from '../../lifecycle/relayStorage'
import { openSettingsPanel } from '../Settings'
import { useToast } from '../Toast'
import { XenithraLogo } from '../XenithraLogo'

export type TransferTab = 'send' | 'receive' | 'media'

export function Sidebar({
  collapsed,
  activeTab,
  onSelect,
  onToggleCollapsed
}: {
  collapsed: boolean
  activeTab: TransferTab
  onSelect: (tab: TransferTab) => void
  onToggleCollapsed: () => void
}) {
  const { t } = useTranslation(['common'])
  const toast = useToast()
  const role = useTransferStore((s) => s.role)
  const [relayEnabled, setRelayEnabled] = useState(isRelayEnabled)

  useEffect(() => {
    return subscribeRelayEnabled(() => setRelayEnabled(isRelayEnabled()))
  }, [])

  const toggleLabel = collapsed
    ? t('common:labels.expandSidebar')
    : t('common:labels.collapseSidebar')

  const setNetworkRelay = (enabled: boolean) => {
    relayStoragePort.setEnabled(enabled)
    setRelayEnabled(enabled)
    bridgeApi.worker
      .setRelayConfig({
        enabled,
        customRelay: getCustomRelay(),
        customRelayFallback: getCustomRelayFallback()
      })
      .catch((error) => console.error('Sidebar: setRelayConfig failed', error))
  }

  const handleBluetoothShare = async () => {
    setNetworkRelay(false)
    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: { acceptAllDevices: boolean }) => Promise<{ name?: string }>
      }
    }
    let deviceLabel = 'Nearby Device'
    if (nav.bluetooth) {
      try {
        const device = await nav.bluetooth.requestDevice({ acceptAllDevices: true })
        if (device.name) deviceLabel = device.name
      } catch {
        // Fallback smoothly to QR Code / OTP pairing
      }
    }

    const files = useTransferStore.getState().selectedFiles
    onSelect('send')
    if (files.length > 0) {
      toast.show({
        title: `Bluetooth / Nearby Share (${deviceLabel})`,
        hint: 'Generating QR Code & OTP join code for transfer…',
        durationMs: 3200
      })
      void continueShare(files)
    } else {
      toast.show({
        title: `Bluetooth / Nearby Share (${deviceLabel})`,
        hint: 'Select files to immediately generate your QR Code & OTP.',
        durationMs: 3200
      })
    }
  }

  return (
    <aside
      className={`flex h-screen shrink-0 flex-col border-r border-border-primary bg-background-deep pb-[30px] transition-[width] duration-200 ease-out ${
        collapsed ? 'w-[74px]' : 'w-[244px]'
      }`}
    >
      <div className='h-11 shrink-0' style={{ WebkitAppRegion: 'drag' }} />

      <div
        className={`flex shrink-0 items-center ${
          collapsed ? 'justify-center px-3' : 'justify-between gap-2.5 px-4'
        }`}
      >
        {!collapsed && <XenithraLogo size={24} showWordmark />}
        {collapsed ? (
          <ListItem
            icon={<PanelLeftOpenIcon size={17} />}
            label={toggleLabel}
            tooltip={toggleLabel}
            collapsed
            onClick={onToggleCollapsed}
          />
        ) : (
          <Button
            variant='ghost'
            iconOnly
            size='sm'
            aria-label={toggleLabel}
            tooltip={toggleLabel}
            tooltipSide='bottom'
            onClick={onToggleCollapsed}
            icon={<PanelLeftCloseIcon size={17} />}
          />
        )}
      </div>

      {collapsed && <div className='mx-3 mt-3 border-t border-border-primary' />}

      <nav
        className={`flex flex-col gap-1 px-3 ${collapsed ? 'items-center pt-3' : 'pt-8'}`}
        aria-label={t('common:labels.transferMode')}
      >
        <ListItem
          icon={<SendIcon size={18} />}
          label={t('common:labels.send')}
          tooltip={t('common:labels.send')}
          collapsed={collapsed}
          active={activeTab === 'send' && relayEnabled}
          showDot={role === 'sender' && relayEnabled}
          onClick={() => {
            setNetworkRelay(true)
            onSelect('send')
          }}
        />
        <ListItem
          icon={<DownloadIcon size={18} />}
          label={t('common:labels.receive')}
          tooltip={t('common:labels.receive')}
          collapsed={collapsed}
          active={activeTab === 'receive' && relayEnabled}
          showDot={role === 'receiver' && relayEnabled}
          onClick={() => {
            setNetworkRelay(true)
            onSelect('receive')
          }}
        />

        <div className='my-2 h-px w-full bg-border-primary' />

        <ListItem
          icon={<UploadIcon size={18} />}
          label='Local Request'
          tooltip='Local Request (Wi-Fi LAN)'
          collapsed={collapsed}
          active={activeTab === 'send' && !relayEnabled}
          showDot={role === 'sender' && !relayEnabled}
          onClick={() => {
            setNetworkRelay(false)
            onSelect('send')
          }}
        />
        <ListItem
          icon={<WaypointsIcon size={18} />}
          label='Local Receive'
          tooltip='Local Receive (Wi-Fi LAN)'
          collapsed={collapsed}
          active={activeTab === 'receive' && !relayEnabled}
          showDot={role === 'receiver' && !relayEnabled}
          onClick={() => {
            setNetworkRelay(false)
            onSelect('receive')
          }}
        />

        <div className='my-2 h-px w-full bg-border-primary' />

        <ListItem
          icon={<WaypointsIcon size={18} />}
          label='Bluetooth Quick Share'
          tooltip='Pair Bluetooth / Quick Large File Share'
          collapsed={collapsed}
          onClick={() => void handleBluetoothShare()}
        />
      </nav>

      <div className='flex-1' />

      <div className={`flex flex-col gap-1 px-3 ${collapsed ? 'items-center' : ''}`}>
        <ListItem
          icon={<SlidersHorizontalIcon size={18} />}
          label={t('common:labels.settings')}
          tooltip={t('common:labels.settings')}
          collapsed={collapsed}
          onClick={() => openSettingsPanel()}
        />
      </div>
    </aside>
  )
}
