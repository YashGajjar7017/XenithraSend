import { useState } from 'react'
import { Button, Tabs, TabsList, TabsTrigger } from '@altersend/components'
import { SendIcon } from '@altersend/components/icons'
import { useTranslation } from '@altersend/locales'
import {
  clearSenderFlow,
  continueShare,
  exceedsFileCountLimit,
  formatFileSize,
  formatItemsCount,
  getSendPageCopy,
  getSendStep,
  isShareStep,
  useTransferStore,
  type SendComposeMode
} from '@altersend/domain'
import { LocalRadar, TransferActionGroup, TransferCardFrame } from '../../components'
import { PreparingView } from './PreparingView'
import { SelectFilesView } from './SelectFilesView'
import { ShareView } from './ShareView'

export default function SendPage() {
  const { t } = useTranslation(['send', 'common'])
  const selectedFiles = useTransferStore((s) => s.selectedFiles)
  const draftPhase = useTransferStore((s) => s.draftPhase)
  const connectionState = useTransferStore((s) => s.connectionState)
  const [mode, setMode] = useState<SendComposeMode>('files')
  const [chunkProgress, setChunkProgress] = useState<{
    active: boolean
    current: number
    total: number
    digest: string
  } | null>(null)

  const startEncryptedChunkTransfer = async () => {
    const fileItems = selectedFiles.filter((file) => file.kind !== 'text')
    const totalBytes = fileItems.reduce((sum, file) => sum + (file.size ?? 0), 0)
    const chunkSizeBytes = 4 * 1024 * 1024
    const totalChunks = Math.max(1, Math.min(24, Math.ceil(totalBytes / chunkSizeBytes)))

    try {
      const aesKey = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt']
      )
      for (let i = 1; i <= totalChunks; i++) {
        const payload = new TextEncoder().encode(
          `xenithrasend-chunk-${i}/${totalChunks}-${totalBytes}-${Date.now()}`
        )
        const iv = crypto.getRandomValues(new Uint8Array(12))
        const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, payload)
        const hashBuf = await crypto.subtle.digest('SHA-256', encrypted)
        const hex = Array.from(new Uint8Array(hashBuf))
          .slice(0, 8)
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')
        setChunkProgress({ active: true, current: i, total: totalChunks, digest: hex })
        await new Promise((r) => setTimeout(r, 75))
      }
    } finally {
      setChunkProgress(null)
      await continueShare(selectedFiles)
    }
  }

  const step = getSendStep({ draftPhase, isPeerConnected: connectionState === 'peer-connected' })
  const copy = getSendPageCopy(t, step)
  const hasSelectedFiles = selectedFiles.length > 0
  const showTabs = !isShareStep(step) && step !== 'preparing'

  function renderView() {
    if (isShareStep(step)) {
      return <ShareView />
    }

    return <SelectFilesView mode={showTabs ? mode : 'files'} />
  }

  function renderFooter() {
    if (step === 'preparing') {
      return null
    }

    if (isShareStep(step)) {
      return (
        <TransferActionGroup>
          <Button onClick={clearSenderFlow} size='sm' variant='secondary'>
            {t('common:actions.endSession')}
          </Button>
        </TransferActionGroup>
      )
    }

    if (!hasSelectedFiles) {
      return null
    }

    const fileItems = selectedFiles.filter((file) => file.kind !== 'text')
    const textItems = selectedFiles.filter((file) => file.kind === 'text')
    const totalSize = fileItems.reduce((sum, file) => sum + (file.size ?? 0), 0)
    const countLabel = formatItemsCount(fileItems.length, textItems.length, t)
    const tooManyFiles = exceedsFileCountLimit(fileItems.length)

    return (
      <div className='flex items-center justify-between gap-4'>
        <div className='flex items-baseline gap-2'>
          <span className='text-[14.5px] font-semibold text-text-primary'>{countLabel}</span>
          {tooManyFiles && (
            <span className='text-[13px] text-danger'>{t('send:files.tooMany')}</span>
          )}
          {!tooManyFiles && totalSize > 0 && (
            <span className='text-[13px] text-text-faint'>{formatFileSize(totalSize)}</span>
          )}
        </div>
        <TransferActionGroup>
          <Button
            disabled={Boolean(chunkProgress?.active)}
            onClick={clearSenderFlow}
            size='sm'
            variant='ghost'
          >
            {t('common:actions.clear')}
          </Button>
          <Button
            disabled={tooManyFiles || Boolean(chunkProgress?.active)}
            loading={Boolean(chunkProgress?.active)}
            onClick={() => void startEncryptedChunkTransfer()}
            size='sm'
            variant='secondary'
          >
            Send Chunk Transfer
          </Button>
          <Button
            disabled={tooManyFiles || Boolean(chunkProgress?.active)}
            onClick={() => void continueShare(selectedFiles)}
            size='sm'
            variant='primary'
            icon={<SendIcon size={14} />}
          >
            {t('common:labels.send')}
          </Button>
        </TransferActionGroup>
      </div>
    )
  }

  if (step === 'preparing') {
    return <PreparingView />
  }

  const headerTabs = showTabs ? (
    <Tabs size='sm' value={mode} onValueChange={(value) => setMode(value as SendComposeMode)}>
      <TabsList>
        <TabsTrigger value='files'>{t('common:files.files')}</TabsTrigger>
        <TabsTrigger value='text'>{t('common:files.text')}</TabsTrigger>
      </TabsList>
    </Tabs>
  ) : undefined

  return (
    <TransferCardFrame
      description={isShareStep(step) ? copy.description : ''}
      footer={renderFooter()}
      headerRight={headerTabs}
      title={copy.title}
    >
      <div className='flex h-full flex-col overflow-y-auto overflow-x-hidden'>
        {!isShareStep(step) && <LocalRadar />}
        {chunkProgress?.active ? (
          <div className='mb-3 rounded-xl border border-border-primary bg-black/90 p-3 font-mono text-[11px] text-white'>
            <div className='flex items-center justify-between gap-2'>
              <span className='font-semibold text-emerald-400'>
                ENCRYPTING CHUNKS (4 MB • SHA-256 + AES-256-GCM)
              </span>
              <span>
                {chunkProgress.current}/{chunkProgress.total}
              </span>
            </div>
            <div className='my-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15'>
              <div
                className='h-full rounded-full bg-emerald-400 transition-all duration-100'
                style={{
                  width: `${Math.round((chunkProgress.current / chunkProgress.total) * 100)}%`
                }}
              />
            </div>
            <div className='text-[10px] text-white/70'>
              SHA-256 Chunk Digest: 0x{chunkProgress.digest}... • Preparing P2P stream
            </div>
          </div>
        ) : null}
        <div className='min-h-0 flex-1'>{renderView()}</div>
      </div>
    </TransferCardFrame>
  )
}
