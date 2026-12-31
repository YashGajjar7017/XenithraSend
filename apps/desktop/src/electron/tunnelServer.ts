import http from 'node:http'
import os from 'node:os'
import { spawn, type ChildProcess } from 'node:child_process'

export interface OutboundTunnelInfo {
  active: boolean
  localUrl: string
  publicUrl: string
  githubUser: string
  vercelRegistered: boolean
  mode: 'cloudflared' | 'vercel-bridge' | 'lan-outbound'
}

let tunnelHttp: http.Server | null = null
let cloudflaredProc: ChildProcess | null = null

function getLanIp(): string {
  const ifaces = os.networkInterfaces()
  for (const entries of Object.values(ifaces)) {
    if (!entries) continue
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) return info.address
    }
  }
  return '127.0.0.1'
}

function tryCloudflaredTunnel(localUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const proc = spawn('cloudflared', ['tunnel', '--url', localUrl, '--no-autoupdate'], {
        stdio: ['ignore', 'pipe', 'pipe']
      })
      cloudflaredProc = proc
      const timeout = setTimeout(() => resolve(null), 5500)
      const onData = (chunk: Buffer) => {
        const text = chunk.toString()
        const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i)
        if (match) {
          clearTimeout(timeout)
          resolve(match[0])
        }
      }
      proc.stdout?.on('data', onData)
      proc.stderr?.on('data', onData)
      proc.once('error', () => {
        clearTimeout(timeout)
        cloudflaredProc = null
        resolve(null)
      })
    } catch {
      resolve(null)
    }
  })
}

export async function startOutboundTunnel(opts: {
  githubUser: string
  vercelUrl?: string
}): Promise<OutboundTunnelInfo> {
  if (!opts.githubUser || opts.githubUser.trim().length === 0) {
    throw new Error('GitHub authorization is required before starting the outbound tunnel')
  }

  await stopOutboundTunnel()

  const server = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        service: 'XenithraSend Outbound Node',
        githubUser: opts.githubUser,
        status: 'online',
        unlimited: true
      })
    )
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '0.0.0.0', () => resolve())
  })

  tunnelHttp = server
  const addr = server.address()
  const port = typeof addr === 'object' && addr ? addr.port : 49850
  const localUrl = `http://${getLanIp()}:${port}`

  const cfPublicUrl = await tryCloudflaredTunnel(`http://127.0.0.1:${port}`)
  let vercelRegistered = false

  if (opts.vercelUrl && opts.vercelUrl.startsWith('https://')) {
    try {
      const reg = await fetch(`${opts.vercelUrl.replace(/\/$/, '')}/api/tunnel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          githubUser: opts.githubUser,
          targetUrl: cfPublicUrl || localUrl
        })
      })
      vercelRegistered = reg.ok
    } catch {
      vercelRegistered = false
    }
  }

  return {
    active: true,
    localUrl,
    publicUrl: cfPublicUrl || localUrl,
    githubUser: opts.githubUser,
    vercelRegistered,
    mode: cfPublicUrl ? 'cloudflared' : vercelRegistered ? 'vercel-bridge' : 'lan-outbound'
  }
}

export async function stopOutboundTunnel(): Promise<void> {
  if (cloudflaredProc) {
    cloudflaredProc.kill()
    cloudflaredProc = null
  }
  if (tunnelHttp) {
    const srv = tunnelHttp
    tunnelHttp = null
    await new Promise<void>((resolve) => srv.close(() => resolve()))
  }
}
