import { createController } from './input.js';

// The desktop entry displays connection details in the manager's toolbar.
if (window.PureGameHost) {
  const controller = createController({ side: 'right', width: 165, top: 'calc(2.5vh + 54px)' });
  // Keep pairing available before the first playable frame (even if WebGL
  // startup fails). Once started, only the game loop consumes snapshots.
  let startup = setInterval(() => controller.poll(), 1000);
  window.PureTVGameRoom = {
    poll() {
      if (startup) {
        clearInterval(startup);
        startup = 0;
      }
      return controller.poll();
    },
    setPlaying: controller.setPlaying,
  };
}
