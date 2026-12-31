import type { ReactNode } from 'react'

interface TransferCardProps {
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
  badge?: ReactNode
  headerRight?: ReactNode
}

export function TransferCardFrame({
  children,
  description,
  footer,
  title,
  badge,
  headerRight
}: TransferCardProps) {
  const hasHeader = !!(title || badge)
  return (
    <div className='flex h-full min-h-0 w-full flex-col rounded-3xl border border-white/20 bg-white/[0.05] p-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_24px_60px_rgba(0,0,0,0.42)] backdrop-blur-2xl'>
      {hasHeader ? (
        <div className='shrink-0'>
          {badge ? <div className='mb-4'>{badge}</div> : null}
          <div className='flex items-center justify-between gap-4'>
            <div className='max-w-[720px]'>
              <h2 className='m-0 bg-gradient-to-r from-white via-white to-cyan-200 bg-clip-text text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-transparent'>
                {title}
              </h2>
              {description ? (
                <p className='m-0 mt-1 text-[14px] leading-6 text-text-secondary'>{description}</p>
              ) : null}
            </div>
            {headerRight ? <div className='shrink-0'>{headerRight}</div> : null}
          </div>
        </div>
      ) : null}

      <div className={`min-h-0 flex-1 overflow-hidden ${hasHeader ? 'mt-6' : ''}`}>{children}</div>

      {footer ? (
        <div className='mt-5 shrink-0'>{footer}</div>
      ) : (
        <div className='mt-5 flex shrink-0 flex-wrap items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-text-muted'>
          {['E2E Noise Encrypted', 'Zero Cloud Storage', 'SHA-256 Chunked', 'Unlimited LAN P2P'].map(
            (tag) => (
              <span
                key={tag}
                className='rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 font-medium text-text-secondary'
              >
                {tag}
              </span>
            )
          )}
        </div>
      )}
    </div>
  )
}

export function TransferActionGroup({ children }: { children: ReactNode }) {
  return <div className='flex items-center justify-end gap-2.5'>{children}</div>
}
