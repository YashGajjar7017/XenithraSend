import crypto from 'node:crypto'
import { WebSocketServer } from 'ws'
import DHT from 'hyperdht'
import { relay } from '@hyperswarm/dht-relay'
import Stream from '@hyperswarm/dht-relay/ws'
import b4a from 'b4a'

const PORT = Number(process.env.RELAY_PORT || 49737)
const PUBLIC_HOST = process.env.RELAY_HOST || '127.0.0.1'
const SIGNING_SECRET = process.env.RELAY_SIGNING_SECRET || ''
const MAX_CONN_PER_IP = Number(process.env.MAX_CONN_PER_IP || 20)

const activeByIp = new Map()

function verifyOptionalToken(urlStr) {
  if (!SIGNING_SECRET) return true
  try {
    const url = new URL(urlStr || '/', 'http://localhost')
    const token = url.searchParams.get('token') || ''
    const [payloadB64, sigHex] = token.split('.')
    if (!payloadB64 || !sigHex) return false
    const expected = crypto.createHmac('sha256', SIGNING_SECRET).update(payloadB64).digest('hex')
    const a = Buffer.from(sigHex, 'utf8')
    const b = Buffer.from(expected, 'utf8')
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  } catch {
    return false
  }
}

const dht = new DHT()
await dht.ready()

const pubkeyHex = b4a.toString(dht.defaultKeyPair.publicKey, 'hex')

const wss = new WebSocketServer({ port: PORT })
wss.on('connection', (socket, req) => {
  const ip = req.socket?.remoteAddress || 'unknown'
  const count = activeByIp.get(ip) || 0

  if (count >= MAX_CONN_PER_IP) {
    socket.close(1008, 'Rate limit exceeded')
    return
  }

  if (!verifyOptionalToken(req.url)) {
    socket.close(1008, 'Invalid relay token')
    return
  }

  activeByIp.set(ip, count + 1)
  socket.on('close', () => {
    const next = (activeByIp.get(ip) || 1) - 1
    if (next <= 0) activeByIp.delete(ip)
    else activeByIp.set(ip, next)
  })

  relay(dht, new Stream(false, socket))
})

console.log('====================================================')
console.log(' XenithraSend Self-Hosted Relay Server Running')
console.log('====================================================')
console.log(` Listening WS/DHT Port : ${PORT}`)
console.log(` Token Verification    : ${SIGNING_SECRET ? 'HMAC-SHA256 Enforced' : 'Open (No Secret)'}`)
console.log(` Rate Limit / IP       : ${MAX_CONN_PER_IP} concurrent sockets`)
console.log(` Relay Public Key      : ${pubkeyHex}`)
console.log(` Settings -> Relay Code: relay:${pubkeyHex}@${PUBLIC_HOST}:${PORT}`)
console.log('====================================================')
