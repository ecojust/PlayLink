// Street plates on the right shoulder of the circuit. Both printed faces use
// the same atlas. A driver approaching from either direction sees upright text.
const latinNames = {
  '花园石桥路': 'HUAYUAN SHIQIAO RD.', '东泰路': 'DONGTAI RD.',
  '世纪大道': 'CENTURY AVE.', '陆家嘴环路': 'LUJIAZUI RING RD.',
  '陆家嘴东路': 'E. LUJIAZUI RD.', '陆家嘴环岛': 'LUJIAZUI ROUNDABOUT',
  '丰和路': 'FENGHE RD.', '滨江大道': 'BINJIANG AVE.',
  '陆家嘴西路': 'W. LUJIAZUI RD.', '富城路': 'FUCHENG RD.',
};

function signSites(map) {
  const byId = new Map(map.roads.map(road => [road.id, road]));
  const sites = [];
  let previous = '', since = 0;
  for (let d = 0; d < map.routeLength; d += 8) {
    const p = map.sampleRoute(d);
    if (p.roadName !== previous) {
      previous = p.roadName;
      since = 0;
    }
    since += 8;
    if (!latinNames[p.roadName] || since !== 32 && (since - 32) % 280 !== 0) continue;
    const width = byId.get(p.roadId)?.width;
    if (!width) continue;
    const right = {x: -p.dz, z: p.dx};
    const margin = width / 2 + 1.5;
    const x = p.x + right.x * margin, z = p.z + right.z * margin;
    if (map.isWater(x, z) || sites.some(site => Math.hypot(site.x - x, site.z - z) < 18)) continue;
    sites.push({x, z, right, name: p.roadName});
  }
  return sites;
}

function atlas(THREE, names) {
  const canvas = document.createElement('canvas');
  const row = 96, col = 384, cols = 2;
  canvas.width = col * cols;
  canvas.height = row * Math.ceil(names.length / cols);
  const pen = canvas.getContext('2d');
  names.forEach((name, i) => {
    const x = i % cols * col, y = Math.floor(i / cols) * row;
    pen.fillStyle = '#165576';
    pen.fillRect(x, y, col, row);
    pen.strokeStyle = '#e1ece6';
    pen.lineWidth = 2;
    pen.strokeRect(x + 6, y + 6, col - 12, row - 12);
    pen.fillStyle = '#fffcec';
    pen.textAlign = 'center';
    pen.font = 'bold 42px "Noto Sans CJK SC","Microsoft YaHei",sans-serif';
    pen.fillText(name, x + col / 2, y + 54, col - 25);
    pen.font = 'bold 19px Arial,sans-serif';
    pen.fillText(latinNames[name], x + col / 2, y + 80, col - 22);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return {texture, rect(i) {
    const x = i % cols * col, y = Math.floor(i / cols) * row;
    return [(x+2)/canvas.width, 1-(y+row-2)/canvas.height, (x+col-2)/canvas.width, 1-(y+2)/canvas.height];
  }};
}

export function createRoadSigns(THREE, map) {
  const group = new THREE.Group();
  group.name = 'Street name plates';
  const sites = signSites(map);
  if (!sites.length) return group;
  const names = [...new Set(sites.map(s => s.name))];
  const print = atlas(THREE, names);
  const vertices = [], uvs = [];
  const posts = new THREE.InstancedMesh(
    new THREE.BoxGeometry(.12, 3.8, .12),
    new THREE.MeshStandardMaterial({ color: 0x84969a, roughness: .64 }),
    sites.length
  );
  sites.forEach((site, index) => {
    const {x, z, right, name} = site;
    posts.setMatrixAt(index, new THREE.Matrix4().makeTranslation(x, 1.90, z));
    const [u0,v0,u1,v1] = print.rect(names.indexOf(name));
    for (const side of [1, -1]) {
      const corner = (w, y) => [x + w * right.x * side - right.z * side * .075, y,
                                z + w * right.z * side + right.x * side * .075];
      const a = corner(-1.65, 3.15), b = corner(1.65, 3.15);
      const c = corner(1.65, 3.98), d = corner(-1.65, 3.98);
      vertices.push(...a,...b,...c,...a,...c,...d);
      uvs.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  const plates = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: print.texture, roughness: .7, emissive: 0xffffff, emissiveMap: print.texture,
    emissiveIntensity: .15
  }));
  group.add(posts, plates);
  return group;
}
