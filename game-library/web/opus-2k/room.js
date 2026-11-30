// The Manager already displays PC connection details outside the game iframe.
export function createRoomView() {
  const panel = document.createElement('aside');
  panel.id = 'opus-room';
  panel.hidden = true;
  const qr = document.createElement('img');
  qr.alt = '扫码加入手机手柄';
  const info = document.createElement('span');
  panel.append(qr, info);
  document.body.appendChild(panel);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./room.css', import.meta.url).href;
  document.head.appendChild(link);
  let last = '';
  return (room, players, playing, seats) => {
    const wifi = room?.wifiController;
    const onTV = !!window.PureGameHost && room?.platform !== 'pc' && !!(room?.url || wifi?.port);
    const labels = players.filter(p => p.connected).map(p => {
      const wifiPad = p.transport === 'wifi';
      const device = (wifiPad ? '无线手柄 ' : '手机手柄 ') + p.id;
      const side = seats.indexOf((wifiPad ? 'wifi:' : 'phone:') + p.id);
      const role = ['主队', '客队'][side] || '候补';
      return role + ' · ' + device + (!playing && p.controllerId ? ' · ' + p.controllerId : '');
    });
    const joinQR = !playing && /^data:image\/png;base64,/.test(room?.qr || '') ? room.qr : '';
    const text = playing ? labels.join(' · ') : [
      room?.url ? '同一 Wi-Fi 下用手机扫码' : '',
      room?.url && !joinQR ? room.url : '',
      wifi?.port ? (wifi.addresses || room.addresses || []).join(' / ') + ' TCP ' + wifi.port : '',
      ...labels
    ].filter(Boolean).join('\n');
    const signature = [onTV, playing, text, joinQR].join('|');
    if (signature === last) return;
    last = signature;
    panel.hidden = !onTV || !text;
    panel.dataset.playing = String(playing);
    qr.hidden = !joinQR;
    if (joinQR) qr.src = joinQR;
    else qr.removeAttribute('src');
    info.textContent = text;
  };
}
