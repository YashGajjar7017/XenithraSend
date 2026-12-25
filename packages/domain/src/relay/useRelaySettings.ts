import { useState } from 'react'
import { isValidHexKey, type SetRelayConfigInput, type TestCustomRelayReply } from '@altersend/core'
import {
  formatCustomRelayString,
  parseCustomRelayString,
  type CustomRelayInput
} from './customRelay'

export type RelayMode = 'off' | 'altersend' | 'custom'

export const RELAY_MODES: RelayMode[] = ['altersend', 'custom', 'off']

export type RelaySettingsError = 'invalid' | 'failed' | 'unreachable'

export type RelayTestState = 'idle' | 'testing' | 'ok' | 'failed'

export interface RelayStoragePort {
  isEnabled(): boolean
  setEnabled(value: boolean): void
  readCustom(): CustomRelayInput | null
  writeCustom(value: CustomRelayInput | null): void
  readFallback(): boolean
  writeFallback(value: boolean): void
}

export function deriveRelayMode(enabled: boolean, custom: CustomRelayInput | null): RelayMode {
  if (!enabled) return 'off'
  return custom ? 'custom' : 'altersend'
}

interface UseRelaySettingsArgs {
  storage: RelayStoragePort
  send(input: SetRelayConfigInput): Promise<unknown>
  testConnection(): Promise<TestCustomRelayReply>
}

function splitHostPort(rawHost: string): { host: string; port: string } {
  const trimmed = rawHost.trim()
  if (trimmed.startsWith('[')) {
    const end = trimmed.indexOf(']')
    if (end !== -1 && trimmed[end + 1] === ':') {
      return { host: trimmed.slice(0, end + 1), port: trimmed.slice(end + 2) }
    }
    return { host: trimmed, port: '' }
  }
  const idx = trimmed.lastIndexOf(':')
  if (idx > 0 && trimmed.indexOf(':') === idx) {
    return { host: trimmed.slice(0, idx), port: trimmed.slice(idx + 1) }
  }
  return { host: trimmed, port: '' }
}

function fieldsFromConfig(config: CustomRelayInput | null): {
  host: string
  port: string
  pubkey: string
} {
  if (!config) return { host: '', port: '', pubkey: '' }
  if (config.kind === 'org') return { host: '', port: '', pubkey: config.keyHex }
  const { host, port } = splitHostPort(config.host)
  return { host, port, pubkey: config.keyHex }
}

function buildRelayCode(host: string, port: string, pubkey: string): string {
  const cleanHost = host.trim()
  const cleanPort = port.trim()
  const cleanPubkey = pubkey.trim().toLowerCase()
  if (!cleanHost) return cleanPubkey ? `org:${cleanPubkey}` : ''
  const fullHost = cleanPort ? `${cleanHost}:${cleanPort}` : cleanHost
  const keyHex = cleanPubkey || '0'.repeat(64)
  return `relay:${keyHex}@${fullHost}`
}

export function useRelaySettings({ storage, send, testConnection }: UseRelaySettingsArgs) {
  const [applied, setApplied] = useState<CustomRelayInput | null>(storage.readCustom)
  const [selected, setSelected] = useState<RelayMode>(() =>
    deriveRelayMode(storage.isEnabled(), applied)
  )
  const [fallback, setFallbackState] = useState<boolean>(storage.readFallback)
  const [code, setCodeState] = useState(() => (applied ? formatCustomRelayString(applied) : ''))
  const [host, setHostState] = useState(() => fieldsFromConfig(applied).host)
  const [port, setPortState] = useState(() => fieldsFromConfig(applied).port)
  const [pubkey, setPubkeyState] = useState(() => fieldsFromConfig(applied).pubkey)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<RelaySettingsError | null>(null)
  const [testState, setTestState] = useState<RelayTestState>('idle')
  const [testMs, setTestMs] = useState<number | null>(null)

  function clearFeedback() {
    setError(null)
    setTestState('idle')
    setTestMs(null)
  }

  function relayConfig(enabled: boolean, relay: CustomRelayInput | null): SetRelayConfigInput {
    return { enabled, customRelay: relay, customRelayFallback: fallback }
  }

  function apply(input: SetRelayConfigInput, onApplied: () => void, onFailed: () => void) {
    setError(null)
    setBusy(true)
    send(input)
      .then(() => {
        storage.setEnabled(input.enabled)
        onApplied()
      })
      .catch(() => {
        onFailed()
        setError('failed')
      })
      .finally(() => setBusy(false))
  }

  function applyMode(mode: RelayMode, input: SetRelayConfigInput, onApplied: () => void) {
    const previous = selected
    setSelected(mode)
    apply(input, onApplied, () => setSelected(previous))
  }

  function rememberRelay(relay: CustomRelayInput | null) {
    storage.writeCustom(relay)
    setApplied(relay)
  }

  function runTest() {
    setTestState('testing')
    setTestMs(null)
    testConnection()
      .then(({ ok, ms }) => {
        setTestState(ok ? 'ok' : 'failed')
        setTestMs(ok ? (ms ?? null) : null)
        if (!ok) setError('unreachable')
      })
      .catch(() => {
        setTestState('failed')
        setError('unreachable')
      })
  }

  function setCode(next: string) {
    setCodeState(next)
    const parsed = parseCustomRelayString(next)
    if (parsed) {
      const f = fieldsFromConfig(parsed)
      setHostState(f.host)
      setPortState(f.port)
      setPubkeyState(f.pubkey)
    }
    clearFeedback()
  }

  function setHost(next: string) {
    setHostState(next)
    setCodeState(buildRelayCode(next, port, pubkey))
    clearFeedback()
  }

  function setPort(next: string) {
    setPortState(next)
    setCodeState(buildRelayCode(host, next, pubkey))
    clearFeedback()
  }

  function setPubkey(next: string) {
    setPubkeyState(next)
    setCodeState(buildRelayCode(host, port, next))
    clearFeedback()
  }

  function resolveInput(): CustomRelayInput | null {
    const cleanHost = host.trim()
    const cleanPort = port.trim()
    const cleanPubkey = pubkey.trim().toLowerCase()
    if (cleanHost) {
      if (/\s/.test(cleanHost)) return null
      if (cleanPort && !/^\d{1,5}$/.test(cleanPort)) return null
      if (cleanPubkey && !isValidHexKey(cleanPubkey)) return null
      const fullHost = cleanPort ? `${cleanHost}:${cleanPort}` : cleanHost
      return { kind: 'relay', keyHex: cleanPubkey || '0'.repeat(64), host: fullHost }
    }
    return parseCustomRelayString(code)
  }

  function submit() {
    if (busy || testState === 'testing') return

    const relay = resolveInput()
    if (!relay) {
      setError('invalid')
      return
    }

    applyMode('custom', relayConfig(true, relay), () => {
      rememberRelay(relay)
      runTest()
    })
  }

  function clear() {
    if (busy || !applied) return

    setCodeState('')
    setHostState('')
    setPortState('')
    setPubkeyState('')
    clearFeedback()
    applyMode('custom', relayConfig(true, null), () => rememberRelay(null))
  }

  function selectMode(mode: RelayMode) {
    if (busy || mode === selected) return
    clearFeedback()

    if (mode === 'off') {
      applyMode('off', relayConfig(false, applied), () => {})
      return
    }

    if (mode === 'altersend') {
      applyMode('altersend', relayConfig(true, null), () => {
        rememberRelay(null)
        setCodeState('')
        setHostState('')
        setPortState('')
        setPubkeyState('')
      })
      return
    }

    if (applied) {
      applyMode('custom', relayConfig(true, applied), () => {})
      return
    }

    setSelected('custom')
  }

  function setFallback(next: boolean) {
    if (busy || next === fallback) return

    const previous = fallback
    setFallbackState(next)

    if (!applied || selected === 'off') {
      storage.writeFallback(next)
      return
    }

    apply(
      { enabled: true, customRelay: applied, customRelayFallback: next },
      () => storage.writeFallback(next),
      () => setFallbackState(previous)
    )
  }

  return {
    selected,
    applied,
    fallback,
    code,
    host,
    port,
    pubkey,
    busy,
    error,
    testState,
    testMs,
    selectMode,
    setFallback,
    setCode,
    setHost,
    setPort,
    setPubkey,
    submit,
    clear
  }
}
