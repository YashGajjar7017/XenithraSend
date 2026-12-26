import { WebSocketServer } from 'ws'
import DHT from 'hyperdht'
import { relay } from '@hyperswarm/dht-relay'
import Stream from '@hyperswarm/dht-relay/ws'
import b4a from 'b4a'

const PORT = Number(process.env.RELAY_PORT || 49737)
const PUBLIC_HOST = process.env.RELAY_HOST || '127.0.0.1'

const dht = new DHT()
await dht.ready()

const pubkeyHex = b4a.toString(dht.defaultKeyPair.publicKey, 'hex')

const wss = new WebSocketServer({ port: PORT })
wss.on('connection', (socket) => {
  relay(dht, new Stream(false, socket))
})

console.log('====================================================')
console.log(' XenithraSend Self-Hosted Relay Server Running')
console.log('====================================================')
console.log(` Listening WS/DHT Port : ${PORT}`)
console.log(` Relay Public Key      : ${pubkeyHex}`)
console.log(` Settings -> Relay Code: relay:${pubkeyHex}@${PUBLIC_HOST}:${PORT}`)
console.log('====================================================')
