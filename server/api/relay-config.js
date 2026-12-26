export default function handler(_req, res) {
  const host = process.env.RELAY_HOST || ''
  const port = process.env.RELAY_PORT || '49737'
  const pubkeyHex = process.env.RELAY_PUBKEY_HEX || ''
  const wsUrl = process.env.RELAY_WS_URL || ''

  const relayCode =
    host && pubkeyHex ? `relay:${pubkeyHex}@${host}:${port}` : host ? `${host}:${port}` : null

  res.status(200).json({
    service: 'XenithraSend Relay Directory',
    unlimited: true,
    relays: host
      ? [
          {
            host,
            port: Number(port),
            pubkeyHex: pubkeyHex || null,
            relayCode
          }
        ]
      : [],
    webRelays: wsUrl ? [wsUrl] : []
  })
}
