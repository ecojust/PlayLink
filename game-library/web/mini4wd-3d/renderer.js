// 3D presentation for GameLink's four-wheel combat rules.
// Original game: Copyright (c) 2026 桔子桑, MIT. Rendering adaptation: PlayLink.
import * as THREE from './vendor/three.module.js';
import { COLS, ROWS, TILE, WIDTH, HEIGHT, makeMap, clamp, angleDelta } from './simulation.js';

const ITEM_COLORS = { fuel: '#f66b5e', turbo: '#42bcff', suspension: '#63df95', star: '#ffe168', flag: '#f3a34b', crown: '#ffd45b' };
const ITEM_GLYPHS = { fuel: '+', turbo: 'T', suspension: 'S', star: '★', flag: '⚑', crown: '♛' };
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const quaternion = new THREE.Quaternion();
const scale = new THREE.Vector3();
const yAxis = new THREE.Vector3(0, 1, 0);

/** Each canvas owns its renderer; passing another selfId gives an independent split-screen view. */
export class BattleRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#c6dce5');
    this.scene.fog = new THREE.Fog('#c6dce5', 65, 155);
    this.camera = new THREE.PerspectiveCamera(43, 16 / 9, 0.1, 350);
    this.cameraMode = 'follow';
    this.cameraX = 12;
    this.cameraZ = 12;
    this.cameraInitialized = false;
    this.cameraLift = 22;
    this.cameraBack = 24;
    this.ground = new THREE.Group();
    this.effects = new THREE.Group();
    this.scene.add(this.ground, this.effects);
    this.vehicles = new Map();
    this.items = new Map();
    this.materials = new Map();
    this.terrainKey = '';
    this.geometries = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
      cone: new THREE.ConeGeometry(0.5, 1, 9),
      rock: new THREE.DodecahedronGeometry(0.5, 0),
      sphere: new THREE.IcosahedronGeometry(0.5, 1),
      ring: new THREE.RingGeometry(1.4, 1.48, 48),
      plane: new THREE.PlaneGeometry(1, 1),
    };
    const hemisphere = new THREE.HemisphereLight('#e5f5ff', '#718575', 2.5);
    this.scene.add(hemisphere);
    this.sun = new THREE.DirectionalLight('#fff0cd', 3.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 110 });
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target);
    const fill = new THREE.DirectionalLight('#c0e6ff', 0.65);
    fill.position.set(-15, 15, 20);
    this.scene.add(fill);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
  }

  setCamera(mode) {
    this.cameraMode = mode === 'overview' ? 'overview' : 'follow';
  }

  resetCamera() {
    this.cameraInitialized = false;
  }

  material(color, style = 'matte') {
    const key = `${color}:${style}`;
    if (!this.materials.has(key)) {
      const settings = {
        matte: { roughness: 0.8, metalness: 0.02 },
        road: { roughness: 0.96, metalness: 0.02 },
        paint: { roughness: 0.27, metalness: 0.3 },
        metal: { roughness: 0.3, metalness: 0.75 },
        rubber: { roughness: 0.95, metalness: 0 },
        glass: { roughness: 0.13, metalness: 0.35 },
        water: { roughness: 0.22, metalness: 0.28 },
        glow: { roughness: 0.3, metalness: 0.15, emissive: color, emissiveIntensity: 0.65 },
      }[style];
      this.materials.set(key, new THREE.MeshStandardMaterial({ color, ...settings }));
    }
    return this.materials.get(key);
  }

  mesh(parent, shape, x, y, z, sx, sy, sz, color, style = 'matte') {
    const mesh = new THREE.Mesh(this.geometries[shape], this.material(color, style));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  box(parent, x, y, z, sx, sy, sz, color, style) {
    return this.mesh(parent, 'box', x, y, z, sx, sy, sz, color, style);
  }

  batchStaticParts(group) {
    const batches = new Map();
    for (const mesh of [...group.children]) {
      if (!mesh.isMesh || mesh.userData.ownMaterial) continue;
      const key = `${mesh.geometry.id}:${mesh.material.id}`;
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(mesh);
    }
    for (const parts of batches.values()) {
      if (parts.length < 2) continue;
      const batch = new THREE.InstancedMesh(parts[0].geometry, parts[0].material, parts.length);
      parts.forEach((mesh, i) => { mesh.updateMatrix(); batch.setMatrixAt(i, mesh.matrix); group.remove(mesh); });
      batch.computeBoundingSphere(); batch.castShadow = true; batch.receiveShadow = true;
      group.add(batch);
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const width = Math.min(rect.width, 1600);
    this.renderer.setSize(width, width * rect.height / rect.width, false);
    this.camera.aspect = rect.width / rect.height;
    this.camera.updateProjectionMatrix();
  }

  // Terrain is built once per stage/broken-rock state, batched by geometry and material.
  terrain(world) {
    this.clearGroup(this.ground);
    const batches = new Map();
    const add = (shape, color, x, y, z, sx, sy, sz, yaw = 0, style = 'matte', shadow = true) => {
      const key = `${shape}:${color}:${style}:${shadow}`;
      if (!batches.has(key)) batches.set(key, { shape, color, style, shadow, transforms: [] });
      position.set(x, y, z); scale.set(sx, sy, sz); quaternion.setFromAxisAngle(yAxis, yaw);
      matrix.compose(position, quaternion, scale);
      batches.get(key).transforms.push(matrix.clone());
    };
    const map = makeMap(world.stage), broken = new Set(world.broken);
    const winter = world.stage > 6, autumn = world.stage > 4;
    const grass = winter ? '#c8dbd4' : autumn ? '#c0a05b' : '#7dba77';
    const foliage = winter ? '#e4eee6' : autumn ? '#bc8345' : '#4b875f';
    const grassDark = winter ? '#a7c0b9' : autumn ? '#a48a4a' : '#689d60';
    const road = winter ? '#798b91' : '#667779';
    // A surrounding park floor keeps map-edge spawns grounded instead of floating in sky.
    const surroundings = this.box(this.ground, WIDTH / 2, -1.65, HEIGHT / 2, WIDTH + 500, 0.35, HEIGHT + 500, winter ? '#c5d3d0' : '#a6ba94');
    surroundings.castShadow = false;
    for (let i = 0; i < 60; i++) {
      const x = 5 + i * (WIDTH / 60), z = -7 - (i % 4) * 3;
      add('sphere', foliage, x, -0.1, z, 2.4, 2.5, 2.4, i);
      add('sphere', foliage, x, -0.1, HEIGHT - z, 2.4, 2.5, 2.4, i);
    }
    for (let i = 0; i < 45; i++) {
      const z = 5 + i * (HEIGHT / 45), x = -7 - (i % 4) * 3;
      add('sphere', foliage, x, -0.1, z, 2.4, 2.5, 2.4, i);
      add('sphere', foliage, WIDTH - x, -0.1, z, 2.4, 2.5, 2.4, i);
    }
    // Matte continuous asphalt keeps the battleground readable without a flat pixel-art image.
    const base = this.box(this.ground, WIDTH / 2, -0.28, HEIGHT / 2, WIDTH, 0.5, HEIGHT, road, 'road');
    base.castShadow = false;
    this.box(this.ground, WIDTH / 2, -1.3, HEIGHT / 2, WIDTH + 1, 1.6, HEIGHT + 1, '#394d55');
    for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
      const index = row * COLS + col;
      const tile = broken.has(index) ? 'road' : map[index];
      const x = col * TILE + TILE / 2, z = row * TILE + TILE / 2;
      if (tile === 'wall') {
        add('box', '#536a78', x, 0.6, z, 1.98, 1.2, 1.98);
        add('box', '#dbe3df', x, 1.25, z, 2, 0.15, 2);
        if ((col + row) % 2 === 0) add('box', '#eaa75f', x, 1.34, z, 1.3, 0.04, 0.38);
      } else if (tile === 'grass' || tile === 'tree') {
        add('box', grass, x, 0.005, z, 1.99, 0.05, 1.99, 0, 'matte', false);
        if ((col * 11 + row * 7) % 9 === 0) {
          add('cone', grassDark, x - 0.5, 0.14, z + 0.55, 0.16, 0.28, 0.14, 0, 'matte', false);
          add('cone', grassDark, x - 0.35, 0.1, z + 0.46, 0.12, 0.2, 0.12, 0, 'matte', false);
        }
        if (tile === 'tree') {
          add('cylinder', '#8c7250', x, 0.72, z, 0.32, 1.44, 0.32);
          add('sphere', foliage, x, 1.7, z, 1.8, 1.9, 1.75, index % 5);
          add('sphere', winter ? '#eef3e9' : autumn ? '#dcaa55' : '#78ac72', x - 0.32, 2.16, z - 0.22, 1.25, 1.1, 1.2);
        }
      } else if (tile === 'water') {
        add('box', '#329dae', x, 0.005, z, 2, 0.04, 2, 0, 'water', false);
        if ((col + row) % 3 === 0) add('box', '#8dd4d9', x - 0.2, 0.034, z + 0.3, 0.85, 0.012, 0.04, 0.25, 'water', false);
        for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          const adjacent = map[(row + dz) * COLS + col + dx];
          if (adjacent && adjacent !== 'water' && adjacent !== 'bridge') {
            add('box', '#c6d6c5', x + dx * 0.93, 0.08, z + dz * 0.93, dx ? 0.14 : 2, 0.16, dz ? 0.14 : 2);
          }
        }
      } else if (tile === 'bridge') {
        for (let n = 0; n < 4; n++) add('box', n % 2 ? '#b38c5c' : '#c59c67', x - 0.75 + n * 0.5, 0.045, z, 0.47, 0.09, 1.99);
      } else if (tile === 'oil') {
        add('cylinder', '#233d45', x, 0.001, z, 1.9, 0.04, 1.8, index, 'glass', false);
        add('cylinder', '#536577', x - 0.25, 0.025, z + 0.15, 0.9, 0.006, 0.36, 0.3, 'glass', false);
      } else if (tile === 'ruin') {
        add('box', '#87918c', x, 0.9, z, 1.95, 1.8, 1.95);
        add('box', '#c4c6ae', x, 1.85, z, 1.98, 0.12, 1.98);
        add('box', '#61757a', x - 0.25, 2.05, z - 0.15, 1, 0.3, 1.25);
        add('box', '#aebfc0', x + 0.48, 2.17, z + 0.2, 0.25, 0.5, 0.34);
        add('box', '#334e5c', x, 1.05, z + 0.985, 0.9, 0.43, 0.015);
        add('box', '#b7d6d4', x, 1.12, z + 0.997, 0.76, 0.24, 0.015);
      } else if (tile === 'rock') {
        add('rock', '#919995', x, 0.58, z, 2.05, 1.32, 1.95, index % 6);
        add('rock', '#bbc0af', x - 0.25, 0.98, z - 0.15, 0.95, 0.55, 1.1, 0.5);
      }
      if (tile === 'road') {
        // Sparse road markings remain non-colliding decoration.
        if (col % 40 === 2 && row % 4 < 2) add('box', '#e1d7ac', x, 0.004, z, 0.1, 0.025, 1.4, 0, 'matte', false);
        if (row % 32 === 2 && col % 4 < 2) add('box', '#e1d7ac', x, 0.004, z, 1.4, 0.025, 0.1, 0, 'matte', false);
      }
    }
    for (const batch of batches.values()) {
      const mesh = new THREE.InstancedMesh(this.geometries[batch.shape], this.material(batch.color, batch.style), batch.transforms.length);
      batch.transforms.forEach((transform, i) => mesh.setMatrixAt(i, transform));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = batch.shadow;
      mesh.receiveShadow = true;
      this.ground.add(mesh);
    }
  }

  carMesh(car, mine) {
    const group = new THREE.Group();
    group.userData.design = `${car.paint}-${car.model}-${mine}`;
    group.userData.wheels = [];
    const paint = car.paint, isFast = car.model === 1, isHeavy = car.model === 2;
    this.box(group, 0, 0.28, 0, 2.18, 0.2, 1.07, '#253c49', 'metal');
    this.box(group, 0, 0.48, 0, 1.95, 0.27, isFast ? 0.77 : 0.94, paint, 'paint');
    const nose = this.box(group, 0.64, 0.59, 0, 0.7, 0.22, isFast ? 0.58 : 0.78, paint, 'paint');
    nose.rotation.z = -0.11;
    this.box(group, 0.08, 0.67, 0, 0.7, 0.18, 0.69, paint, 'paint');
    const cockpit = this.box(group, -0.26, 0.77, 0, 0.6, 0.28, 0.59, '#234c64', 'glass');
    cockpit.rotation.z = 0.13;
    this.box(group, -0.29, 0.927, 0, 0.42, 0.02, 0.42, '#91cedc', 'glass');
    this.box(group, 0.55, 0.718, 0, 0.82, 0.018, 0.11, '#f5f1dc', 'paint');
    this.box(group, -0.02, 0.78, -0.35, 0.85, 0.05, 0.07, '#f4f5df', 'paint');
    this.box(group, -0.02, 0.78, 0.35, 0.85, 0.05, 0.07, '#f4f5df', 'paint');
    // Cylinders use local Z axles; the parent spins around local Z as the car travels.
    for (const x of [-0.69, 0.69]) for (const z of [-0.67, 0.67]) {
      const wheel = new THREE.Group();
      wheel.position.set(x, 0.35, z);
      const tire = this.mesh(wheel, 'cylinder', 0, 0, 0, 0.68, 0.33, 0.68, '#1d2b33', 'rubber');
      tire.rotation.x = Math.PI / 2;
      const hub = this.mesh(wheel, 'cylinder', 0, 0, Math.sign(z) * 0.18, 0.4, 0.025, 0.4, '#c6d0cb', 'metal');
      hub.rotation.x = Math.PI / 2;
      const hubFace = Math.sign(z) * 0.197;
      this.box(wheel, 0, 0, hubFace, 0.3, 0.05, 0.02, '#487988', 'metal');
      this.box(wheel, 0, 0, hubFace, 0.05, 0.3, 0.02, '#487988', 'metal');
      this.batchStaticParts(wheel);
      group.add(wheel); group.userData.wheels.push(wheel);
    }
    for (const x of [-1.14, 1.15]) {
      this.box(group, x, 0.34, 0, 0.14, 0.12, 1.84, '#a9bfc3', 'metal');
      for (const z of [-0.9, 0.9]) {
        this.mesh(group, 'cylinder', x, 0.48, z, 0.28, 0.15, 0.28, '#46c5d3', 'metal');
        this.mesh(group, 'cylinder', x, 0.57, z, 0.13, 0.035, 0.13, '#e4ede5', 'metal');
      }
    }
    for (const z of [-0.44, 0.44]) this.box(group, -0.87, 0.76, z, 0.09, 0.52, 0.07, '#3d505b', 'metal');
    const wing = this.box(group, -0.92, 1.04, 0, isHeavy ? 0.34 : 0.26, 0.12, isHeavy ? 1.72 : 1.46, paint, 'paint');
    wing.rotation.z = 0.1;
    for (const z of [-0.3, 0.3]) this.box(group, 1.0, 0.52, z, 0.03, 0.1, 0.18, '#e8ffff', 'glow');
    for (const z of [-0.31, 0.31]) this.box(group, -1.0, 0.53, z, 0.03, 0.09, 0.13, '#fd6c58', 'glow');
    const ringMaterial = new THREE.MeshBasicMaterial({ color: mine ? '#ffdb69' : '#e8f7fc', transparent: true, opacity: mine ? 0.9 : 0.22, depthWrite: false });
    const ring = new THREE.Mesh(this.geometries.ring, ringMaterial);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025;
    ring.userData.ownMaterial = true;
    group.add(ring);
    this.batchStaticParts(group);
    this.scene.add(group);
    return group;
  }

  itemMesh(item) {
    const group = new THREE.Group(), color = ITEM_COLORS[item.kind];
    this.mesh(group, 'cylinder', 0, 0.14, 0, 1.25, 0.2, 1.25, '#485e67', 'metal');
    const core = this.box(group, 0, 0.72, 0, 0.9, 0.9, 0.9, color, 'glow');
    core.rotation.y = Math.PI / 4;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff'; context.strokeStyle = '#18323e'; context.lineWidth = 7;
    context.font = 'bold 84px sans-serif'; context.textAlign = 'center'; context.textBaseline = 'middle';
    context.strokeText(ITEM_GLYPHS[item.kind], 64, 66); context.fillText(ITEM_GLYPHS[item.kind], 64, 66);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    const label = new THREE.Sprite(material);
    label.position.y = 1.8; label.scale.set(1.15, 1.15, 1.15); label.userData.ownMaterial = true;
    group.add(label);
    group.userData.core = core;
    group.position.set(item.x, 0, item.z);
    this.scene.add(group);
    return group;
  }

  render(world, selfId, dt, predicted) {
    if (this.disposed) return;
    dt = Math.max(0, Math.min(Number.isFinite(dt) ? dt : 0.016, 0.1));
    const key = `${world.stage}:${world.broken.join(',')}`;
    if (key !== this.terrainKey) { this.terrainKey = key; this.terrain(world); }
    for (const [id, mesh] of this.vehicles) if (!world.cars.some(car => car.id === id)) {
      this.clearGroup(mesh); this.scene.remove(mesh); this.vehicles.delete(id);
    }
    for (const authoritative of world.cars) {
      const car = authoritative.id === selfId && predicted ? predicted : authoritative;
      const mine = car.id === selfId, design = `${car.paint}-${car.model}-${mine}`;
      let mesh = this.vehicles.get(car.id);
      if (mesh && mesh.userData.design !== design) {
        this.clearGroup(mesh); this.scene.remove(mesh); this.vehicles.delete(car.id); mesh = undefined;
      }
      if (!mesh) { mesh = this.carMesh(car, mine); mesh.position.set(car.x, 0, car.z); this.vehicles.set(car.id, mesh); }
      const blend = mine ? 1 : Math.min(1, dt * 18);
      if (Math.hypot(mesh.position.x - car.x, mesh.position.z - car.z) > 7) mesh.position.set(car.x, 0, car.z);
      mesh.position.x += (car.x - mesh.position.x) * blend;
      mesh.position.z += (car.z - mesh.position.z) * blend;
      mesh.rotation.y += angleDelta(mesh.rotation.y, -car.angle) * blend;
      mesh.visible = car.hp > 0 && !(car.hurt > 0 && Math.floor(world.time * 20) % 2);
      mesh.position.y = car.star > 0 ? 0.03 + Math.sin(world.time * 12) * 0.035 : 0;
      const speed = car.vx * Math.cos(car.angle) + car.vz * Math.sin(car.angle);
      for (const wheel of mesh.userData.wheels) wheel.rotation.z -= speed * dt / 0.34;
    }
    for (const [id, mesh] of this.items) if (!world.pickups.some(item => item.id === id)) {
      this.clearGroup(mesh); this.scene.remove(mesh); this.items.delete(id);
    }
    for (const item of world.pickups) {
      let mesh = this.items.get(item.id);
      if (!mesh) { mesh = this.itemMesh(item); this.items.set(item.id, mesh); }
      mesh.position.y = Math.sin(world.time * 3 + item.x) * 0.07;
      mesh.userData.core.rotation.y = world.time * 0.65;
    }
    // A fixed small pool avoids allocating meshes or GPU resources on every impact frame.
    let particle = 0;
    for (const spark of world.sparks) for (let i = 0; i < 8; i++) {
      let mesh = this.effects.children[particle];
      if (!mesh) mesh = this.mesh(this.effects, 'box', 0, 0, 0, 0.15, 0.15, 0.15, particle % 2 ? '#ffd475' : '#f67c49', 'glow');
      const angle = i * Math.PI / 4, distance = spark.age * (spark.big ? 7 : 4);
      mesh.position.set(spark.x + Math.cos(angle) * distance, 0.5 + Math.sin(spark.age / 0.65 * Math.PI) * (spark.big ? 1.7 : 0.7), spark.z + Math.sin(angle) * distance);
      mesh.rotation.set(spark.age * 6, angle, spark.age * 4);
      mesh.scale.setScalar((spark.big ? 0.27 : 0.17) * (1 - spark.age / 0.8));
      mesh.visible = true; particle++;
    }
    for (let i = particle; i < this.effects.children.length; i++) this.effects.children[i].visible = false;
    const me = predicted || world.cars.find(car => car.id === selfId) || world.cars[0];
    if (me) this.updateCamera(me, dt);
    this.renderer.render(this.scene, this.camera);
  }

  updateCamera(car, dt) {
    const overview = this.cameraMode === 'overview';
    const blend = 1 - Math.exp(-dt * 7);
    // Keep north on screen top so x/z steering always matches the displayed road direction.
    const marginX = Math.min(23, 14 * this.camera.aspect);
    const targetX = clamp(car.x, marginX, WIDTH - marginX);
    const targetZ = clamp(car.z - (overview ? 1 : 2), 15, HEIGHT - 12);
    if (!this.cameraInitialized) {
      this.cameraX = targetX; this.cameraZ = targetZ; this.cameraInitialized = true;
    }
    this.cameraX += (targetX - this.cameraX) * blend;
    this.cameraZ += (targetZ - this.cameraZ) * blend;
    this.cameraLift += ((overview ? 38 : 22) - this.cameraLift) * blend;
    this.cameraBack += ((overview ? 29 : 24) - this.cameraBack) * blend;
    this.camera.position.set(this.cameraX, this.cameraLift, this.cameraZ + this.cameraBack);
    this.camera.lookAt(this.cameraX, 0, this.cameraZ);
    this.sun.position.set(this.cameraX - 22, 40, this.cameraZ + 18);
    this.sun.target.position.set(this.cameraX, 0, this.cameraZ);
  }

  clearGroup(group) {
    group.traverse(object => {
      if (object.isInstancedMesh) object.dispose();
      if (object.userData.ownMaterial) {
        object.material.map?.dispose();
        object.material.dispose();
      }
    });
    group.clear();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.observer.disconnect();
    for (const group of [...this.vehicles.values(), ...this.items.values(), this.ground, this.effects]) this.clearGroup(group);
    for (const geometry of Object.values(this.geometries)) geometry.dispose();
    for (const material of this.materials.values()) material.dispose();
    this.sun.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
