# Phone as a tilt controller: design

The game runs on a big screen (desktop, laptop, TV browser). A phone becomes the board: tilting the phone tilts the maze on the screen, flicking it upward launches the ball.

## How pairing works

1. On the game screen the player clicks **Play with phone**. The screen opens a WebSocket to the server and asks for a room. The server answers with a 4-character code (letters and digits without I, O, 0 and 1, so it is easy to read off a TV).
2. The screen shows the code, a QR code and the address `https://<host>/pad.html?room=CODE`.
3. The player scans the QR code (or opens `pad.html` and types the code). The phone page asks for motion access when the player taps **Connect** (iOS only allows that prompt from a tap), then joins the room.
4. The server tells the screen a phone joined. The pairing panel closes and the board follows the phone.

A room holds one screen and one phone. A new phone joining the same code replaces the old one, so a phone that reloads simply reconnects. When the screen closes, the room is gone and the phone is sent back to the code entry.

## Transport: WebSocket relay first, WebRTC later

| | WebSocket relay (built) | WebRTC data channel |
|---|---|---|
| Works behind any Wi-Fi / mobile network | Yes | Needs STUN, sometimes TURN |
| Latency | One round trip to the server, about 10 to 60 ms in the same region | Direct on the same Wi-Fi, a few ms |
| Moving parts | One small Node server | Signalling server plus ICE plus fallback |

The relay is enough for a prototype: tilt input is forgiving and the game already smooths the board's motion. If latency shows up as a problem in play tests, the same WebSocket can carry WebRTC signalling and the tilt stream can move to an unordered, no-retransmit data channel, falling back to the relay when a direct connection fails.

## Messages

Everything is small JSON text. Before pairing the server reads the message; after pairing it forwards text untouched to the other side.

| From | Message | Meaning |
|---|---|---|
| screen | `{t:'host'}` | Make me a room |
| server | `{t:'room', code}` | Your room code |
| phone | `{t:'join', code}` | Join that room |
| server | `{t:'joined'}` / `{t:'error', reason:'no-room'}` | To the phone |
| server | `{t:'peer', on}` | To the screen: a phone joined or left |
| server | `{t:'replaced'}` / `{t:'host-gone'}` | To the phone: another phone took over / the screen closed |
| phone | `{t:'o', n, e}` | Tilt in degrees, already levelled. Positive n = north edge down, positive e = east edge down |
| phone | `{t:'launch', s}` | Hop with strength 0 to 1 (flick or hold-and-release button) |
| phone | `{t:'reset'}` | Restart the level |

The phone sends tilt at up to 40 updates per second while it moves and at least every 250 ms while it is still. That is under 1.5 KB/s.

## Where the logic lives

- **Phone** does the sensor work: maps device axes to the screen's north and east for any phone orientation (same code as the game's built-in tilt sensor), applies **Set level**, detects the upward flick, keeps the screen awake and vibrates on launch.
- **Screen** treats the phone as one more input next to keys, joystick and the built-in tilt sensor. Keys and joystick still win while used. The existing slew-rate limit smooths network jitter. If no tilt arrives for 600 ms the board eases back to level instead of freezing tilted.
- **Server** (`server.js`) serves `index.html` and `pad.html` and relays. It pings every 15 seconds and drops sockets that stopped answering.

## Hosting requirement: https

Phones only give tilt data to secure (https) pages. Locally, `npm start` on a laptop is fine for the screen, but the phone needs an https address that reaches the server, for example:

- a tunnel such as `cloudflared tunnel --url http://localhost:8080`, or
- a small always-on host with https (Render, Fly.io, Railway or similar). The server is a single Node process with one dependency (`ws`).

The game pages can also be static (for example on GitHub Pages, which is https) with only the relay hosted elsewhere: set `<meta name="relay" content="wss://your-relay/ws">` in both pages, or add `?relay=wss://...` to the address. The QR code carries the relay address to the phone.

On GitHub Pages without a relay address set, the pairing panel says that phone pairing needs the relay instead of failing silently.

The pairing panel warns when the screen is opened on localhost or plain http.

## Not done yet

- Hosting: pick a host and deploy.
- WebRTC direct channel (see above), only if play tests show lag.
- Several phones per room (multiplayer, or a second phone as a launch button).
- Screen reconnect keeping the same code (today a dropped screen gets a new code).
