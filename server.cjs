const http = require('http'),
  fs = require('fs'),
  { WebSocketServer } = require('ws')
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0]
  if (url === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('ok')
    return
  }
  const routes = {
    '/index.html': 'text/html; charset=utf-8',
    '/manifest.webmanifest': 'application/manifest+json',
    '/sw.js': 'text/javascript',
    '/icon192.png': 'image/png',
    '/icon512.png': 'image/png',
  }
  const file = url === '/' ? '/index.html' : url
  if (!Object.hasOwn(routes, file)) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type', routes[file])
  res.setHeader('Cache-Control', 'no-cache')
  fs.createReadStream(__dirname + file)
    .on('error', () => res.writeHead(503).end('Run npm run build first'))
    .pipe(res)
})
const rooms = new Map(),
  wss = new WebSocketServer({ server, maxPayload: 65536 })
wss.on('connection', (ws, req) => {
  ws.on('error', () => ws.terminate())
  let code = req.url.slice(1)
  if (!/^[A-Z0-9]{4,10}$/.test(code)) return ws.close(4000, 'Invalid room')
  let host = rooms.get(code)
  if (host?.peer) return ws.close(4001, 'Room full')
  if (!host) {
    rooms.set(code, ws)
    ws.send('host')
  } else {
    host.peer = ws
    ws.peer = host
    ws.send('guest')
    host.send('ready')
  }
  ws.on('message', (d) => {
    if (ws.peer?.readyState === 1) ws.peer.send(d.toString())
  })
  ws.on('close', () => {
    if (rooms.get(code) === (host || ws)) rooms.delete(code)
    ws.peer?.close(4002, 'Opponent left')
  })
})
server.listen(process.env.PORT || 8080, () =>
  console.log('Blade & Bullet • http://localhost:' + server.address().port),
)
