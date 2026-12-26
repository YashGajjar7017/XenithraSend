import { useEffect, useState } from 'react'
import { Button, LinkCard, LinkRow, ToggleSwitch } from '@altersend/components'
import {
  getAccentTheme,
  getDockPosition,
  isPowAnimationEnabled,
  isSoundEnabled,
  resetCountdownTarget,
  setAccentTheme,
  setDockPosition,
  setPowAnimationEnabled,
  setSoundEnabled,
  subscribeExperience,
  triggerReplayIntro,
  type DockPosition,
  type XenithraAccentTheme
} from '../../../lifecycle/experienceStorage'
import { playIntroDrone, playTransferComplete } from '../../../lifecycle/soundEngine'
import {
  checkGitHubUpdate,
  isThreeDayAutoUpdateEnabled,
  setThreeDayAutoUpdateEnabled
} from '../../../lifecycle/githubUpdater'
import { useToast } from '../../Toast'
import { SectionShell } from './SectionShell'

const THEMES: Array<{ id: XenithraAccentTheme; label: string; swatch: string }> = [
  { id: 'noir', label: 'Monochrome Noir', swatch: '#ffffff' },
  {
    id: 'liquid-glass',
    label: 'Apple Liquid Glass Prism',
    swatch: 'linear-gradient(135deg, #a5f3fc, #c4b5fd, #fbcfe8)'
  },
  { id: 'crimson', label: 'Cyber Crimson', swatch: '#ef4444' },
  { id: 'emerald', label: 'Matrix Emerald', swatch: '#10b981' },
  { id: 'classic', label: 'Classic', swatch: '#3b82f6' }
]

const DOCK_POSITIONS: Array<{ id: DockPosition; label: string }> = [
  { id: 'bottom', label: 'Bottom (Default)' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' }
]

export function ExperienceSection() {
  const toast = useToast()
  const [sound, setSound] = useState(isSoundEnabled)
  const [pow, setPow] = useState(isPowAnimationEnabled)
  const [accent, setAccent] = useState<XenithraAccentTheme>(getAccentTheme)
  const [dockPos, setDockPos] = useState<DockPosition>(getDockPosition)
  const [autoUpdate, setAutoUpdate] = useState(isThreeDayAutoUpdateEnabled)
  const [checkingUpdate, setCheckingUpdate] = useState(false)

  useEffect(() => {
    return subscribeExperience(() => {
      setSound(isSoundEnabled())
      setPow(isPowAnimationEnabled())
      setAccent(getAccentTheme())
      setDockPos(getDockPosition())
    })
  }, [])

  return (
    <SectionShell title='Experience & Themes'>
      <div className='flex flex-col gap-5'>
        <div>
          <p className='m-0 mb-2 text-[13px] font-semibold text-text-primary'>Visual Theme</p>
          <div className='grid grid-cols-2 gap-2'>
            {THEMES.map((item) => {
              const selected = accent === item.id
              return (
                <button
                  key={item.id}
                  type='button'
                  onClick={() => {
                    setAccentTheme(item.id)
                    playTransferComplete()
                  }}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                    selected
                      ? 'border-text-primary bg-surface-primary text-text-primary'
                      : 'border-border-primary bg-background-subtle text-text-secondary hover:border-text-muted'
                  }`}
                >
                  <span
                    className='h-3.5 w-3.5 shrink-0 rounded-full border border-white/25'
                    style={{ background: item.swatch }}
                  />
                  <span className='truncate'>{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className='m-0 mb-2 text-[13px] font-semibold text-text-primary'>Dock Position</p>
          <div className='grid grid-cols-3 gap-2'>
            {DOCK_POSITIONS.map((pos) => {
              const selected = dockPos === pos.id
              return (
                <button
                  key={pos.id}
                  type='button'
                  onClick={() => setDockPosition(pos.id)}
                  className={`rounded-xl border px-3 py-2 text-[12.5px] font-medium transition-all duration-200 ${
                    selected
                      ? 'border-text-primary bg-surface-primary text-text-primary'
                      : 'border-border-primary bg-background-subtle text-text-secondary hover:border-text-muted'
                  }`}
                >
                  {pos.label}
                </button>
              )
            })}
          </div>
        </div>

        <LinkCard>
          <LinkRow
            compact
            label='Sound Effects (Web Audio Synth)'
            subtitle='Cinematic intro drone, minimize sweep, and Proof-of-Work mining ticks'
            trailing={
              <ToggleSwitch
                checked={sound}
                onChange={(next) => {
                  setSoundEnabled(next)
                  if (next) playTransferComplete()
                }}
              />
            }
          />
          <LinkRow
            compact
            isLast
            label='Proof-of-Work Mining Visualizer'
            subtitle='Show live cryptographic hash & nonce verification while sending/receiving'
            trailing={<ToggleSwitch checked={pow} onChange={(next) => setPowAnimationEnabled(next)} />}
          />
        </LinkCard>

        <div>
          <p className='m-0 mb-2 text-[13px] font-semibold text-text-primary'>Dock Position</p>
          <div className='grid grid-cols-3 gap-2'>
            {DOCK_POSITIONS.map((pos) => {
              const selected = dockPos === pos.id
              return (
                <button
                  key={pos.id}
                  type='button'
                  onClick={() => setDockPosition(pos.id)}
                  className={`rounded-xl border px-3 py-2 text-[12.5px] font-medium transition-all duration-200 ${
                    selected
                      ? 'border-text-primary bg-surface-primary text-text-primary'
                      : 'border-border-primary bg-background-subtle text-text-secondary hover:border-text-muted'
                  }`}
                >
                  {pos.label}
                </button>
              )
            })}
          </div>
        </div>

        <LinkCard>
          <LinkRow
            compact
            label='The Coders Will Return Intro'
            subtitle='Replay the full-screen Black & White startup animation'
            trailing={
              <Button
                size='sm'
                variant='secondary'
                onClick={() => {
                  playIntroDrone()
                  triggerReplayIntro()
                }}
              >
                Replay Intro
              </Button>
            }
          />
          <LinkRow
            compact
            isLast
            label='1-Year Countdown Timer'
            subtitle='Reset the header countdown to 365 days from right now'
            trailing={
              <Button
                size='sm'
                variant='ghost'
                onClick={() => {
                  resetCountdownTarget()
                  toast.show({ title: 'Countdown reset to 365 days', durationMs: 2200 })
                }}
              >
                Reset Timer
              </Button>
            }
          />
        </LinkCard>

        <div>
          <p className='m-0 mb-2 text-[13px] font-semibold text-text-primary'>Dock Position</p>
          <div className='grid grid-cols-3 gap-2'>
            {DOCK_POSITIONS.map((pos) => {
              const selected = dockPos === pos.id
              return (
                <button
                  key={pos.id}
                  type='button'
                  onClick={() => setDockPosition(pos.id)}
                  className={`rounded-xl border px-3 py-2 text-[12.5px] font-medium transition-all duration-200 ${
                    selected
                      ? 'border-text-primary bg-surface-primary text-text-primary'
                      : 'border-border-primary bg-background-subtle text-text-secondary hover:border-text-muted'
                  }`}
                >
                  {pos.label}
                </button>
              )
            })}
          </div>
        </div>

        <LinkCard>
          <LinkRow
            compact
            label='Auto-Check GitHub Every 3 Days'
            subtitle='Checks upstream commits for incremental code updates'
            trailing={
              <ToggleSwitch
                checked={autoUpdate}
                onChange={(next) => {
                  setThreeDayAutoUpdateEnabled(next)
                  setAutoUpdate(next)
                }}
              />
            }
          />
          <LinkRow
            compact
            isLast
            label='Check GitHub Updates Now'
            subtitle='Fetch latest commit delta without redownloading the whole app'
            trailing={
              <Button
                size='sm'
                variant='secondary'
                loading={checkingUpdate}
                onClick={() => {
                  setCheckingUpdate(true)
                  void checkGitHubUpdate(true)
                    .then((res) => {
                      if (!res) {
                        toast.show({
                          title: 'Could not reach GitHub',
                          variant: 'error',
                          durationMs: 2500
                        })
                      } else if (res.hasUpdate) {
                        toast.show({
                          title: `New update (${res.latestSha?.slice(0, 7)})`,
                          hint: res.message ?? 'Run git pull --ff-only to apply delta',
                          durationMs: 4000
                        })
                      } else {
                        toast.show({
                          title: 'Up to date',
                          hint: res.latestSha ? `Commit ${res.latestSha.slice(0, 7)}` : undefined,
                          durationMs: 2500
                        })
                      }
                    })
                    .finally(() => setCheckingUpdate(false))
                }}
              >
                Check Now
              </Button>
            }
          />
        </LinkCard>
      </div>
    </SectionShell>
  )
}
