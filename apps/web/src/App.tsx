import { useState } from 'react'
import { Footer, PageHeader } from './components'
import {
  ConnectingScreen,
  DisconnectedScreen,
  DownloadScreen,
  EnterCodeScreen,
  TooLargeScreen
} from './screens'
import { useReceiveViewModel } from './useReceiveViewModel'

export default function App() {
  const vm = useReceiveViewModel()
  const [cfChecked, setCfChecked] = useState(false)
  const [loginName, setLoginName] = useState('')
  const [authStatus, setAuthStatus] = useState<string | null>(null)

  const launchDesktopApp = (provider: 'github' | 'google' | 'account') => {
    if (!cfChecked) {
      setAuthStatus('Complete Cloudflare Anti-Phishing verification first.')
      return
    }
    const userParam = encodeURIComponent(loginName.trim() || `${provider}-user`)
    const deepLink = `altersend://auth?provider=${provider}&user=${userParam}`
    setAuthStatus(`Redirecting to XenithraSend Desktop (${provider})…`)
    window.location.href = deepLink
  }

  const renderScreen = () => {
    if (vm.phase === 'connecting') return <ConnectingScreen onCancel={vm.cancel} />

    if (vm.phase === 'disconnected') {
      return <DisconnectedScreen files={vm.files} onReconnect={vm.start} onReset={vm.reset} />
    }

    if (vm.tooLarge) {
      return <TooLargeScreen code={vm.code} onReset={vm.reset} />
    }

    if (!vm.isAwaitingCode) {
      return (
        <DownloadScreen
          files={vm.files}
          texts={vm.texts}
          error={vm.error || undefined}
          inApp={vm.inApp}
          forceZip={vm.forceZip}
          onForceZipChange={vm.setForceZip}
          onDownload={vm.download}
          onDownloadAll={vm.downloadAll}
          onReset={vm.reset}
        />
      )
    }

    return (
      <EnterCodeScreen
        code={vm.code}
        error={vm.error || undefined}
        onChange={vm.setCode}
        onPaste={vm.paste}
        onConnect={vm.start}
      />
    )
  }

  return (
    <div className='flex min-h-screen w-full flex-col bg-transparent'>
      <div className='relative flex w-full flex-1 flex-col items-center px-4 pb-6 pt-4 sm:px-6 sm:pb-11 sm:pt-13'>
        <PageHeader />

        {/* Frosted Liquid Glass Hero + Electron Deep-Link Login */}
        <div className='mb-6 w-full max-w-[620px] rounded-3xl border border-white/25 bg-white/[0.08] p-6 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.35),0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-2xl'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <span className='rounded-full border border-cyan-300/35 bg-cyan-400/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-200'>
              XenithraSend • Liquid Glass Web
            </span>
            <span className='text-[11px] text-white/65'>P2P • Zero Cloud • Unlimited LAN</span>
          </div>

          <h1 className='m-0 mt-3 text-[22px] font-bold tracking-tight text-white'>
            Private P2P File Sharing &amp; Outbound Media Tunnel
          </h1>
          <p className='m-0 mt-1.5 text-[13px] leading-relaxed text-white/75'>
            Receive files directly in your browser below, or sign in with Cloudflare anti-phishing
            protection to launch and authorize your XenithraSend Electron Desktop app.
          </p>

          <div className='mt-4 rounded-2xl border border-white/15 bg-black/25 p-3.5'>
            <label className='flex cursor-pointer items-center justify-between gap-2 text-[12px] font-medium text-amber-100'>
              <span>Cloudflare Anti-Phishing Shield</span>
              <input
                type='checkbox'
                checked={cfChecked}
                onChange={(e) => {
                  setCfChecked(e.target.checked)
                  if (e.target.checked) setAuthStatus(null)
                }}
                className='h-4 w-4 accent-amber-400'
              />
            </label>
            <div className='mt-3 flex flex-wrap items-center gap-2'>
              <input
                type='text'
                placeholder='Optional username / email'
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                className='min-w-[180px] flex-1 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-[12.5px] text-white placeholder:text-white/45 focus:outline-none'
              />
              <button
                type='button'
                onClick={() => launchDesktopApp('github')}
                className='rounded-xl border border-white/25 bg-white/15 px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-white/25'
              >
                GitHub → App
              </button>
              <button
                type='button'
                onClick={() => launchDesktopApp('google')}
                className='rounded-xl border border-white/25 bg-white/15 px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-white/25'
              >
                Google → App
              </button>
            </div>
            {authStatus ? (
              <p className='m-0 mt-2 text-[11.5px] text-cyan-200'>{authStatus}</p>
            ) : null}
          </div>
        </div>

        {renderScreen()}

        <Footer />
      </div>
    </div>
  )
}
