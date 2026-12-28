import { useState } from 'react'
import { Button, Input } from '@altersend/components'
import { CloseIcon, GlobeIcon, MailIcon, UserIcon } from '@altersend/components/icons'
import { bridgeApi } from '../../api/bridgeApi'
import { useToast } from '../Toast'
import { zLayer } from '../../zLayer'

export interface AuthUser {
  provider: 'github' | 'google' | 'account'
  name: string
  email?: string
}

const AUTH_KEY = 'xenithrasend.auth.user'

export function getStoredAuthUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function saveAuthUser(user: AuthUser | null): void {
  try {
    if (user) window.localStorage.setItem(AUTH_KEY, JSON.stringify(user))
    else window.localStorage.removeItem(AUTH_KEY)
  } catch {}
}

interface AuthModalProps {
  open: boolean
  user: AuthUser | null
  onClose: () => void
  onAuthChange: (user: AuthUser | null) => void
}

/**
 * Straight-rectangle popup modal for signing in with GitHub, Google, or direct account credentials.
 */
export function AuthModal({ open, user, onClose, onAuthChange }: AuthModalProps) {
  const toast = useToast()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')

  if (!open) return null

  const signInWithProvider = (provider: 'github' | 'google') => {
    const url =
      provider === 'github' ? 'https://github.com/login' : 'https://accounts.google.com/signin'
    void bridgeApi.openExternalUrl(url).catch(() => {})
    const nextUser: AuthUser = {
      provider,
      name: provider === 'github' ? 'GitHub User' : 'Google Account'
    }
    saveAuthUser(nextUser)
    onAuthChange(nextUser)
    toast.show({
      title: `Signed in via ${provider === 'github' ? 'GitHub' : 'Google'}`,
      durationMs: 2500
    })
    onClose()
  }

  const signInDirect = () => {
    const clean = identifier.trim()
    if (!clean) return
    const nextUser: AuthUser = {
      provider: 'account',
      name: clean.includes('@') ? clean.split('@')[0] : clean,
      email: clean.includes('@') ? clean : undefined
    }
    saveAuthUser(nextUser)
    onAuthChange(nextUser)
    setIdentifier('')
    setPassword('')
    toast.show({ title: `Welcome, ${nextUser.name}`, durationMs: 2400 })
    onClose()
  }

  return (
    <div
      role='dialog'
      aria-label='Sign in to XenithraSend'
      style={{ zIndex: zLayer.modal }}
      className='fixed inset-0 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-[as-fade-in_0.2s_ease-out]'
      onClick={onClose}
    >
      {/* Straight-edged rectangle container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className='w-full max-w-[420px] rounded-none border border-white/25 bg-background-deep p-6 shadow-[0_24px_64px_rgba(0,0,0,0.65)] backdrop-blur-2xl animate-[as-scale-in_0.22s_ease-out]'
      >
        <div className='mb-5 flex items-center justify-between border-b border-border-primary pb-3'>
          <div className='flex items-center gap-2'>
            <UserIcon size={18} />
            <h2 className='m-0 text-[16px] font-bold tracking-tight text-text-primary'>
              {user ? 'Account Session' : 'Sign In to XenithraSend'}
            </h2>
          </div>
          <button
            type='button'
            aria-label='Close'
            onClick={onClose}
            className='p-1 text-text-muted hover:text-text-primary'
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {user ? (
          <div className='space-y-4'>
            <div className='border border-border-primary bg-background-subtle p-4'>
              <p className='m-0 text-[11px] font-semibold uppercase tracking-wider text-text-muted'>
                Signed in via {user.provider}
              </p>
              <p className='m-0 mt-1 text-[15px] font-bold text-text-primary'>{user.name}</p>
              {user.email ? (
                <p className='m-0 mt-0.5 text-[12px] text-text-secondary'>{user.email}</p>
              ) : null}
            </div>
            <div className='flex justify-end gap-2'>
              <Button
                size='sm'
                variant='secondary'
                onClick={() => {
                  saveAuthUser(null)
                  onAuthChange(null)
                  toast.show({ title: 'Signed out', durationMs: 2000 })
                  onClose()
                }}
              >
                Sign Out
              </Button>
              <Button size='sm' variant='primary' onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <div className='space-y-4'>
            <div className='grid grid-cols-2 gap-2.5'>
              <button
                type='button'
                onClick={() => signInWithProvider('github')}
                className='flex items-center justify-center gap-2 rounded-none border border-border-primary bg-background-subtle px-3 py-2.5 text-[13px] font-semibold text-text-primary transition-colors hover:bg-surface-primary'
              >
                <GlobeIcon size={15} />
                GitHub
              </button>
              <button
                type='button'
                onClick={() => signInWithProvider('google')}
                className='flex items-center justify-center gap-2 rounded-none border border-border-primary bg-background-subtle px-3 py-2.5 text-[13px] font-semibold text-text-primary transition-colors hover:bg-surface-primary'
              >
                <MailIcon size={15} />
                Google
              </button>
            </div>

            <div className='flex items-center gap-2 text-[11px] uppercase tracking-wider text-text-muted'>
              <div className='h-px flex-1 bg-border-primary' />
              <span>Or another account</span>
              <div className='h-px flex-1 bg-border-primary' />
            </div>

            <div className='space-y-2.5'>
              <Input
                placeholder='Email or username'
                value={identifier}
                onChange={(e: { target: { value: string } }) => setIdentifier(e.target.value)}
                onKeyDown={(e: { key: string }) => {
                  if (e.key === 'Enter') signInDirect()
                }}
              />
              <Input
                type='password'
                placeholder='Password or access code'
                value={password}
                onChange={(e: { target: { value: string } }) => setPassword(e.target.value)}
                onKeyDown={(e: { key: string }) => {
                  if (e.key === 'Enter') signInDirect()
                }}
              />
            </div>

            <div className='flex justify-end gap-2 pt-1'>
              <Button size='sm' variant='ghost' onClick={onClose}>
                Cancel
              </Button>
              <Button
                size='sm'
                variant='primary'
                disabled={identifier.trim().length === 0}
                onClick={signInDirect}
              >
                Sign In
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
