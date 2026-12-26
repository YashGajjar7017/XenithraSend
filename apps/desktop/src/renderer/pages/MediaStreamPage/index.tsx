import { useState } from 'react'
import { Button } from '@altersend/components'
import { MusicIcon, PlayIcon, VideoIcon } from '@altersend/components/icons'
import { bridgeApi } from '../../api/bridgeApi'
import { QRCode, TransferCardFrame, useToast } from '../../components'

interface StreamState {
  url: string
  port: number
  directory: string
  files: Array<{ index: number; name: string; ext: '.mp3' | '.mp4'; size: number }>
}

export default function MediaStreamPage() {
  const toast = useToast()
  const [stream, setStream] = useState<StreamState | null>(null)
  const [busy, setBusy] = useState(false)
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)

  const allowAndStart = async () => {
    setBusy(true)
    try {
      const dir = await bridgeApi.pickDirectory()
      if (!dir) return
      const info = await bridgeApi.startMediaStream(dir)
      setStream(info)
      setSelectedIdx(info.files[0]?.index ?? null)
      toast.show({
        title: `Media Stream Server active (${info.files.length} files)`,
        hint: info.url,
        durationMs: 3500
      })
    } catch (error) {
      console.error('MediaStreamPage: start failed', error)
      toast.show({ title: 'Could not start media stream server', variant: 'error' })
    } finally {
      setBusy(false)
    }
  }

  const stopServer = async () => {
    await bridgeApi.stopMediaStream()
    setStream(null)
    setSelectedIdx(null)
    toast.show({ title: 'Media Stream Server stopped', durationMs: 2200 })
  }

  const selectedFile = stream?.files.find((f) => f.index === selectedIdx) ?? null

  return (
    <TransferCardFrame
      title='Media Streaming Server'
      description='Allow a specific folder to scan .mp3 & .mp4 files and stream directly to any remote screen on your network.'
      footer={
        <div className='flex items-center justify-end gap-2'>
          {stream ? (
            <Button size='sm' variant='secondary' onClick={() => void stopServer()}>
              Stop Server
            </Button>
          ) : null}
          <Button size='sm' variant='primary' loading={busy} onClick={() => void allowAndStart()}>
            {stream ? 'Change Allowed Folder' : 'Allow Folder & Start Stream'}
          </Button>
        </div>
      }
    >
      {!stream ? (
        <div className='flex h-full flex-col items-center justify-center gap-3 text-center'>
          <div className='flex h-14 w-14 items-center justify-center rounded-full border border-border-primary bg-background-subtle'>
            <PlayIcon size={22} />
          </div>
          <p className='m-0 text-[15px] font-semibold text-text-primary'>
            No directory allowed yet
          </p>
          <p className='m-0 max-w-[420px] text-[13px] text-text-muted'>
            Click &ldquo;Allow Folder &amp; Start Stream&rdquo; to grant read-only access to one
            folder. XenithraSend scans only that folder for .mp3 and .mp4 files.
          </p>
        </div>
      ) : (
        <div className='flex h-full flex-col gap-4 overflow-y-auto pr-1'>
          <div className='flex flex-wrap items-center gap-4 rounded-2xl border border-border-primary bg-background-subtle p-3.5'>
            <div className='rounded-xl bg-white p-2'>
              <QRCode value={stream.url} size={92} />
            </div>
            <div className='min-w-0 flex-1'>
              <p className='m-0 text-[12px] font-semibold uppercase tracking-wider text-success'>
                Remote Stream Live • {stream.files.length} Media Files
              </p>
              <p className='m-0 mt-1 truncate font-mono text-[13px] text-text-primary'>
                {stream.url}
              </p>
              <p className='m-0 mt-1 truncate text-[11.5px] text-text-muted'>
                Allowed folder: {stream.directory}
              </p>
            </div>
            <Button
              size='sm'
              variant='secondary'
              onClick={() => {
                void navigator.clipboard.writeText(stream.url)
                toast.show({ title: 'Stream URL copied', durationMs: 2000 })
              }}
            >
              Copy URL
            </Button>
          </div>

          {selectedFile ? (
            <div className='rounded-2xl border border-border-primary bg-black p-3'>
              <p className='m-0 mb-2 truncate text-[12px] font-medium text-white/80'>
                Previewing: {selectedFile.name}
              </p>
              {selectedFile.ext === '.mp4' ? (
                <video
                  key={selectedFile.index}
                  src={`${stream.url}/stream?index=${selectedFile.index}`}
                  controls
                  className='max-h-[220px] w-full rounded-xl bg-black'
                />
              ) : (
                <audio
                  key={selectedFile.index}
                  src={`${stream.url}/stream?index=${selectedFile.index}`}
                  controls
                  className='w-full'
                />
              )}
            </div>
          ) : null}

          <div className='space-y-1.5'>
            {stream.files.length === 0 ? (
              <p className='text-[13px] text-text-muted'>
                No .mp3 or .mp4 files found in the allowed directory.
              </p>
            ) : (
              stream.files.map((file) => {
                const active = file.index === selectedIdx
                return (
                  <button
                    key={file.index}
                    type='button'
                    onClick={() => setSelectedIdx(file.index)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      active
                        ? 'border-text-primary bg-surface-primary text-text-primary'
                        : 'border-border-primary bg-background-subtle text-text-secondary hover:border-text-muted'
                    }`}
                  >
                    {file.ext === '.mp4' ? <VideoIcon size={16} /> : <MusicIcon size={16} />}
                    <span className='min-w-0 flex-1 truncate text-[13px] font-medium'>
                      {file.name}
                    </span>
                    <span className='shrink-0 text-[11.5px] text-text-muted'>
                      {(file.size / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </TransferCardFrame>
  )
}
