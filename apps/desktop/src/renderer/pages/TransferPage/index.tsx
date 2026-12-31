import { useEffect, useState } from 'react'
import { UserIcon } from '@altersend/components/icons'
import {
  AuthModal,
  DoomsdayCountdown,
  FloatingDock,
  IdleClockOverlay,
  Settings,
  XenithraLogo,
  getStoredAuthUser,
  type AuthUser,
  type TransferTab
} from '../../components'
import { bridgeApi } from '../../api/bridgeApi'
import { useToast } from '../../components/Toast'
import { openSettingsPanel } from '../../components/Settings'
import {
  getDockPosition,
  subscribeExperience,
  type DockPosition
} from '../../lifecycle/experienceStorage'
import {
  getCustomRelay,
  isRelayEnabled,
  subscribeRelayEnabled
} from '../../lifecycle/relayStorage'
import { MediaStreamPage, ReceivePage, SendPage } from '..'

export default function TransferPage({
  version,
  activeTab,
  onTabChange
}: {
  version: string
  activeTab: TransferTab
  onTabChange: (tab: TransferTab) => void
}) {
  const toast = useToast()
  const [dockPos, setDockPos] = useState<DockPosition>(getDockPosition)
  const [authOpen, setAuthOpen] = useState(false)
  const [authUser, setAuthUser] = useState<AuthUser | null>(getStoredAuthUser)
  const [relayOn, setRelayOn] = useState(isRelayEnabled)
  const [tunnelUrl, setTunnelUrl] = useState<string | null>(null)
  const [tunnelBusy, setTunnelBusy] = useState(false)

  const toggleOutboundTunnel = async () => {
    if (tunnelBusy) return
    if (tunnelUrl) {
      await bridgeApi.stopOutboundTunnel()
      setTunnelUrl(null)
      toast.show({ title: 'Outbound tunnel stopped', durationMs: 2200 })
      return
    }
    if (!authUser || authUser.provider !== 'github') {
      toast.show({
        title: 'GitHub Authorization Required',
        hint: 'Sign in with GitHub first to launch your outbound file/media tunnel.',
        durationMs: 3200
      })
      setAuthOpen(true)
      return
    }
    setTunnelBusy(true)
    try {
      const info = await bridgeApi.startOutboundTunnel({ githubUser: authUser.name })
      setTunnelUrl(info.publicUrl)
      void navigator.clipboard.writeText(info.publicUrl)
      toast.show({
        title: `Outbound Tunnel Live (${info.mode})`,
        hint: `${info.publicUrl} (copied)`,
        durationMs: 4000
      })
    } catch (error) {
      console.error('TransferPage: outbound tunnel failed', error)
      toast.show({ title: 'Could not start outbound tunnel', variant: 'error' })
    } finally {
      setTunnelBusy(false)
    }
  }

  useEffect(() => {
    const unsubExp = subscribeExperience(() => setDockPos(getDockPosition()))
    const unsubRelay = subscribeRelayEnabled(() => setRelayOn(isRelayEnabled()))
    return () => {
      unsubExp()
      unsubRelay()
    }
  }, [])

  const customRelay = getCustomRelay()
  const activeRelayLabel = !relayOn
    ? 'Relay: Direct LAN'
    : customRelay
      ? customRelay.kind === 'relay'
        ? `Relay: ${customRelay.host}`
        : `Relay: ${customRelay.keyHex.slice(0, 8)}…`
      : 'Relay: Public Cloud'

  const sectionPadding =
    dockPos === 'left' || dockPos === 'top'
      ? 'px-10 pb-[30px] pt-3 max-[820px]:px-6'
      : dockPos === 'right'
        ? 'pl-10 pr-24 pb-[30px] pt-2 max-[820px]:pl-6'
        : 'px-10 pb-24 pt-2 max-[820px]:px-6'

  const renderPage = () => {
    if (activeTab === 'send') return <SendPage />
    if (activeTab === 'receive') return <ReceivePage />
    return <MediaStreamPage />
  }

  return (
    <div className='flex h-screen w-full bg-transparent text-text-primary'>
      {dockPos === 'left' ? <FloatingDock activeTab={activeTab} onSelect={onTabChange} /> : null}

      <main className='flex min-h-0 min-w-0 flex-1 flex-col bg-transparent'>
        <header
          className='flex min-h-14 w-full shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-white/[0.04] px-5 py-2 backdrop-blur-2xl'
          style={{ WebkitAppRegion: 'drag' }}
        >
          <div
            className='flex items-center gap-3'
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            {dockPos !== 'left' ? <XenithraLogo size={22} showWordmark /> : null}
          </div>

          {dockPos === 'top' ? (
            <div style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
              <FloatingDock activeTab={activeTab} onSelect={onTabChange} />
            </div>
          ) : null}

          <div
            className='flex items-center gap-2'
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            <button
              type='button'
              disabled={tunnelBusy}
              onClick={() => void toggleOutboundTunnel()}
              title={
                tunnelUrl
                  ? `Tunnel active: ${tunnelUrl} (click to stop)`
                  : 'Start ngrok-style outbound server (requires GitHub auth)'
              }
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                tunnelUrl
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-border-primary bg-background-subtle text-text-secondary hover:border-text-primary hover:text-text-primary'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  tunnelUrl ? 'animate-pulse bg-emerald-400' : 'bg-white/40'
                }`}
              />
              <span>{tunnelUrl ? 'Tunnel Live' : 'Outbound Tunnel'}</span>
            </button>

            <button
              type='button'
              onClick={() => openSettingsPanel('connection')}
              title='Click to change subscribed/active relay server'
              className='hidden md:inline-flex items-center gap-1.5 rounded-full border border-border-primary bg-background-subtle px-2.5 py-1 text-[11px] font-medium text-text-secondary transition-all hover:border-text-primary hover:text-text-primary'
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${relayOn ? 'bg-sky-400' : 'bg-emerald-400'}`}
              />
              <span className='max-w-[140px] truncate'>{activeRelayLabel}</span>
            </button>

            <DoomsdayCountdown />

            <button
              type='button'
              onClick={() => setAuthOpen(true)}
              className='inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-text-primary transition-all hover:scale-[1.03] hover:bg-white/20'
            >
              <UserIcon size={14} />
              <span>{authUser ? authUser.name : 'Sign In'}</span>
            </button>
          </div>
        </header>

        <section className={`flex min-h-0 flex-1 flex-col ${sectionPadding}`}>
          <div
            key={activeTab}
            className='mx-auto flex min-h-0 w-full max-w-[920px] flex-1 flex-col animate-[as-tab-enter_0.28s_cubic-bezier(0.22,1,0.36,1)]'
          >
            {renderPage()}
          </div>
        </section>
      </main>

      {dockPos === 'bottom' || dockPos === 'right' ? (
        <FloatingDock activeTab={activeTab} onSelect={onTabChange} />
      ) : null}

      <AuthModal
        open={authOpen}
        user={authUser}
        onClose={() => setAuthOpen(false)}
        onAuthChange={setAuthUser}
      />
      <IdleClockOverlay />
      <Settings version={version} />
    </div>
  )
}
