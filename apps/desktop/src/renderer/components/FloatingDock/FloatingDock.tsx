import { useEffect, useState, type ReactNode } from 'react'
import {
  DownloadIcon,
  SendIcon,
  SlidersHorizontalIcon,
  UploadIcon,
  WaypointsIcon
} from '@altersend/components/icons'
import { continueShare, useTransferStore } from '@altersend/domain'
import { bridgeApi } from '../../api/bridgeApi'
import {
  getDockPosition,
  subscribeExperience,
  type DockPosition
} from '../../lifecycle/experienceStorage'
import {
  getCustomRelay,
  getCustomRelayFallback,
  isRelayEnabled,
  relayStoragePort,
  subscribeRelayEnabled
} from '../../lifecycle/relayStorage'
import { openSettingsPanel } from '../Settings'
import { useToast } from '../Toast'
import type { TransferTab } from '../Sidebar'
import { zLayer } from '../../zLayer'

interface DockItem {
  id: string
  label: string
  icon: ReactNode
  active?: boolean
  dot?: boolean
  onClick: () => void
}

/**
 * Liquid Glass Prism floating dock supporting Bottom (default), Left, and Right placement.
 * Expands each button smoothly on hover to reveal its function name.
 */
export function FloatingDock({
  activeTab,
  onSelect
}: {
  activeTab: TransferTab
  onSelect: (tab: TransferTab) => void
}) {
  const toast = useToast()
  const role = useTransferStore((s) => s.role)
  const [relayEnabled, setRelayEnabled] = useState(isRelayEnabled)
  const [position, setPosition] = useState<DockPosition>(getDockPosition)

  useEffect(() => {
    const unsubRelay = subscribeRelayEnabled(() => setRelayEnabled(isRelayEnabled()))
    const unsubExp = subscribeExperience(() => setPosition(getDockPosition()))
    return () => {
      unsubRelay()
      unsubExp()
    }
  }, [])

  const setNetworkRelay = (enabled: boolean) => {
    relayStoragePort.setEnabled(enabled)
    setRelayEnabled(enabled)
    bridgeApi.worker
      .setRelayConfig({
        enabled,
        customRelay: getCustomRelay(),
        customRelayFallback: getCustomRelayFallback()
      })
      .catch((error) => console.error('FloatingDock: setRelayConfig failed', error))
  }

  const handleBluetoothShare = async () => {
    setNetworkRelay(false)
    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: { acceptAllDevices: boolean }) => Promise<{ name?: string }>
      }
    }
    let deviceLabel = 'Firmware Peer'
    let btConnected = false

    if (nav.bluetooth) {
      try {
        const device = await nav.bluetooth.requestDevice({ acceptAllDevices: true })
        if (device.name) deviceLabel = device.name
        btConnected = true
      } catch {
        // Fallback to QR / OTP pairing
      }
    }

    const files = useTransferStore.getState().selectedFiles
    onSelect('send')
    if (files.length > 0) {
      toast.show({
        title: btConnected
          ? `Bluetooth Firmware Linked: ${deviceLabel}`
          : 'Bluetooth Quick Share Ready',
        hint: 'Generating QR Code & OTP for transfer…',
        durationMs: 3200
      })
      void continueShare(files)
    } else {
      toast.show({
        title: btConnected
          ? `Bluetooth Firmware Linked: ${deviceLabel}`
          : 'Bluetooth / Nearby Share Ready',
        hint: 'Drop or pick files to generate QR Code & OTP.',
        durationMs: 3200
      })
    }
  }

  const items: DockItem[] = [
    {
      id: 'send',
      label: 'Send',
      icon: <SendIcon size={18} />,
      active: activeTab === 'send' && relayEnabled,
      dot: role === 'sender' && relayEnabled,
      onClick: () => {
        setNetworkRelay(true)
        onSelect('send')
      }
    },
    {
      id: 'receive',
      label: 'Receive',
      icon: <DownloadIcon size={18} />,
      active: activeTab === 'receive' && relayEnabled,
      dot: role === 'receiver' && relayEnabled,
      onClick: () => {
        setNetworkRelay(true)
        onSelect('receive')
      }
    },
    {
      id: 'local-request',
      label: 'Local Request',
      icon: <UploadIcon size={18} />,
      active: activeTab === 'send' && !relayEnabled,
      dot: role === 'sender' && !relayEnabled,
      onClick: () => {
        setNetworkRelay(false)
        onSelect('send')
      }
    },
    {
      id: 'local-receive',
      label: 'Local Receive',
      icon: <WaypointsIcon size={18} />,
      active: activeTab === 'receive' && !relayEnabled,
      dot: role === 'receiver' && !relayEnabled,
      onClick: () => {
        setNetworkRelay(false)
        onSelect('receive')
      }
    },
    {
      id: 'bluetooth',
      label: 'Bluetooth',
      icon: <WaypointsIcon size={18} />,
      onClick: () => void handleBluetoothShare()
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <SlidersHorizontalIcon size={18} />,
      onClick: () => openSettingsPanel()
    }
  ]

  const isVertical = position === 'left' || position === 'right'
  const positionClass =
    position === 'left'
      ? 'left-4 top-1/2 -translate-y-1/2 flex-col'
      : position === 'right'
        ? 'right-4 top-1/2 -translate-y-1/2 flex-col'
        : 'bottom-4 left-1/2 -translate-x-1/2 flex-row'

  return (
    <nav
      aria-label='Primary dock'
      style={{ zIndex: zLayer.modal - 10 }}
      className={`fixed flex items-center gap-1.5 rounded-2xl border border-white/25 bg-white/[0.08] p-2 shadow-[0_14px_42px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${positionClass}`}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type='button'
          onClick={item.onClick}
          className={`group relative flex items-center rounded-xl px-2.5 py-2 text-[12.5px] font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:bg-white/20 ${
            item.active
              ? 'bg-white/20 text-text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
              : 'text-text-secondary hover:text-text-primary'
          } ${isVertical ? 'w-full justify-start' : 'justify-center'}`}
        >
          <span className='relative shrink-0'>
            {item.icon}
            {item.dot ? (
              <span className='absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400' />
            ) : null}
          </span>
          <span
            className='max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:ml-2 group-hover:max-w-[130px] group-hover:opacity-100'
          >
            {item.label}
          </span>
        </button>
      ))}
    </nav>
  )
}
