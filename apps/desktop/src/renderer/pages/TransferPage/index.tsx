import { useEffect, useState } from 'react'
import {
  DoomsdayCountdown,
  FloatingDock,
  Settings,
  XenithraLogo,
  type TransferTab
} from '../../components'
import {
  getDockPosition,
  subscribeExperience,
  type DockPosition
} from '../../lifecycle/experienceStorage'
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
  const [dockPos, setDockPos] = useState<DockPosition>(getDockPosition)

  useEffect(() => {
    return subscribeExperience(() => setDockPos(getDockPosition()))
  }, [])

  const sectionPadding =
    dockPos === 'left'
      ? 'px-10 pb-[30px] pt-2 max-[820px]:px-6'
      : dockPos === 'right'
        ? 'pl-10 pr-24 pb-[30px] pt-2 max-[820px]:pl-6'
        : 'px-10 pb-24 pt-2 max-[820px]:px-6'

  const renderPage = () => {
    if (activeTab === 'send') return <SendPage />
    if (activeTab === 'receive') return <ReceivePage />
    return <MediaStreamPage />
  }

  return (
    <div className='flex h-screen w-full bg-background text-text-primary'>
      {dockPos === 'left' ? <FloatingDock activeTab={activeTab} onSelect={onTabChange} /> : null}

      <main className='flex min-h-0 min-w-0 flex-1 flex-col'>
        <div
          className='flex h-11 w-full shrink-0 items-center justify-between px-5'
          style={{ WebkitAppRegion: 'drag' }}
        >
          <div style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
            {dockPos !== 'left' ? <XenithraLogo size={22} showWordmark /> : null}
          </div>
          <DoomsdayCountdown />
        </div>

        <section className={`flex min-h-0 flex-1 flex-col ${sectionPadding}`}>
          <div
            key={activeTab}
            className='mx-auto flex min-h-0 w-full max-w-[920px] flex-1 flex-col animate-[as-tab-enter_0.28s_cubic-bezier(0.22,1,0.36,1)]'
          >
            {renderPage()}
          </div>
        </section>
      </main>

      {dockPos !== 'left' ? <FloatingDock activeTab={activeTab} onSelect={onTabChange} /> : null}
      <Settings version={version} />
    </div>
  )
}
