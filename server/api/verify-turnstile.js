/**
 * Cloudflare Turnstile & Anti-Phishing verification endpoint.
 */
const ALLOWED_ORIGINS = new Set([
  'http://localhost',
  'https://localhost',
  'https://altersend.com',
  'https://app.altersend.com',
  'https://xenithrasend.app'
])

function isPhishingOrigin(originHeader) {
  if (!originHeader) return false
  try {
    const u = new URL(originHeader)
    const host = u.hostname.toLowerCase()
    if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.vercel.app')) return false
    if (ALLOWED_ORIGINS.has(u.origin)) return false
    // Flag lookalike typosquatting domains
    if (host.includes('altersend') || host.includes('xenithra')) return true
    return false
  } catch {
    return true
  }
}

export default async function handler(req, res) {
  const origin = req.headers.origin || ''
  if (isPhishingOrigin(origin)) {
    res.status(403).json({ ok: false, blocked: true, reason: 'Phishing / untrusted origin blocked' })
    return
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
  const token = (body.token || '').toString().trim()
  const secret = process.env.CF_TURNSTILE_SECRET_KEY || ''

  if (!secret) {
    res.status(200).json({
      ok: true,
      mode: 'origin-check-only',
      verifiedAt: new Date().toISOString()
    })
    return
  }

  if (!token) {
    res.status(400).json({ ok: false, error: 'Missing Cloudflare Turnstile token' })
    return
  }

  try {
    const form = new URLSearchParams({ secret, response: token })
    const cfRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form
    })
    const cfData = await cfRes.json()
    res.status(cfData.success ? 200 : 403).json({
      ok: Boolean(cfData.success),
      blocked: !cfData.success,
      verifiedAt: new Date().toISOString()
    })
  } catch {
    res.status(502).json({ ok: false, error: 'Could not reach Cloudflare Turnstile' })
  }
}
