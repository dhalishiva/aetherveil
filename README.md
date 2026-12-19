# Aetherveil

[Play The Valley of Fallen Rain](https://aetherveil-rho.vercel.app/)

Sera follows a rising river into the Vaelora Basin. Restore three elemental currents and release the guardian beneath the broken Skywell. Begin at the pass, walk straight through the arch, then follow the rotating compass. Select the matching element and use the six altars, two for each shrine. Count the luminous bands on shrine plinths. A restored shrine doubles as a fast travel point. Use the pause menu to spend shards on damage and health.

## Controls

| Action | Keyboard and mouse | Standard gamepad |
| --- | --- | --- |
| Move and turn | WASD and right drag | Left and right sticks |
| Run | Hold left Shift | Right bumper |
| Jump, then glide | Space, hold while descending | A |
| Climb or swim | Move into a slope or water | Left stick |
| Dodge | Q | B |
| Sword combo or charged strike | Tap or hold then release J or left click | X |
| Cast selected element | F | Y or right trigger |
| Fire, water, lightning | 1, 2, 3 | D-pad up, down, left |
| Lock nearest foe | R | Left bumper |
| Attune, collect or open | E | Left trigger |
| Atlas | M | View |
| Pause, resume | Escape | Menu |

Touch devices show a left stick and right action buttons. Drag the world to look around. The controls menu supports key swaps. On a gamepad the D-pad and A navigate menu buttons. A keyboard or touch may be needed for individual settings. Choose graphics in Settings and return to reload with the selected effects.

Alternate spells to trigger steam, overload and chain lightning. A circle warns where an attack will land. Dodge out of it before the hit. The Colossus changes attack pattern at about half health. The valley stays open after the epilogue.

## Local setup

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. Production uses `npm run build` for type checking and Vite bundling. Use `npm run preview` to inspect the compiled site. Vercel serves `dist` from the main branch. No server, account or environment variables are needed. Use HTTPS or localhost for WebGPU. Add `?gl` to explicitly use WebGL2.

## Architecture

- `main.ts` owns the frame loop, camera, stamina, traversal, day cycle and resolution controller. Three.js 0.187.0 uses WebGPURenderer and TSL.
- `land.ts` samples a deterministic terrain grid. Movement, ground cover and interaction objects use the same triangle interpolation. Playable bounds are 980 by 980 metres.
- `valley.ts`, `detail.ts` and `air.ts` build the landscape, forest LOD cells, weather, water and sky. A rolling 5 by 5 set of grass tiles reuses fixed buffers. `effects.ts` loads the extra WebGPU pipeline on High and Ultra.
- `sera.ts` builds a skinned character from cross sections in bind space. Joint transforms blend movement and respond to terrain, attacks and wind.
- `battle.ts` updates enemies, elements, damage and reusable effects. `quest.ts` owns puzzles, progression, map, menus and versioned localStorage saves. Saves include position, upgrades, defeated enemies, puzzles and rewards. Settings use a separate key. Clearing site data erases progress.
- `input.ts` handles touch and gamepad alongside the keyboard bindings. `audio.ts` synthesizes the score, ambience and effects after an input gesture.

## Testing

A separate playtest save is selected with `?test`. Add `&resume` to load it or `&manual` to show the title screen. In this mode window.inspectGame exposes position, test location jumps, encounter state and lighting controls for repeatable captures. On localhost only, `&simulate` in test mode runs fixed simulation steps without drawing. Normal play uses a different save and real-time rendering.

## Known limitations

This is a playable procedural build. The art is stylised and visibly faceted. Character facial detail, cloth, weapon contact and climbing need more animation work. Climbing follows terrain slopes. Collision covers terrain, trunks and the opening passage, with some intersections possible around scenery. No imported mesh or texture payloads are used. Much of the region is built locally at startup. Grass and level of detail update near the player.

High and Ultra use more expensive effects on WebGPU. WebGL2 reduces water and atmospheric effects and omits the advanced postprocessing pipeline. Global illumination, dedicated light shafts, full fire propagation, cinematic depth of field and physically simulated cloth are absent. Weather and lighting are approximations. The story uses written interludes. Completion time, a 30-minute memory soak, hardware frame targets and physical phone and controller support remain unverified.
