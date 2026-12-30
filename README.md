<div align="center">

<img src="title-art.svg" width="300" alt="Blade & Bullet">

# Blade & Bullet

**Blade ⚔️ &amp; Bullet 🔫 — Slice bullets or fan your revolvers in a 1v1 duel to the death!**

[Play in your browser](https://blade-bullet-sakib.aka-rui-2847.chatgpt.site) · [Install on mobile](#install-on-mobile) · [Run locally](#run-locally) · [Developer guide](GUIDE.md)

![Blade and Bullet title screen with Samurai, Cowboy, and shrine](docs/menu.jpg)

</div>

## One blade. Twelve rounds.

The Cowboy has two six-shooters. The Samurai has a split second to cut a bullet out of the air. Empty both revolvers and the Cowboy has three seconds to find cover before reloading. Land three hits to unlock a finishing move.

Win two rounds to take the match. A tie after two rounds triggers a final duel. Health, ammunition, and ultimate charge reset between rounds.

| Opening standoff | Thunder Flash Draw |
| --- | --- |
| ![Round one on the cedar path](docs/arena.jpg) | ![Golden lightning follows a sword strike](docs/thunder.jpg) |

## Play

| Mode | Players | Connection |
| --- | --- | --- |
| Player vs AI | Choose either fighter against the computer | Works offline after installation |
| Local 1v1 | Two people on one keyboard or touchscreen | Works offline after installation |
| Online 1v1 | Two devices with a shared room code | Both players need the same live server |

For an online duel, open the **same game URL** on both devices. Choose **Online 1v1**, enter a shared code of 4–10 letters or numbers, and select **Start Duel**. The first player hosts the match and picks a fighter. Keep the host tab active. Use a fresh code and share it only with your opponent.

## Install on mobile

1. Open the [live game](https://blade-bullet-sakib.aka-rui-2847.chatgpt.site) over Wi-Fi or mobile data.
2. On Android, use the Chrome menu to install the app or add it to your home screen. On iPhone, use Safari → Share → Add to Home Screen.
3. Launch the home-screen icon while connected. Wait for **Offline ready** before disconnecting. If the phone clears browser storage, repeat this step.

Rotate your phone to landscape for two-player touch controls. Use **Low FX** if the game stutters. A WebGL 2 browser is required.

## Controls

| Action | Player 1 or online | Local player 2 |
| --- | --- | --- |
| Move | Hold W and steer with mouse | Arrow keys |
| Attack | Space | J |
| Ultimate | Double Space or right-click | Double J |
| Jump | D | Enter |
| Crouch | A | K |
| Dash | Shift | L |
| Sprint | R | O |

On mobile, drag the joystick and tap the weapon icon to attack. Double-tap it with a full meter to trigger the ultimate. See the [full guide](GUIDE.md) for alternate controls, combat timing, and audio hooks.

## Run locally

Use Node.js 22 or 24 and npm. From the repository root, run

```sh
npm ci
npm run build
npm test
npm start
```

Open [localhost:8080](http://localhost:8080). The build bundles the models, textures, sounds, and game logic into a portable `index.html`. The server provides the online relay and serves the installation files. Use HTTPS or localhost for service-worker support.

## Architecture

| Module | Responsibility |
| --- | --- |
| `engine.js`, `terrain.js` | Combat simulation, round scoring, collisions and navigation |
| `fighter.js`, `rigs.js`, `gust.js` | Skinned glTF fighters, limb IK, hair and garment motion |
| `world.js`, `post.js`, `thunder.js` | Three.js arena, lighting, reflections and effects |
| `game.js`, `touch.js` | Input, HUD, Web Audio and match state |
| `server.cjs` | Node.js HTTP server and WebSocket room relay |
| `sw.js`, `manifest.webmanifest` | Installation and offline caching |

The linked demo uses a separate cloud relay. This repository targets Render with a single Node process. Rooms live in memory and disappear on restart. The host simulates combat, so use it for friendly matches. There is no ranked matchmaking or anti-cheat.

## Deploy on Render

Use the included [Blueprint](render.yaml) or create a Node web service with `npm ci && npm run build` and `npm start`. Keep one instance and expose the root URL. The process uses Render’s PORT and serves a lightweight `/healthz` check.

## Credits

Created by **[Tanvir Hasan Sakib](https://github.com/akarui-sakib)**, including the Samurai voice performances. Cowboy dialogue was produced with ElevenLabs. See [model sources, audio notes and third-party licenses](GUIDE.md) before redistributing assets. Bundled third-party materials retain their own terms.
