import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

export interface MediaStreamFile {
  index: number
  name: string
  ext: '.mp3' | '.mp4'
  size: number
  fullPath: string
}

export interface MediaStreamInfo {
  url: string
  port: number
  directory: string
  files: Array<{ index: number; name: string; ext: '.mp3' | '.mp4'; size: number }>
}

let activeServer: http.Server | null = null
let activeFiles: MediaStreamFile[] = []

function getLanIp(): string {
  const ifaces = os.networkInterfaces()
  for (const entries of Object.values(ifaces)) {
    if (!entries) continue
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        return info.address
      }
    }
  }
  return '127.0.0.1'
}

function scanMediaDirectory(dirPath: string): MediaStreamFile[] {
  const results: MediaStreamFile[] = []
  const queue = [dirPath]

  while (queue.length > 0 && results.length < 500) {
    const current = queue.shift()!
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(current, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name)
      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.')) queue.push(fullPath)
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase()
        if (ext === '.mp3' || ext === '.mp4') {
          try {
            const stat = fs.statSync(fullPath)
            results.push({
              index: results.length,
              name: path.relative(dirPath, fullPath),
              ext,
              size: stat.size,
              fullPath
            })
          } catch {}
        }
      }
    }
  }
  return results
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderRemoteHtml(files: MediaStreamFile[]): string {
  const listItems = files
    .map(
      (f) =>
        `<button class="item" onclick="playMedia(${f.index}, '${f.ext}', '${escapeHtml(f.name).replace(/'/g, "\\'")}')">
          <span class="badge">${f.ext.slice(1).toUpperCase()}</span>
          <span class="name">${escapeHtml(f.name)}</span>
          <span class="size">${(f.size / (1024 * 1024)).toFixed(1)} MB</span>
        </button>`
    )
    .join('')

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>XenithraSend Remote Media Stream</title>
  <style>
    body { margin:0; font-family:-apple-system,BlinkMacSystemFont,sans-serif; background:#090b10; color:#f4f4f5; padding:20px; }
    .wrap { max-width:780px; margin:0 auto; }
    h1 { font-size:20px; margin:0 0 6px; }
    p { font-size:13px; color:#a1a1aa; margin:0 0 18px; }
    #player { width:100%; border-radius:16px; background:#000; margin-bottom:18px; display:none; max-height:420px; }
    #audio { width:100%; margin-bottom:18px; display:none; }
    .list { display:flex; flex-direction:column; gap:8px; }
    .item { display:flex; align-items:center; gap:12px; width:100%; text-align:left; padding:12px 14px; border-radius:14px; border:1px solid rgba(255,255,255,0.12); background:rgba(255,255,255,0.06); color:#fff; cursor:pointer; }
    .item:hover { background:rgba(255,255,255,0.12); }
    .badge { font-size:11px; font-weight:700; padding:3px 8px; border-radius:999px; background:#22c55e22; color:#4ade80; }
    .name { flex:1; font-size:13.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .size { font-size:12px; color:#a1a1aa; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>XenithraSend Remote Media Stream</h1>
    <p id="now">Select an MP3 or MP4 file below to stream directly over LAN.</p>
    <video id="player" controls playsinline></video>
    <audio id="audio" controls></audio>
    <div class="list">${listItems || '<p>No .mp3 or .mp4 files found in this directory.</p>'}</div>
  </div>
  <script>
    function playMedia(idx, ext, name) {
      var v = document.getElementById('player');
      var a = document.getElementById('audio');
      var now = document.getElementById('now');
      var src = '/stream?index=' + idx;
      now.textContent = 'Streaming: ' + name;
      if (ext === '.mp4') {
        a.pause(); a.style.display = 'none';
        v.style.display = 'block'; v.src = src; v.play();
      } else {
        v.pause(); v.style.display = 'none';
        a.style.display = 'block'; a.src = src; a.play();
      }
    }
  </script>
</body>
</html>`
}

export async function startMediaStreamServer(dirPath: string): Promise<MediaStreamInfo> {
  await stopMediaStreamServer()
  activeFiles = scanMediaDirectory(dirPath)

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://localhost')

    if (reqUrl.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(renderRemoteHtml(activeFiles))
      return
    }

    if (reqUrl.pathname === '/stream') {
      const idx = Number(reqUrl.searchParams.get('index'))
      const file = Number.isInteger(idx) ? activeFiles[idx] : undefined
      if (!file || !fs.existsSync(file.fullPath)) {
        res.writeHead(404)
        res.end('File not found')
        return
      }

      const stat = fs.statSync(file.fullPath)
      const mime = file.ext === '.mp4' ? 'video/mp4' : 'audio/mpeg'
      const range = req.headers.range

      if (range) {
        const parts = range.replace(/bytes=/, '').split('-')
        const start = parseInt(parts[0], 10)
        const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1
        if (Number.isNaN(start) || start >= stat.size || end >= stat.size || start > end) {
          res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` })
          res.end()
          return
        }
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': mime
        })
        fs.createReadStream(file.fullPath, { start, end }).pipe(res)
        return
      }

      res.writeHead(200, {
        'Content-Length': stat.size,
        'Content-Type': mime,
        'Accept-Ranges': 'bytes'
      })
      fs.createReadStream(file.fullPath).pipe(res)
      return
    }

    res.writeHead(404)
    res.end('Not found')
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '0.0.0.0', () => resolve())
  })

  activeServer = server
  const addr = server.address()
  const port = typeof addr === 'object' && addr ? addr.port : 49800
  const lanIp = getLanIp()

  return {
    url: `http://${lanIp}:${port}`,
    port,
    directory: dirPath,
    files: activeFiles.map(({ index, name, ext, size }) => ({ index, name, ext, size }))
  }
}

export async function stopMediaStreamServer(): Promise<void> {
  if (!activeServer) return
  const srv = activeServer
  activeServer = null
  activeFiles = []
  await new Promise<void>((resolve) => srv.close(() => resolve()))
}
