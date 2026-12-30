const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { spawn } = require('node:child_process')
const WebSocket = require('ws')

test(
  'Room roles, capacity, bidirectional relay, disconnect and code reuse',
  { timeout: 8000 },
  async (t) => {
    const server = spawn(process.execPath, ['server.cjs'], {
      cwd: __dirname,
      env: { ...process.env, PORT: '0' },
    })
    t.after(() => server.kill())
    const port = (await once(server.stdout, 'data'))[0]
      .toString()
      .trim()
      .split(':')
      .pop()
    function connect(code = 'DUEL') {
      const socket = new WebSocket('ws://127.0.0.1:' + port + '/' + code)
      t.after(() => socket.terminate())
      return socket
    }
    async function read(socket) {
      return (await once(socket, 'message'))[0].toString()
    }
    const a = connect()
    assert.equal(await read(a), 'host')
    const b = connect()
    assert.deepEqual(await Promise.all([read(a), read(b)]), ['ready', 'guest'])
    assert.equal((await once(connect(), 'close'))[0], 4001)
    assert.equal((await once(connect('bad'), 'close'))[0], 4000)
    b.send('input')
    assert.equal(await read(a), 'input')
    a.send('snapshot')
    assert.equal(await read(b), 'snapshot')
    b.close()
    assert.equal((await once(a, 'close'))[0], 4002)
    assert.equal(await read(connect()), 'host')
  },
)
