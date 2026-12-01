import { createController } from './input.js';

if (window.PureGameHost) {
  const controller = createController({ side: 'right', width: 170, top: '54px' });
  let cancellation = 0;
  window.PlayLinkGameRoom = {
    read() {
      const frame = controller.poll();
      if (frame.cancelled) cancellation++;
      if (!frame.connected && !Object.values(frame.buttons).some(Boolean)) return null;
      const seat = frame.players.find(player => player.connected && player.transport === frame.transport);
      return { id: seat?.id ?? 0, connected: true, cancelSeq: frame.source + '/' + cancellation, buttons: frame.buttons };
    },
    setPlaying: controller.setPlaying,
  };
}
