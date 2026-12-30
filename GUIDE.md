# Blade & Bullet

A browser duel for two fighters on a cedar shrine path. Use a phone or desktop browser with WebGL 2 and hardware acceleration.

## Quick start

After running npm ci and npm run build, open **index.html** in a browser. It includes the game engine, artwork, font and audio. If your phone opens the file in a preview that blocks scripts, open a hosted copy in Safari or Chrome. You can serve the project on your local network using the steps below.

## Best of three

Win two rounds to win the match in any mode. Gold diamonds beside the names mark round wins. The next round starts automatically after the victory line with fresh health, two full revolvers, and empty ultimate meters. A 1–1 tie goes to the final round. Rematch starts at 0–0. Online, the host advances rounds and starts rematches.

The menu loops assets/menu-theme.mp3 (the supplied Alone Samurai in Mountain recording). If autoplay is blocked, tap a menu option to start audio. Sound off mutes the theme, effects, and voices. The theme stops when fighters enter the arena and resumes on return to the menu.

The four files in assets/voices use the supplied performances. Samurai round uses 122 with mild noise reduction. Samurai match uses 116 with the small sound before speech faded out. Cowboy round uses the 08_37_33 take and Cowboy match uses 08_42_11. Deciding rounds play only the match line.

The original GLB rigs use gust.js for moving hair and fighter.js for spring-driven coat, scarf and sleeve movement. Low FX uses fewer hair strips.

## Phone controls

Landscape gives you a wider view. Hold the left joystick to move. Drag to the edge to sprint. Tap the up arrow to jump, hold the down arrow to crouch and tap the double chevron to dash. Tap the weapon to attack. When the ring turns gold after three hits, double-tap the weapon for the ultimate. The Samurai uses a katana and the Cowboy uses a revolver. The pause icon opens the menu.

In local 1v1, each player gets a stick and action buttons. In landscape, Player 2 uses the right half with the stick on the outside. In portrait, Player 2 uses the upper row. Online players each get one full layout. Sharp is the default on phones. It keeps edge smoothing on and uses up to 2.5 million pixels. Tap Sharp to cycle through High FX for extra lighting and Low FX for lower GPU load. Your phone remembers the selection.

## Host a room

Install Node.js 22 or later. Extract the whole ZIP. In the extracted folder, open a terminal and run

```sh
npm ci
npm start
```

Open http://localhost:8080 on the host computer. A second player on the same network opens the host's LAN address on port 8080, for example http://192.168.1.10:8080 if that is the host's address. Use the same room code. The first player chooses a fighter and runs the match simulation. Each online player uses the first player's keys. Keep the host tab active.

For internet play, deploy the folder to a Node.js host with WebSocket support. Use `npm ci` to install and `npm start` to run. The server reads PORT. Use one running instance because room state is held in memory. Both players open the same hosted URL. Static hosting alone runs only the offline modes.

Rooms are intended for friends. Anyone with the code can join an empty seat. There are no accounts, anti-cheat measures, dedicated simulation servers or reconnects. A disconnect closes the room.

## Development

- Edit game.js for simulation and rendering, template.html for the interface and server.cjs for networking.
- Run `npm run build` after edits to regenerate index.html. The build embeds the assets, so you can distribute that file alone.
- Run `npm test` to check combat, best-of-three scoring, the arena and the room protocol.
- Place replacement sounds in assets with the existing filenames and formats. The included audio came from the supplied project files and recordings. Confirm redistribution rights for these sounds before public release.
- Three.js is distributed under the MIT license. See LICENSE-Three.txt.

## Controls

Both players use the same keys on separate devices. Choose Online 1v1 and use the same room code, including when playing over a home network. Move the cursor in the desired direction from your fighter. Hold W to keep traveling on that heading, even after you pass the cursor. Move the mouse to turn and release W to stop. The gold arrow shows your heading. Weapon targeting remains automatic.

| Action | Both players | Shared keyboard P2 fallback | Standard gamepad |
| --- | --- | --- | --- |
| Move | W + mouse | Arrow keys | Stick right / left |
| Reverse | S | Opposite arrow | Stick up / down |
| Attack | Space | J | X |
| Ultimate | Double Space or right click | Double J | Y |
| Quick dash | Shift | L | RB |
| Crouch | A | K | LB |
| Jump | D | Enter | A |
| Sprint | Hold R | Hold O | Press left stick |

For Local 1v1, use two gamepads with identical layouts, or a keyboard and a gamepad. Press a button on each connected controller to activate it. One connected gamepad controls P2 in Local mode. Browsers merge input from physical keyboards on the same computer, so the separate P2 shortcuts allow simultaneous play on a single keyboard.

The ultimate needs three hits. With a full meter, Space waits up to 245 milliseconds for a second tap. Left click has no combat action. The Cowboy automatically aims at the opponent. The ultimate charge completes automatically. Press Escape for the menu. Online play continues while the menu is open. The host can start a rematch with R.

- **Samurai** — Time a slash just before a bullet reaches you. Each slash can split one bullet. Attack in the air for a two-handed downward cut. After three hits, double-tap Space or right-click to charge Thunder Flash Draw. Keep a clear line to your opponent.
- **Cowboy** — Keep your distance. After six rounds, you switch revolvers. After the next six, you need three seconds to reload. With three hits, double-tap Space or right-click for Dual-Wield Fanning Barrage. The volley can overwhelm a parry, but cover can still stop it.
- **Performance** — Click High FX to switch to Low FX before launching a duel. This bypasses the extra screen-space rendering pass. Lowering browser window size also helps on integrated graphics.

## Sound events

The game calls named functions on window and also emits browser CustomEvents with position, direction and event value. Attach your own listener in template.html before the game script, then rebuild.

```js
window.addEventListener('OnBulletSlice', event => {
  const {x,y,z,yaw,value} = event.detail
  console.log('Slice at', x,y,z)
})
```

Hooks include OnBladeSwing, OnBladeHit, OnBulletSlice, OnGunFire, OnGunReload, OnUltimateTrigger and OnBulletHit. The built-in combat audio mixes three supplied recordings. Menu options play assets/sword-slash-4.mp3. Switch sound off for custom-only playback or replace the sound calls inside effect() in game.js.

## Project notes

Samurai.glb and Cowboy.glb are skinned assets with 18 joints apiece. The offline page embeds both assets and loads them through GLTFLoader. rigs.js connects the skeletons to the runtime IK and motion system. The facial meshes and part of the upper garment topology use MakeHuman data. Custom costumes and weapons are fitted to the game rig. Movement uses animation math, not motion capture. The title illustration is separate from the live game.

### Model credits and source

MakeHuman Team, © MakeHuman.org 2001–2015, and Manuel Bastioni, 2014. Adapted from makehuman-data 0.0.2 (https://www.npmjs.com/package/makehuman-data/v/0.0.2). The model source includes AGPL 3 notices. See LICENSE-MakeHuman.txt. The author directory contains the offline fitting, rigging and export code. The original mesh and skin resources are available in the package above. Keep this project and model source together when sharing. The menu renders a Three.js shrine (entrance.js) against forest.jpg, with the original fighter art (assets/duelists.png framed by actors.html) and a transparent vector logo (title-art.svg). UI lettering is an original approximation called Shrine Cut, generated by author/type.py with fontTools. The legacy Cinzel font remains available in the assets folder under the SIL Open Font License.

To regenerate both GLBs from the project directory after npm ci, run

```sh
npm install --no-save --package-lock=false pngjs@7 makehuman-data@0.0.2
node author/run.cjs
npm run build
```

The normal build uses the finished GLBs and does not need those extra dependencies.

## Shrine compound

The torii courtyard connects the three playable areas without a loading screen. Steer up the central stairs, left toward the tatami house or right toward the bridge. Press **T** for the classic opponent-relative controls. D approaches, A retreats, W and S strafe, Q crouches and E jumps. T switches back. In local play this also switches P2 arrows between map and opponent-relative movement.

Jump with D or Enter to take a lantern cap or railing. The shoji partitions are passable. The house uses a cutaway view. The torii and lanterns stay in place, with soft stippling where they overlap a fighter. The pond is scenery outside the walkable deck. The bridge arch and raised stonework can intercept low shots.

The shared floor and navigation cells live in terrain.js. The scene, cutaway and reflected camera are in world.js. Impacts remain until the next round, with a rolling budget of 4,096 individual decal marks. The OnFootstep event uses detail.kind for stone, wood or tatami and detail.value for the fighter index. Its synthesized audio honors the Sound switch. Run npm test to exercise combat, room networking and compound traversal.

### Menu and golden lightning
- portraits.js animates the lossless original portraits on shallow meshes with separate breathing, sleeve, scarf, hair and coat weights. Reduced Motion holds the portrait and garden poses still.
- ornaments.cjs builds the engraved menu plates and emblems as inline SVG backgrounds. Run npm run build after changing artwork or source.
- thunder.js listens to the Samurai's charge, dash path and blade contact. The light, ribbon geometry and sparks are cosmetic. Low FX reduces branch count.
