export type XenithraAccentTheme =
  | 'noir'
  | 'liquid-glass'
  | 'botanical'
  | 'aurora'
  | 'minecraft'
  | 'crimson'
  | 'emerald'
  | 'classic'
export type DockPosition = 'top' | 'bottom' | 'left' | 'right'

const SOUND_KEY = 'xenithrasend.experience.sound'
const POW_KEY = 'xenithrasend.experience.pow'
const THEME_KEY = 'xenithrasend.experience.theme'
const DOCK_POS_KEY = 'xenithrasend.experience.dockPosition'
const TRANSITIONS_KEY = 'xenithrasend.experience.transitions'
const COUNTDOWN_KEY = 'xenithrasend.doomsday.target'
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000

const listeners = new Set<() => void>()
const replayListeners = new Set<() => void>()

function emitChange(): void {
  for (const fn of listeners) fn()
}

export function subscribeExperience(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function subscribeReplayIntro(fn: () => void): () => void {
  replayListeners.add(fn)
  return () => replayListeners.delete(fn)
}

export function triggerReplayIntro(): void {
  for (const fn of replayListeners) fn()
}

export function isSoundEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(SOUND_KEY)
    return val === null ? true : val === '1'
  } catch {
    return true
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? '1' : '0')
  } catch {}
  emitChange()
}

export function isPowAnimationEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(POW_KEY)
    return val === null ? true : val === '1'
  } catch {
    return true
  }
}

export function setPowAnimationEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(POW_KEY, enabled ? '1' : '0')
  } catch {}
  emitChange()
}

export function isTransitionsEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(TRANSITIONS_KEY)
    return val === null ? true : val === '1'
  } catch {
    return true
  }
}

export function applyTransitionsToDom(enabled: boolean): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.xenithraTransitions = enabled ? 'on' : 'off'
  }
}

export function setTransitionsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(TRANSITIONS_KEY, enabled ? '1' : '0')
  } catch {}
  applyTransitionsToDom(enabled)
  emitChange()
}

export function getAccentTheme(): XenithraAccentTheme {
  try {
    const val = window.localStorage.getItem(THEME_KEY)
    if (
      val === 'noir' ||
      val === 'liquid-glass' ||
      val === 'botanical' ||
      val === 'aurora' ||
      val === 'minecraft' ||
      val === 'crimson' ||
      val === 'emerald' ||
      val === 'classic'
    ) {
      return val
    }
  } catch {}
  return 'liquid-glass'
}

const THEME_VARS: Record<XenithraAccentTheme, Record<string, string>> = {
  noir: {
    '--as-color-background': '#09090b',
    '--as-color-background-deep': '#000000',
    '--as-color-background-subtle': '#141418',
    '--as-color-surface-primary': '#1c1c22',
    '--as-color-surface-secondary': '#27272f',
    '--as-color-border-primary': 'rgba(255, 255, 255, 0.14)',
    '--as-color-accent': '#f4f4f5',
    '--as-color-accent-hover': '#ffffff',
    '--as-color-accent-active': '#d4d4d8',
    '--as-color-on-accent': '#09090b'
  },
  'liquid-glass': {
    '--as-color-background': 'rgba(18, 22, 36, 0.28)',
    '--as-color-background-deep': 'rgba(12, 15, 26, 0.24)',
    '--as-color-background-subtle': 'rgba(255, 255, 255, 0.10)',
    '--as-color-surface-primary': 'rgba(255, 255, 255, 0.14)',
    '--as-color-surface-secondary': 'rgba(255, 255, 255, 0.20)',
    '--as-color-border-primary': 'rgba(255, 255, 255, 0.28)',
    '--as-color-accent': '#7dd3fc',
    '--as-color-accent-hover': '#bae6fd',
    '--as-color-accent-active': '#38bdf8',
    '--as-color-on-accent': '#09090b'
  },
  botanical: {
    '--as-color-background': 'rgba(6, 20, 14, 0.30)',
    '--as-color-background-deep': 'rgba(4, 14, 10, 0.26)',
    '--as-color-background-subtle': 'rgba(255, 255, 255, 0.09)',
    '--as-color-surface-primary': 'rgba(255, 255, 255, 0.14)',
    '--as-color-surface-secondary': 'rgba(255, 255, 255, 0.20)',
    '--as-color-border-primary': 'rgba(255, 255, 255, 0.26)',
    '--as-color-accent': '#fb923c',
    '--as-color-accent-hover': '#fdba74',
    '--as-color-accent-active': '#f97316',
    '--as-color-on-accent': '#09090b'
  },
  aurora: {
    '--as-color-background': 'rgba(10, 14, 30, 0.30)',
    '--as-color-background-deep': 'rgba(6, 9, 20, 0.26)',
    '--as-color-background-subtle': 'rgba(255, 255, 255, 0.09)',
    '--as-color-surface-primary': 'rgba(255, 255, 255, 0.14)',
    '--as-color-surface-secondary': 'rgba(255, 255, 255, 0.20)',
    '--as-color-border-primary': 'rgba(255, 255, 255, 0.26)',
    '--as-color-accent': '#34d399',
    '--as-color-accent-hover': '#6ee7b7',
    '--as-color-accent-active': '#10b981',
    '--as-color-on-accent': '#04120c'
  },
  minecraft: {
    '--as-color-background': '#181411',
    '--as-color-background-deep': '#0f0c0a',
    '--as-color-background-subtle': '#241e19',
    '--as-color-surface-primary': '#2e2720',
    '--as-color-surface-secondary': '#3b3228',
    '--as-color-border-primary': 'rgba(93, 140, 62, 0.55)',
    '--as-color-accent': '#5d8c3e',
    '--as-color-accent-hover': '#72ab4c',
    '--as-color-accent-active': '#486e30',
    '--as-color-on-accent': '#ffffff'
  },
  crimson: {
    '--as-color-background': '#14080c',
    '--as-color-background-deep': '#0b0406',
    '--as-color-background-subtle': '#1f0d13',
    '--as-color-surface-primary': '#2a121a',
    '--as-color-surface-secondary': '#381823',
    '--as-color-border-primary': 'rgba(239, 68, 68, 0.34)',
    '--as-color-accent': '#ef4444',
    '--as-color-accent-hover': '#f87171',
    '--as-color-accent-active': '#dc2626',
    '--as-color-on-accent': '#ffffff'
  },
  emerald: {
    '--as-color-background': '#06140f',
    '--as-color-background-deep': '#030a08',
    '--as-color-background-subtle': '#0b2119',
    '--as-color-surface-primary': '#113024',
    '--as-color-surface-secondary': '#174030',
    '--as-color-border-primary': 'rgba(16, 185, 129, 0.34)',
    '--as-color-accent': '#10b981',
    '--as-color-accent-hover': '#34d399',
    '--as-color-accent-active': '#059669',
    '--as-color-on-accent': '#03110c'
  },
  classic: {
    '--as-color-background': '#16181d',
    '--as-color-background-deep': '#0f1116',
    '--as-color-background-subtle': '#21262f',
    '--as-color-surface-primary': '#282e39',
    '--as-color-surface-secondary': '#323a48',
    '--as-color-border-primary': 'rgba(255, 255, 255, 0.12)',
    '--as-color-accent': '#3b82f6',
    '--as-color-accent-hover': '#60a5fa',
    '--as-color-accent-active': '#2563eb',
    '--as-color-on-accent': '#ffffff'
  }
}

export function applyAccentThemeToDom(theme: XenithraAccentTheme): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.xenithraTheme = theme
  const vars = THEME_VARS[theme]
  for (const [key, val] of Object.entries(vars)) {
    root.style.setProperty(key, val)
  }
}

export function setAccentTheme(theme: XenithraAccentTheme): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme)
  } catch {}
  applyAccentThemeToDom(theme)
  emitChange()
}

export function getDockPosition(): DockPosition {
  try {
    const val = window.localStorage.getItem(DOCK_POS_KEY)
    if (val === 'top' || val === 'bottom' || val === 'left' || val === 'right') return val
  } catch {}
  return 'top'
}

export function setDockPosition(pos: DockPosition): void {
  try {
    window.localStorage.setItem(DOCK_POS_KEY, pos)
  } catch {}
  emitChange()
}

export function getOrCreateCountdownTargetMs(): number {
  try {
    const raw = window.localStorage.getItem(COUNTDOWN_KEY)
    const parsed = raw ? Number(raw) : NaN
    if (Number.isFinite(parsed) && parsed > Date.now()) {
      return parsed
    }
    const target = Date.now() + ONE_YEAR_MS
    window.localStorage.setItem(COUNTDOWN_KEY, String(target))
    return target
  } catch {
    return Date.now() + ONE_YEAR_MS
  }
}

export function resetCountdownTarget(): number {
  const target = Date.now() + ONE_YEAR_MS
  try {
    window.localStorage.setItem(COUNTDOWN_KEY, String(target))
  } catch {}
  emitChange()
  return target
}
