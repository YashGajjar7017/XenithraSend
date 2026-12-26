export type XenithraAccentTheme = 'noir' | 'liquid-glass' | 'crimson' | 'emerald' | 'classic'
export type DockPosition = 'bottom' | 'left' | 'right'

const SOUND_KEY = 'xenithrasend.experience.sound'
const POW_KEY = 'xenithrasend.experience.pow'
const THEME_KEY = 'xenithrasend.experience.theme'
const DOCK_POS_KEY = 'xenithrasend.experience.dockPosition'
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

export function getAccentTheme(): XenithraAccentTheme {
  try {
    const val = window.localStorage.getItem(THEME_KEY)
    if (
      val === 'noir' ||
      val === 'liquid-glass' ||
      val === 'crimson' ||
      val === 'emerald' ||
      val === 'classic'
    ) {
      return val
    }
  } catch {}
  return 'noir'
}

export function applyAccentThemeToDom(theme: XenithraAccentTheme): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.xenithraTheme = theme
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
    if (val === 'bottom' || val === 'left' || val === 'right') return val
  } catch {}
  return 'bottom'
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
