// The WebView runs offline. Keep finished deliveries on this device.
export function deviceScoreboard({ onAgain, onResume }) {
  const get = id => document.getElementById(id);
  const board = get('board');
  const key = 'starry-nightrider-best-delivery';
  let best = 0;
  let finished = false;
  try { best = Number(localStorage.getItem(key)) || 0; } catch {}
  const close = () => board.classList.add('hidden');
  get('board-again').addEventListener('click', () => {
    close();
    onAgain();
  });
  get('board-back').addEventListener('click', () => finished ? onResume() : close());
  return {
    get open() { return !board.classList.contains('hidden'); },
    close,
    show(mode, score = 0) {
      finished = mode === 'finish';
      if (finished && score > best) {
        best = Math.floor(score);
        try { localStorage.setItem(key, String(best)); } catch {}
      }
      board.classList.remove('hidden');
      board.classList.toggle('finish', finished);
      get('board-title').textContent = finished ? 'Ride complete' : 'Local score';
      get('board-score').textContent = score.toLocaleString();
      get('board-msg').textContent = 'Best delivery on this device: ' + best.toLocaleString();
      get('board-back').textContent = finished ? 'Continue riding' : 'Close';
      get('board-back').focus();
    }
  };
}
