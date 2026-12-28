import { useMemo } from 'react'
import { RelaySettingsCard } from '@altersend/components'
import { useTranslation } from '@altersend/locales'
import {
  relayErrorText,
  relaySettingsLabels,
  relayTestText,
  selfHostSetupUrl,
  useRelaySettings
} from '@altersend/domain'
import { bridgeApi } from '../../../api/bridgeApi'
import { relayStoragePort } from '../../../lifecycle/relayStorage'
import { SectionShell } from './SectionShell'

export function ConnectionSection() {
  const { t } = useTranslation(['settings'])
  const form = useRelaySettings({
    storage: relayStoragePort,
    send: (input) => bridgeApi.worker.setRelayConfig(input),
    testConnection: () => bridgeApi.worker.testCustomRelay()
  })

  const labels = useMemo(() => relaySettingsLabels(t), [t])

  const activeRelaySummary =
    form.selected === 'off'
      ? 'No Relay (Direct P2P / Local Wi-Fi only)'
      : form.selected === 'custom' && form.applied
        ? form.applied.kind === 'relay'
          ? `Self-Hosted Relay (${form.applied.host})`
          : `Org Relay (${form.applied.keyHex.slice(0, 10)}…)`
        : 'XenithraSend Public Cloud Relay (1 GB Free / Unlimited Pro)'

  return (
    <SectionShell title={t('settings:rows.connection')}>
      <div className='mb-4 flex items-center justify-between gap-3 rounded-2xl border border-border-primary bg-background-subtle px-4 py-3'>
        <div className='min-w-0'>
          <p className='m-0 text-[11px] font-semibold uppercase tracking-wider text-text-muted'>
            Currently Subscribed / Active Relay
          </p>
          <p className='m-0 mt-0.5 truncate text-[13px] font-semibold text-text-primary'>
            {activeRelaySummary}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            form.selected === 'off'
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-sky-500/15 text-sky-400'
          }`}
        >
          {form.selected === 'off' ? 'LAN Direct' : form.selected === 'custom' ? 'Custom' : 'Cloud'}
        </span>
      </div>

      <RelaySettingsCard
        form={form}
        labels={labels}
        errorText={relayErrorText(t, form.error)}
        successText={relayTestText(t, form.testState, form.testMs)}
        onOpenSetupGuide={() => {
          bridgeApi.openExternalUrl(selfHostSetupUrl).catch((err: unknown) => {
            console.warn('[relay] could not open setup guide', err)
          })
        }}
      />
    </SectionShell>
  )
}
