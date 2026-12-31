import { useState } from 'react'
import { Button, LinkCard, LinkRow, ToggleSwitch } from '@altersend/components'
import {
  getAccentTheme,
  getDockPosition,
  isPowAnimationEnabled,
  isSoundEnabled,
  isTransitionsEnabled,
  resetCountdownTarget,
  setAccentTheme,
  setDockPosition,
  setPowAnimationEnabled,
  setSoundEnabled,
  setTransitionsEnabled,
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
  {
    id: 'liquid-glass',
    label: 'Apple Liquid Glass Prism',
    swatch: 'linear-gradient(135deg, #38bdf8, #a855f7, #ec4899)'
  },
  {
    id: 'botanical',
    label: 'Botanical Glass',
    swatch: 'linear-gradient(135deg, #059669, #fb923c)'
  },
  {
    id: 'aurora',
    label: 'Aurora Prism',
    swatch: 'linear-gradient(135deg, #34d399, #38bdf8, #a855f7)'
  },
  { id: 'minecraft', label: 'Minecraft Cinematic', swatch: '#5d8c3e' },
  { id: 'noir', label: 'Monochrome Noir', swatch: '#ffffff' },
  { id: 'crimson', label: 'Cyber Crimson', swatch: '#ef4444' },
  { id: 'emerald', label: 'Matrix Emerald', swatch: '#10b981' },
  { id: 'classic', label: 'Classic', swatch: '#3b82f6' }
]

const DOCK_POSITIONS: Array<{ id: DockPosition; label: string }> = [
  { id: 'top', label: 'Header (Default)' },
  { id: 'bottom', label: 'Bottom Dock' },
  { id: 'left', label: 'Left Sidenav' },
  { id: 'right', label: 'Right Dock' }
]

export function ExperienceSection() {
  const toast = useToast()
  const [savedAccent, setSavedAccent] = useState<XenithraAccentTheme>(getAccentTheme)
  const [savedDock, setSavedDock] = useState<DockPosition>(getDockPosition)
  const [savedSound, setSavedSound] = useState(isSoundEnabled)
  const [savedPow, setSavedPow] = useState(isPowAnimationEnabled)
  const [savedTransitions, setSavedTransitions] = useState(isTransitionsEnabled)
  const [savedAutoUpdate, setSavedAutoUpdate] = useState(isThreeDayAutoUpdateEnabled)

  const [draftAccent, setDraftAccent] = useState<XenithraAccentTheme>(savedAccent)
  const [draftDock, setDraftDock] = useState<DockPosition>(savedDock)
  const [draftSound, setDraftSound] = useState(savedSound)
  const [draftPow, setDraftPow] = useState(savedPow)
  const [draftTransitions, setDraftTransitions] = useState(savedTransitions)
  const [draftAutoUpdate, setDraftAutoUpdate] = useState(savedAutoUpdate)
  const [checkingUpdate, setCheckingUpdate] = useState(false)

  const hasChanges =
    draftAccent !== savedAccent ||
    draftDock !== savedDock ||
    draftSound !== savedSound ||
    draftPow !== savedPow ||
    draftTransitions !== savedTransitions ||
    draftAutoUpdate !== savedAutoUpdate

  const saveAll = () => {
    setAccentTheme(draftAccent)
    setDockPosition(draftDock)
    setSoundEnabled(draftSound)
    setPowAnimationEnabled(draftPow)
    setTransitionsEnabled(draftTransitions)
    setThreeDayAutoUpdateEnabled(draftAutoUpdate)

    setSavedAccent(draftAccent)
    setSavedDock(draftDock)
    setSavedSound(draftSound)
    setSavedPow(draftPow)
    setSavedTransitions(draftTransitions)
    setSavedAutoUpdate(draftAutoUpdate)

    if (draftSound) playTransferComplete()
    toast.show({ title: 'Settings saved', durationMs: 2200 })
  }

  return (
    <SectionShell
      title='Experience & Themes'
      footer={
        <div className='flex items-center justify-between gap-3'>
          <span className='text-[12px] text-text-muted'>
            {hasChanges ? 'You have unsaved changes' : 'All changes saved'}
          </span>
          <Button size='sm' variant='primary' disabled={!hasChanges} onClick={saveAll}>
            Save Settings
          </Button>
        </div>
      }
    >
      <div className='flex flex-col gap-5'>
        <div>
          <p className='m-0 mb-2 text-[13px] font-semibold text-text-primary'>Visual Theme</p>
          <div className='grid grid-cols-2 gap-2'>
            {THEMES.map((item) => {
              const selected = draftAccent === item.id
              return (
                <button
                  key={item.id}
                  type='button'
                  onClick={() => setDraftAccent(item.id)}
                  className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left text-[13px] font-medium transition-all ${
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
          <p className='m-0 mb-2 text-[13px] font-semibold text-text-primary'>Navigation Placement</p>
          <div className='grid grid-cols-2 gap-2 sm:grid-cols-4'>
            {DOCK_POSITIONS.map((pos) => {
              const selected = draftDock === pos.id
              return (
                <button
                  key={pos.id}
                  type='button'
                  onClick={() => setDraftDock(pos.id)}
                  className={`rounded-2xl border px-3 py-2 text-[12.5px] font-medium transition-all ${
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
            label='UI Transitions & Animations'
            subtitle='Smooth open/close transitions on buttons, panels, and docks'
            trailing={<ToggleSwitch checked={draftTransitions} onChange={setDraftTransitions} />}
          />
          <LinkRow
            compact
            label='Sound Effects (Web Audio Synth)'
            subtitle='Classic ambient intro chord and Proof-of-Work mining ticks'
            trailing={<ToggleSwitch checked={draftSound} onChange={setDraftSound} />}
          />
          <LinkRow
            compact
            isLast
            label='Proof-of-Work Mining Visualizer'
            subtitle='Show live cryptographic hash & nonce verification while sending/receiving'
            trailing={<ToggleSwitch checked={draftPow} onChange={setDraftPow} />}
          />
        </LinkCard>

        <LinkCard>
          <LinkRow
            compact
            label='Cinematic Intro (Humans vs AI)'
            subtitle='Replay the first-time cinematic sequence & countdown'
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

        <LinkCard>
          <LinkRow
            compact
            label='Auto-Check GitHub Every 3 Days'
            subtitle='Checks upstream commits for incremental code updates'
            trailing={<ToggleSwitch checked={draftAutoUpdate} onChange={setDraftAutoUpdate} />}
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
