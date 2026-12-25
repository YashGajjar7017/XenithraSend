const LAST_CHECK_KEY = 'xenithrasend.github.lastCheck'
const LAST_SHA_KEY = 'xenithrasend.github.lastSha'
const AUTO_CHECK_KEY = 'xenithrasend.github.autoCheck'
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000
const DEFAULT_REPO = 'denislupookov/altersend'

export interface GitHubUpdateResult {
  checkedAt: number
  hasUpdate: boolean
  latestSha: string | null
  message: string | null
  changedFilesCount?: number
}

export function isThreeDayAutoUpdateEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(AUTO_CHECK_KEY)
    return val === null ? true : val === '1'
  } catch {
    return true
  }
}

export function setThreeDayAutoUpdateEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(AUTO_CHECK_KEY, enabled ? '1' : '0')
  } catch {}
}

export function getLastGitHubCheckMs(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_CHECK_KEY)
    const parsed = raw ? Number(raw) : NaN
    return Number.isFinite(parsed) ? parsed : null
  } catch {
    return null
  }
}

export async function checkGitHubUpdate(force = false): Promise<GitHubUpdateResult | null> {
  const now = Date.now()
  if (!force) {
    if (!isThreeDayAutoUpdateEnabled()) return null
    const last = getLastGitHubCheckMs()
    if (last !== null && now - last < THREE_DAYS_MS) return null
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${DEFAULT_REPO}/commits/main`, {
      headers: { Accept: 'application/vnd.github+json' }
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      sha?: string
      commit?: { message?: string }
      files?: unknown[]
    }
    const latestSha = data.sha ?? null
    const prevSha = window.localStorage.getItem(LAST_SHA_KEY)

    window.localStorage.setItem(LAST_CHECK_KEY, String(now))
    if (latestSha && !prevSha) {
      window.localStorage.setItem(LAST_SHA_KEY, latestSha)
      return {
        checkedAt: now,
        hasUpdate: false,
        latestSha,
        message: data.commit?.message?.split('\n')[0] ?? null
      }
    }

    const hasUpdate = Boolean(latestSha && prevSha && latestSha !== prevSha)
    if (hasUpdate && latestSha) {
      window.localStorage.setItem(LAST_SHA_KEY, latestSha)
    }

    return {
      checkedAt: now,
      hasUpdate,
      latestSha,
      message: data.commit?.message?.split('\n')[0] ?? null,
      changedFilesCount: Array.isArray(data.files) ? data.files.length : undefined
    }
  } catch {
    return null
  }
}
