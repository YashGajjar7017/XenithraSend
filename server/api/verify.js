import crypto from 'node:crypto'

/**
 * Verifies an HMAC-SHA256 signed relay access token issued by your self-hosted server.
 */
export default function handler(req, res) {
  const secret = process.env.RELAY_SIGNING_SECRET || ''
  const token = (req.query?.token || req.headers['x-relay-token'] || '').toString().trim()

  if (!token) {
    res.status(400).json({ valid: false, error: 'Missing token' })
    return
  }

  if (!secret) {
    res.status(200).json({
      valid: true,
      mode: 'open-self-hosted',
      unlimited: true,
      checkedAt: new Date().toISOString()
    })
    return
  }

  const [payloadB64, sigHex] = token.split('.')
  if (!payloadB64 || !sigHex) {
    res.status(401).json({ valid: false, error: 'Malformed token' })
    return
  }

  const expected = crypto.createHmac('sha256', secret).update(payloadB64).digest('hex')
  const a = Buffer.from(sigHex, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b)

  res.status(valid ? 200 : 401).json({
    valid,
    unlimited: valid,
    checkedAt: new Date().toISOString()
  })
}
