const tunnels = new Map()

/**
 * Registers or resolves an outbound device tunnel for file/media sharing.
 * Requires GitHub user verification metadata.
 */
export default async function handler(req, res) {
  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    const { githubUser, targetUrl, mode } = body

    if (!githubUser || !targetUrl) {
      res.status(400).json({ ok: false, error: 'githubUser and targetUrl are required' })
      return
    }

    const id = Math.random().toString(36).slice(2, 10)
    const entry = {
      id,
      githubUser,
      targetUrl,
      mode: mode || 'file-and-media',
      createdAt: new Date().toISOString()
    }
    tunnels.set(id, entry)
    res.status(200).json({ ok: true, tunnel: entry })
    return
  }

  const id = (req.query?.id || '').toString()
  if (id && tunnels.has(id)) {
    res.status(200).json({ ok: true, tunnel: tunnels.get(id) })
    return
  }

  res.status(200).json({
    ok: true,
    activeTunnels: tunnels.size,
    hint: 'POST { githubUser, targetUrl } to register an outbound tunnel'
  })
}
