// Relay test: a host gets a code, a pad joins with it, messages flow both ways,
// and each side hears when the other leaves.
const assert = require('assert');
const WebSocket = require('ws');
const { createServer } = require('../server');

const open = url => new Promise((res, rej) => { const ws = new WebSocket(url); ws.once('open', () => res(ws)); ws.once('error', rej); });
const next = ws => new Promise(res => ws.once('message', d => res(JSON.parse(d.toString()))));

(async () => {
  const { server, wss } = createServer();
  await new Promise(r => server.listen(0, r));
  const url = `ws://localhost:${server.address().port}/ws`;

  const host = await open(url);
  host.send(JSON.stringify({ t: 'host' }));
  const room = await next(host);
  assert.strictEqual(room.t, 'room');
  assert.match(room.code, /^[A-Z2-9]{4}$/);

  const bad = await open(url);
  bad.send(JSON.stringify({ t: 'join', code: 'ZZZZ' === room.code ? 'YYYY' : 'ZZZZ' }));
  assert.deepStrictEqual(await next(bad), { t: 'error', reason: 'no-room' });
  bad.close();

  const pad = await open(url);
  const peerOn = next(host);
  pad.send(JSON.stringify({ t: 'join', code: room.code.toLowerCase() }));
  assert.strictEqual((await next(pad)).t, 'joined');
  assert.deepStrictEqual(await peerOn, { t: 'peer', on: true });

  const tiltMsg = next(host);
  pad.send(JSON.stringify({ t: 'o', n: 4.2, e: -1 }));
  assert.deepStrictEqual(await tiltMsg, { t: 'o', n: 4.2, e: -1 });

  const back = next(pad);
  host.send(JSON.stringify({ t: 'buzz' }));
  assert.deepStrictEqual(await back, { t: 'buzz' });

  // a second phone takes over the room
  const pad2 = await open(url);
  const replaced = next(pad);
  const peerAgain = next(host);
  pad2.send(JSON.stringify({ t: 'join', code: room.code }));
  assert.strictEqual((await next(pad2)).t, 'joined');
  assert.deepStrictEqual(await replaced, { t: 'replaced' });
  assert.deepStrictEqual(await peerAgain, { t: 'peer', on: true });

  const peerOff = next(host);
  pad2.close();
  assert.deepStrictEqual(await peerOff, { t: 'peer', on: false });

  const pad3 = await open(url);
  const peer3 = next(host);
  pad3.send(JSON.stringify({ t: 'join', code: room.code }));
  await next(pad3); await peer3;
  const gone = next(pad3);
  host.close();
  assert.deepStrictEqual(await gone, { t: 'host-gone' });
  pad3.close();

  wss.close(); server.close();
  console.log('relay: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });
