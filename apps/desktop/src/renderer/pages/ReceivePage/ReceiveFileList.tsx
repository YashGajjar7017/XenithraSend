import { useEffect, useState, type ReactNode } from 'react'
import { DownloadRow, ReceivedTextGroup, RowGroup, rowKey } from '@altersend/components'
import { useTranslation } from '@altersend/locales'
import {
  formatTransferRate,
  getDownloadRowLabels,
  isReceiveRowLocked,
  useReceiveActions,
  useReceiveDownloads,
  useTransferStore,
  type ReceiveRow
} from '@altersend/domain'
import { TransferActionGroup } from '../../components'
import { bridgeApi } from '../../api/bridgeApi'

function openSavedFile(filePath: string): void {
  bridgeApi
    .openFile(filePath)
    .then((err) => {
      if (err) console.error('ReceiveFileList: failed to open', filePath, err)
    })
    .catch((err) => console.error('ReceiveFileList: failed to open', filePath, err))
}

interface ReceiveFileListProps {
  pendingLabel?: string
  hideFilesTitle?: boolean
  footer?: ReactNode
  rows?: ReceiveRow[]
  lockedKeys?: ReadonlySet<string>
  rowsFooter?: ReactNode
}

export function ReceiveFileList({
  pendingLabel,
  hideFilesTitle,
  footer,
  rows,
  lockedKeys,
  rowsFooter
}: ReceiveFileListProps) {
  const { t } = useTranslation(['receive', 'common', 'errors', 'send'])
  const downloads = useReceiveDownloads()
  const actions = useReceiveActions(downloads)
  const visibleRows = rows ?? downloads.rows
  const connectionType = useTransferStore((s) => s.connectionType)
  const isServerStream = connectionType === 'relay'
  const CHUNK_STEP = isServerStream ? 12 : 30
  const [renderedCount, setRenderedCount] = useState(() =>
    Math.min(visibleRows.length, CHUNK_STEP)
  )

  useEffect(() => {
    setRenderedCount((prev) => Math.min(visibleRows.length, Math.max(prev, CHUNK_STEP)))
    if (visibleRows.length <= CHUNK_STEP) return

    const timer = window.setInterval(() => {
      setRenderedCount((prev) => {
        if (prev >= visibleRows.length) {
          window.clearInterval(timer)
          return prev
        }
        return Math.min(visibleRows.length, prev + CHUNK_STEP)
      })
    }, isServerStream ? 90 : 30)

    return () => window.clearInterval(timer)
  }, [visibleRows.length, CHUNK_STEP, isServerStream])

  const chunkedRows = visibleRows.slice(0, renderedCount)
  const lock = { label: t('receive:relayLimit.locked'), tag: t('send:peer.pro') }

  return (
    <div className='flex h-full min-h-0 w-full flex-1 flex-col'>
      {renderedCount < visibleRows.length ? (
        <div className='mb-2 rounded-xl bg-white/[0.06] px-3 py-1.5 font-mono text-[11px] text-text-secondary'>
          Low-Speed Server Chunk Rendering: {renderedCount} / {visibleRows.length} items…
        </div>
      ) : null}
      <div className='flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pr-1'>
        {chunkedRows.length > 0 ? (
          <RowGroup title={hideFilesTitle ? undefined : t('common:files.files')}>
            {chunkedRows.map((row, index) => (
              <DownloadRow
                key={rowKey(row)}
                row={row}
                locked={lockedKeys && isReceiveRowLocked(row, lockedKeys) ? lock : undefined}
                states={downloads.states}
                rates={downloads.rates}
                rateLabelFor={(rate) => formatTransferRate(rate, t)}
                labelsFor={(display) => getDownloadRowLabels(t, display, pendingLabel)}
                transferActive={downloads.isDownloading}
                inert={pendingLabel !== undefined}
                isFirst={index === 0}
                compact
                onResume={actions.resumeFile}
                onPause={actions.pauseFile}
                onOpen={(_offer, savedTo) => openSavedFile(savedTo)}
                onPauseFolder={actions.pauseFolder}
                onResumeFolder={actions.resumeFolder}
              />
            ))}
            {rowsFooter}
          </RowGroup>
        ) : null}

        <ReceivedTextGroup
          texts={downloads.textOffers}
          t={t}
          writeText={(content) => navigator.clipboard.writeText(content)}
          onOpenLink={(url) =>
            bridgeApi.openExternalUrl(url).catch((err: unknown) => {
              console.error('ReceiveFileList: open link failed', err)
            })
          }
        />
      </div>

      {footer ? (
        <div className='mt-4 shrink-0'>
          <TransferActionGroup>{footer}</TransferActionGroup>
        </div>
      ) : null}
    </div>
  )
}
