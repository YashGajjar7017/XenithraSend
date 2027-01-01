import { useEffect, useState, type ReactNode } from 'react'
import {
  DownloadIcon,
  PlayIcon,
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
import { XenithraLogo } from '../XenithraLogo'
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
 * Renders either:
 * - A permanently open normal Left Sidenav when position === 'left'
 * - An Apple Liquid Glass Prism floating dock when position === 'bottom' (default) or 'right'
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
      id: 'media',
      label: 'Media Stream',
      icon: <PlayIcon size={18} />,
      active: activeTab === 'media',
      onClick: () => onSelect('media')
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

  // When placed on the top, navigation is rendered inside the Header bar
  if (position === 'top') {
    return (
      <nav
        aria-label='Header navigation'
        className='flex items-center gap-1 rounded-full bg-white/[0.07] px-1.5 py-1 backdrop-blur-2xl'
      >
        {items.map((item, idx) => (
          <div key={item.id} className='flex items-center gap-1'>
            <button
              type='button'
              onClick={item.onClick}
              title={item.label}
              className={`group relative flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] hover:bg-white/20 ${
                item.active
                  ? 'bg-white/25 text-text-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <span className='relative shrink-0'>
                {item.icon}
                {item.dot ? (
                  <span className='absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400' />
                ) : null}
              </span>
              <span className='hidden lg:inline whitespace-nowrap'>{item.label}</span>
            </button>
            {idx === 1 || idx === 3 ? <div className='mx-0.5 h-4 w-px bg-white/20' /> : null}
          </div>
        ))}
      </nav>
    )
  }

  // When placed on the left, render a normal, permanently open Sidenav (common canvas, no outer border)
  if (position === 'left') {
    return (
      <aside
        aria-label='Primary sidenav'
        className='flex h-screen w-[216px] shrink-0 flex-col bg-white/[0.02] px-3 pb-5 pt-5 backdrop-blur-[42px]'
      >
        <div className='mb-5 px-2'>
          <XenithraLogo size={22} showWordmark />
        </div>
        <nav className='flex flex-1 flex-col gap-1 border-0 bg-transparent shadow-none'>
          {items.slice(0, -1).map((item, idx) => (
            <div key={item.id}>
              <button
                type='button'
                onClick={item.onClick}
                style={
                  item.active
                    ? { background: 'rgba(255,255,255,0.14)', border: 'none', boxShadow: 'none' }
                    : { background: 'transparent', border: 'none', boxShadow: 'none' }
                }
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium transition-all duration-200 ${
                  item.active
                    ? 'text-text-primary backdrop-blur-2xl'
                    : 'text-text-secondary hover:bg-white/[0.07] hover:text-text-primary'
                }`}
              >
                <span className='relative shrink-0'>
                  {item.icon}
                  {item.dot ? (
                    <span className='absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400' />
                  ) : null}
                </span>
                <span className='truncate'>{item.label}</span>
              </button>
              {idx === 1 || idx === 3 ? <div className='my-2 h-px w-full bg-white/15' /> : null}
            </div>
          ))}
        </nav>
        <button
          type='button'
          onClick={items[items.length - 1].onClick}
          style={{ background: 'transparent', border: 'none', boxShadow: 'none' }}
          className='flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-text-secondary transition-all duration-200 hover:bg-white/[0.07] hover:text-text-primary'
        >
          {items[items.length - 1].icon}
          <span>{items[items.length - 1].label}</span>
        </button>
      </aside>
    )
  }

  const isVertical = position === 'right'
  const positionClass = isVertical
    ? 'right-4 top-1/2 -translate-y-1/2 flex-col rounded-3xl'
    : 'bottom-4 left-1/2 -translate-x-1/2 flex-row rounded-full'

  return (
    <nav
      aria-label='Primary dock'
      style={{ zIndex: zLayer.modal - 10 }}
      className={`fixed flex items-center gap-1.5 bg-white/[0.10] p-2 backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${positionClass}`}
    >
      {items.map((item, idx) => (
        <div
          key={item.id}
          className={`flex items-center gap-1.5 ${isVertical ? 'w-full flex-col' : 'flex-row'}`}
        >
          <button
            type='button'
            onClick={item.onClick}
            className={`group relative flex items-center rounded-full px-3 py-2 text-[12.5px] font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:bg-white/25 ${
              item.active
                ? 'bg-white/25 text-text-primary'
                : 'text-text-secondary hover:text-text-primary'
            } ${isVertical ? 'w-full justify-start' : 'justify-center'}`}
          >
            <span className='relative shrink-0'>
              {item.icon}
              {item.dot ? (
                <span className='absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400' />
              ) : null}
            </span>
            <span className='max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:ml-2 group-hover:max-w-[130px] group-hover:opacity-100'>
              {item.label}
            </span>
          </button>
          {idx === 1 || idx === 3 ? (
            <div className={isVertical ? 'my-1 h-px w-full bg-white/15' : 'mx-0.5 h-4 w-px bg-white/20'} />
          ) : null}
        </div>
      ))}
    </nav>
  )
}
