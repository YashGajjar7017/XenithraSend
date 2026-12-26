# XenithraSend Server (`server/`)

Self-hosted relay directory & WebSocket/DHT relay server for **XenithraSend** (unlimited size, no 1 GB limit).

## 1. Deploy HTTP Discovery / Config API to Vercel

Vercel serverless functions host the HTTP endpoints (`/api/health` and `/api/relay-config`):

```sh
cd server
npx vercel
```

Set these Environment Variables in your Vercel project dashboard:
- `RELAY_HOST`: Your relay node's public IP or domain
- `RELAY_PORT`: `49737` (default)
- `RELAY_PUBKEY_HEX`: The 64-char hex public key printed by `relay-node.mjs`
- `RELAY_WS_URL`: Optional `wss://...` URL for the browser receiver

## 2. Run the Persistent Relay Node (VPS / Railway / Fly.io / Docker)

> Note: Vercel serverless functions are stateless HTTP and cannot hold persistent UDP/WebSocket P2P sockets. Run `relay-node.mjs` on any Node.js VPS or container:

```sh
cd server
npm install
RELAY_HOST=your.server.ip RELAY_PORT=49737 npm run start:relay
```

Copy the printed `relay:<pubkey>@<host>:<port>` (or enter the **IP**, **Port**, and **Public Key** separately) into **XenithraSend → Settings → Relay → Self-hosted relay**.
