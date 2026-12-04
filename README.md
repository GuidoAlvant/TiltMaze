# Tilt Maze

A 3D ball-on-a-board game that runs in the browser. Tilt the wooden board to roll the metal ball around, and launch it with a jolt. The plan is to grow this into a maze game you can play across devices, with a phone's motion sensor tilting the playfield.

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
| `Space` (hold, release) | Jolt the board upward to launch the ball |
| Joystick (right) | Tilt with touch or mouse |
| Launch pad (left) | Same as Space |
| Tilt sensor | On a phone, tilt to roll and flick upward to launch. Use **Set level** to recalibrate. |
| `R` | Put the ball back in the middle |

On a phone, play in landscape. The tilt sensor needs the page to be served over HTTPS (GitHub Pages is), and iOS asks for motion permission when you tap **Tilt sensor**.

## Hosting on GitHub Pages

1. Go to **Settings > Pages** in this repository.
2. Under **Build and deployment**, set **Source** to *Deploy from a branch*.
3. Pick the `main` branch and the `/ (root)` folder, then save.

The site is live a minute or two later. Note that Pages on a private repository needs a paid GitHub plan; on a free plan, make the repository public first.
