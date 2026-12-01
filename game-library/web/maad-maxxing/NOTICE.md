# MAAD MAXXING

A solo desert driving game by Andrew Blumson. The game files in this directory come from the author's [published browser build](https://maad-maxxing.vercel.app/). The entry bundle in that build was `assets/index-BxE7969Q.js` with SHA-256 `8be2d5b0a8225b8973df12595ea30ed0dc56d7c27533b416a70fb04660c6b28e`. [Author’s game page](https://andrewblumson.com/games/maad-maxxing) · [Author on GitHub](https://github.com/AndrewBlumson)

A public original source repository and a redistribution license for the game or its audio could not be confirmed. These files retain their original rights. The PlayLink project license applies to the PlayLink integration. The bundled Three.js r187 code and examples use the [MIT license](THREE-LICENSE.txt). The audio manifest identifies ElevenLabs as the source of the generated sounds.

The PlayLink port uses local paths for module preloads, audio, the effects worker and artwork. Startup compiles the original rendering passes and measures three frames to seed adaptive resolution. It skips the repeated post-processing benchmarks used in the public build. Software WebGPU adapters use the original simpler terrain and vehicle materials, smaller shadows, and direct rendering without cinematic post-processing. Hardware adapters keep the original effects. The Android TV entry checks for a WebGPU adapter. Hardware and browser support for WebGPU are required. On desktop, serve the game over HTTPS or localhost.

## Controls

| Input | Controls |
| --- | --- |
| PlayLink Wi-Fi or paired phone | START starts, pauses and resumes. Left/right steer. Up or B boosts. A slams. X changes the camera. Y restarts. The D-pad changes options while paused. |
| Browser gamepad | Left stick or D-pad steers. A or X slams. A starts. LB, RB or RT boosts. Y restarts. Start pauses and resumes. |
| Keyboard | Enter starts or restarts. Arrow keys or A/D steer. Up, W or Shift boosts. Space slams. C changes the camera. Escape or P pauses and resumes. R restarts. |

In a running game, losing the PlayLink controller session pauses the chase and releases the held inputs. Release any held button and press START after reconnecting.

## Verification

Chromium with a software WebGPU adapter loaded the local build in a Manager-style iframe. Sending controller state through the desktop host started the chase, held steering and boost, triggered a slam, released the controls, paused, resumed, and paused on disconnect. The game reached frame 54 without a failed module or reported JavaScript error. A separate browser check exercised the Android entry's WebGPU compatibility message and tested phone input mapping against a simulated room. The thumbnail is a frame read directly from the game’s WebGPU canvas during a desert chase. Physical TV and phone testing is pending.
