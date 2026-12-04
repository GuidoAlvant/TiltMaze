# Tilt Maze

A 3D ball-in-a-maze game that runs in the browser. Tilt the wooden board to roll the metal ball from the start ring through the maze into the brass goal, without dropping it in a hole. The plan is to grow this into a maze game you can play across devices, with a phone's motion sensor tilting the playfield.

The whole game is a single file, `index.html`, using [three.js](https://threejs.org/) from a CDN. There is no build step.

## Play

Once GitHub Pages is on, the game is served at `https://guidoalvant.github.io/TiltMaze/`.

To run it locally, open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Controls

| Input | What it does |
| --- | --- |
| `W` `A` `S` `D` / arrow keys | Tilt the board down toward north, west, south or east |
| `Space` (hold, release) | Jolt the board so the ball hops against the glass lid; a well-timed hop can clear a hole |
| Joystick (right) | Tilt with touch or mouse |
| Hop pad (left) | Same as Space |
| Tilt sensor | On a phone, tilt to roll and flick upward to hop. Use **Set level** to recalibrate. |
| `R` / Restart | Restart the level |
| Levels | Pick a level and see your best times |

On a phone, play in landscape. The tilt sensor needs the page to be served over HTTPS (GitHub Pages is), and iOS asks for motion permission when you tap **Tilt sensor**.

### Full screen and landscape on a phone

- **Android** (Chrome, Samsung Internet, Firefox): the first tap in the game goes full screen and locks the screen to landscape. The **Full screen** button toggles it.
- **iPhone**: Safari can't hide its bars for a web page, so tap Share, then **Add to Home Screen**. The home-screen icon opens the game without the address bar. The **Full screen** button shows this tip.
- **Any phone**: if the screen turns to portrait (rotation lock on, or it flips while you tilt), the game turns itself back to landscape, and the joystick and tilt sensor follow.

`manifest.webmanifest` and the icons in `icons/` make the game installable.

## Play with your phone as the controller

Open the game on a big screen, click **Play with phone**, and scan the QR code with your phone. The phone becomes the board: tilt it to roll the ball, flick it upward (or hold and release the button) to hop.

The phone and the screen talk through a small relay server in `server.js` (Node, one dependency). GitHub Pages only serves static files, so the phone pairing needs that server running somewhere:

```sh
npm install
npm start          # game and relay on http://localhost:8080
npm test           # relay tests
```

### Hosting the relay on Render (free)

`render.yaml` describes the server for Render. Click [Deploy to Render](https://render.com/deploy?repo=https://github.com/GuidoAlvant/TiltMaze), sign in with GitHub and press **Deploy Blueprint**. The server comes up at `https://tiltmaze-relay.onrender.com`. That address serves the whole game too, so it works with a phone straight away, and the GitHub Pages copy uses it as its relay (the `relay` meta tag in `index.html` and `pad.html`). If Render gives the service a different address, change those two meta tags to match.

On the free plan the server sleeps after 15 minutes without visitors and takes up to a minute to wake. The pairing panel waits and says so.

Phones only share tilt with https pages, so the phone needs an https address that reaches the server, for example `cloudflared tunnel --url http://localhost:8080`. To keep the game on GitHub Pages and run only the relay elsewhere, set `<meta name="relay" content="wss://your-relay/ws">` in `index.html` and `pad.html`. See [docs/phone-controller.md](docs/phone-controller.md) for the design.

## Levels

There are four levels: Warm-up, First holes, Switchbacks and Labyrinth. Each maze is generated from a fixed seed in the `LEVELS` list in `index.html`, so it is the same every time. Change `cols`, `rows`, `seed`, `loops` (extra openings), `holes` (holes in dead ends) or `traps` (holes on the outer corner of turns) to make new ones.

Walls block the ball, and a glass lid keeps it on the board. A ball that drops into a hole goes back to the start. Rolling into the goal shows your time, your best time (kept in the browser) and how many times you fell.

## Hosting on GitHub Pages

1. Go to **Settings > Pages** in this repository.
2. Under **Build and deployment**, set **Source** to *Deploy from a branch*.
3. Pick the `main` branch and the `/ (root)` folder, then save.

The site is live a minute or two later. Note that Pages on a private repository needs a paid GitHub plan; on a free plan, make the repository public first.
