// The pause map is north-up. Its only redraws are menu opens and viewport resizes.
export function installPauseMap(panel, map, english) {
  const pause = panel.parentElement;
  const card = document.createElement('figure');
  card.className = 'city-route';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', english ? 'Circuit and car position' : '行车环线与车辆位置');
  const caption = document.createElement('figcaption');
  const heading = document.createElement('strong');
  const detail = document.createElement('span');
  heading.textContent = english ? 'Lujiazui circuit' : '陆家嘴环线';
  caption.append(heading, detail);
  card.append(canvas, caption);
  pause.classList.add('city-pause');
  pause.append(card);

  const route = [];
  for (let s = 0; s < map.routeLength; s += 10) route.push(map.sampleRoute(s));
  const xs = route.map(p => p.x), zs = route.map(p => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);

  let waitingForCar = false;
  function draw() {
    if (pause.getAttribute('aria-hidden') !== 'false' || !canvas.clientWidth) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const car = window.__app?.physics.body;
    if (!car && !waitingForCar) {
      waitingForCar = true;
      requestAnimationFrame(() => { waitingForCar = false; draw(); });
    }
    // Keep a free-roaming driver on the map, even several blocks off route.
    const west = Math.min(minX, car?.x ?? minX), east = Math.max(maxX, car?.x ?? maxX);
    const north = Math.min(minZ, car?.z ?? minZ), south = Math.max(maxZ, car?.z ?? maxZ);
    const scale = Math.min((width - 30) / (east - west), (height - 26) / (south - north));
    const x = worldX => width / 2 + (worldX - (west + east) / 2) * scale;
    const y = worldZ => height / 2 + (worldZ - (north + south) / 2) * scale;
    function trace(points, closed = false) {
      ctx.beginPath();
      points.forEach((p, i) => i ? ctx.lineTo(x(p.x), y(p.z)) : ctx.moveTo(x(p.x), y(p.z)));
      if (closed) ctx.closePath();
    }
    ctx.fillStyle = '#143940';
    ctx.fillRect(0, 0, width, height);
    trace(map.river, true);
    ctx.fillStyle = '#235c71';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#56817e';
    for (const road of map.roads) {
      trace(road.points);
      ctx.stroke();
    }
    trace(route, true);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#f1d89a';
    ctx.stroke();
    for (const landmark of map.landmarks) {
      ctx.beginPath();
      ctx.arc(x(landmark.x), y(landmark.z), 2, 0, 2 * Math.PI);
      ctx.fillStyle = '#a3cdd0';
      ctx.fill();
    }
    if (car) {
      ctx.save();
      ctx.translate(x(car.x), y(car.z));
      ctx.rotate(-car.yaw);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5.3, 5);
      ctx.lineTo(0, 3.4);
      ctx.lineTo(-5.3, 5);
      ctx.closePath();
      ctx.fillStyle = '#fff9ed';
      ctx.strokeStyle = '#172323';
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    const nearest = car && map.nearestRoute(car.x, car.z);
    const km = (map.routeLength / 1000).toFixed(2);
    let locationLabel = nearest?.roadName;
    if (nearest && nearest.separation > 22) {
      const metres = Math.round(nearest.separation);
      locationLabel = english ? metres + ' m to circuit' : '距环线 ' + metres + ' m';
    }
    detail.textContent = [locationLabel, km + ' km'].filter(Boolean).join(' · ');
  }
  new MutationObserver(draw).observe(pause, { attributes: true, attributeFilter: ['aria-hidden'] });
  new ResizeObserver(draw).observe(canvas);
  draw();
}
