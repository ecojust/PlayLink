// Run from the repository root with Node 22+.
// node tools/pc-games/qa/lujiazui-circuit.mjs > reference/docs/guide/lujiazui-drive/driving-qa.json
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as map from '../../../game-library/web/lujiazui-drive/city-map.js';
import { createCityWorld } from '../../../game-library/web/lujiazui-drive/city-world.js';
import { createCityVisuals } from '../../../game-library/web/lujiazui-drive/city-visuals.js';

const step = 1 / 30;
const seed = 14;
const deg = 180 / Math.PI;
const rounded = n => Number(n.toFixed(3));
const neutral = { steer: 0, throttle: 0, brake: 0, handbrake: false };

async function loadPhysics() {
  // Expose the packaged simulator's existing constructors in this process.
  // Replacing its renderer entry avoids starting a DOM, AudioContext or GPU.
  globalThis.window = globalThis;
  globalThis.parent = globalThis;
  globalThis.document = {
    createElement: () => ({ relList: { supports: () => true } }),
    getElementById: () => ({ dataset: {} })
  };
  globalThis.location = new URL('http://localhost/lujiazui-drive/tv.html');
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.horizonCity = { map, createCityWorld, createCityVisuals };
  const url = new URL('../../../game-library/web/lujiazui-drive/horizon-drive.js', import.meta.url);
  const code = await readFile(url, 'utf8');
  const entry = 'fE().catch(showStartupError);';
  assert.equal(code.trimEnd().endsWith(entry), true, 'Packaged simulator entry changed');
  const exports = 'export {x5 as Car,$5 as Autopilot,h7 as Traffic,A7 as cameraSightline,L as Vector3,ci as Group,pf as EventBus,ps as MeshStandardMaterial,Zo as Shape,as as ShapeGeometry};';
  return import('data:text/javascript;base64,' + Buffer.from(code.replace(entry, exports)).toString('base64'));
}

const engine = await loadPhysics();

async function simulator(weather = 'clear', count = 0) {
  const wet = weather === 'storm';
  const ctx = {
    config: { trafficCount: count },
    state: { autopilot: true, weather, wetness: wet ? 1 : 0, night: 0, rain: wet ? .9 : 0 },
    events: new engine.EventBus(), origin: new engine.Vector3(), scene: new engine.Group(), seed
  };
  ctx.city = createCityWorld(engine, ctx, map, createCityVisuals);
  ctx.road = ctx.city.road;
  ctx.landscape = ctx.city.landscape;
  ctx.landscape.addFootprints(ctx.city.visuals.buildingFootprints);
  const player = new engine.Car(ctx, { group: new engine.Group() });
  ctx.player = player.state;
  const autopilot = new engine.Autopilot(ctx);
  // Only the visual car factory is replaced. Spawn, trajectories and
  // collision envelopes all come from the shipping traffic simulator.
  const traffic = new engine.Traffic(ctx, () => ({ group: new engine.Group() }));
  ctx.traffic = traffic;
  const events = { resets: 0, collisions: {} };
  ctx.events.on('car:reset', () => { events.resets++; player.reset(player.state.d); });
  ctx.events.on('collision', ({ kind }) => {
    events.collisions[kind] = (events.collisions[kind] || 0) + 1;
  });
  player.reset(map.spawnDistance);
  await traffic.init();
  return { ctx, player, autopilot, traffic, events };
}

async function driveLap(weather, count) {
  const { ctx, player, autopilot, traffic, events } = await simulator(weather, count);
  const state = player.state;
  const start = state.d;
  const frame = {
    dt: step, cameraAbs: new engine.Vector3(),
    camera: { fov: 60, aspect: 16 / 9,
      getWorldDirection: out => out.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)) }
  };
  let frames = 0, maxOffset = 0, maxYawRate = 0, maxStep = 0, maxIdle = 0, idle = 0;
  let maxVehicles = 0, maxSpeed = 0;
  let wrongWay = 0, oncomingFrames = 0, oneWayFrames = 0, nearChanges = 0, passingFrames = 0;
  const roadById = new Map(map.roads.map(road => [road.id, road]));
  const surfaces = {}, streets = new Set();
  // Include another 50 m on the start street after driving the entire loop.
  while (state.d - start < map.routeLength + 50 && frames < 27000) {
    const before = { x: player.body.x, z: player.body.z, yaw: state.yaw };
    const vehicles = traffic.getVehicles();
    maxVehicles = Math.max(maxVehicles, vehicles.length);
    const previousTraffic = new Map(vehicles.map(car => [car, {
      d: car.d, x: car.position.x, z: car.position.z
    }]));
    const controls = autopilot.compute(step, state, vehicles);
    player.update(step, controls, vehicles);
    frame.cameraAbs.copy(state.position);
    traffic.update(frame, state);
    const active = new Set(traffic.getVehicles());
    const nearPlayer = position => Math.hypot(position.x - player.body.x, position.z - player.body.z) < 75;
    for (const car of active) {
      const oneWay = roadById.get(map.sampleRoute(car.d).roadId).oneway;
      if (oneWay) oneWayFrames++;
      if (car.direction < 0) {
        oncomingFrames++;
        if (car.speed > 1 && Math.hypot(car.position.x - player.body.x, car.position.z - player.body.z) < 35) passingFrames++;
        if (oneWay) wrongWay++;
      }
      const prior = previousTraffic.get(car);
      if ((!prior || Math.abs(prior.d - car.d) > 10) && nearPlayer(car.position)) nearChanges++;
    }
    for (const [car, prior] of previousTraffic) {
      if ((!active.has(car) || Math.abs(prior.d - car.d) > 10) && nearPlayer(prior)) nearChanges++;
    }
    frames++;
    surfaces[state.surface] = (surfaces[state.surface] || 0) + 1;
    streets.add(map.sampleRoute(state.d).roadName);
    const turn = state.yaw - before.yaw;
    maxYawRate = Math.max(maxYawRate, Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * deg / step);
    maxOffset = Math.max(maxOffset, Math.abs(state.lateral));
    maxStep = Math.max(maxStep, Math.hypot(player.body.x - before.x, player.body.z - before.z));
    maxSpeed = Math.max(maxSpeed, Math.abs(state.speed));
    idle = Math.abs(state.speed) < .35 ? idle + step : 0;
    maxIdle = Math.max(maxIdle, idle);
  }
  assert.ok(state.d - start >= map.routeLength + 50, 'Autopilot failed to complete the lap');
  assert.ok(maxStep < 2 && maxIdle < 6, 'Teleportation or stalled vehicle');
  assert.deepEqual(events, { resets: 0, collisions: {} });
  assert.equal(surfaces.asphalt, frames, 'Car left the pavement');
  assert.ok(maxVehicles >= count && streets.size >= 10);
  assert.ok(oneWayFrames > 100 && oncomingFrames > 100, `Traffic coverage too small: ${weather} ${oneWayFrames} one-way, ${oncomingFrames} oncoming`);
  assert.ok(passingFrames > 0, 'No moving oncoming car passed the driver');
  assert.equal(wrongWay, 0, 'An oncoming vehicle entered a one-way street');
  assert.equal(nearChanges, 0, 'A traffic vehicle appeared or vanished within 75 m');
  return {
    weather, wetness: ctx.state.wetness, peakActiveTraffic: maxVehicles,
    progressMetres: rounded(state.d - start), seconds: rounded(frames * step), frames,
    oneWayVehicleFrames: oneWayFrames, oncomingVehicleFrames: oncomingFrames,
    movingOncomingVehicleFramesWithin35m: passingFrames,
    wrongWayVehicleFrames: wrongWay, trafficAppearanceChangesWithin75m: nearChanges,
    surfaces, streets: [...streets], peakLateralMetres: rounded(maxOffset),
    peakYawDegreesPerSecond: rounded(maxYawRate), peakSpeedKph: rounded(maxSpeed * 3.6),
    longestStationarySeconds: rounded(maxIdle), maxDisplacementPerStepMetres: rounded(maxStep),
    ...events
  };
}

function placeCar(ctx, player, x, z, dx, dz, speed) {
  player.reset(ctx.road.nearestD(x, z));
  Object.assign(player.body, {
    x, y: ctx.landscape.height(x, z), z, yaw: Math.atan2(-dx, -dz),
    vx: dx * speed, vy: 0, vz: dz * speed, yawRate: 0
  });
  player.suspension.reset(player.body, ctx.state.wetness);
}

async function waterRecovery() {
  const { ctx, player } = await simulator();
  const x = -850, z = -900;
  const { landscape } = ctx;
  assert.equal(landscape.ground(x, z).surface, 'water');
  placeCar(ctx, player, x, z, 0, 1, 0);
  let maxDepth = 0, frames = 0;
  do {
    player.update(step, neutral, []);
    maxDepth = Math.max(maxDepth, player.suspension.ground.water);
    frames++;
  } while (Math.hypot(player.body.x - x, player.body.z - z) < 10 && frames < 450);
  const displacement = Math.hypot(player.body.x - x, player.body.z - z);
  const surface = landscape.ground(player.body.x, player.body.z).surface;
  assert.ok(displacement > 30 && maxDepth > .95, 'Deep water did not trigger a reset');
  assert.equal(surface, 'asphalt');
  return { start: { x, z }, maximumWheelWaterDepthMetres: rounded(maxDepth),
    recoverySeconds: rounded(frames * step), displacementMetres: rounded(displacement),
    destination: { x: rounded(player.body.x), z: rounded(player.body.z), surface,
      road: map.sampleRoute(player.state.d).roadName } };
}

async function buildingCollision() {
  const { ctx, player, events } = await simulator();
  const site = map.landmarks.find(site => site.id === 'pearl');
  const footprint = ctx.city.visuals.buildingFootprints.find(({ points }) => {
    const centre = points.reduce((s, p) => ({ x: s.x + p.x, z: s.z + p.z }), {x: 0, z: 0});
    return Math.hypot(centre.x / points.length - site.x, centre.z / points.length - site.z) < 1;
  });
  // Choose an exterior approach to the actual modeled landmark footprint.
  for (let i = 0; i < footprint.points.length; i++) {
    const a = footprint.points[i], b = footprint.points[(i + 1) % footprint.points.length];
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    let dx = (b.z - a.z) / length, dz = (a.x - b.x) / length;
    if (dx * (site.x - x) + dz * (site.z - z) < 0) { dx = -dx; dz = -dz; }
    if (!ctx.landscape.blocked(x + dx * .3, z + dz * .3) ||
        ctx.landscape.blocked(x - dx * .3, z - dz * .3)) continue;
    const startX = x - dx * 10, startZ = z - dz * 10;
    placeCar(ctx, player, startX, startZ, dx, dz, 6);
    if (ctx.landscape.blockedBody(player.body, player.dims)) continue;
    let clearance = Infinity, maxTravel = 0;
    for (let frame = 0; frame < 90; frame++) {
      player.update(step, { ...neutral, throttle: .6 }, []);
      clearance = Math.min(clearance, (x - player.body.x) * dx + (z - player.body.z) * dz);
      maxTravel = Math.max(maxTravel, Math.hypot(player.body.x - startX, player.body.z - startZ));
      assert.ok(!ctx.landscape.blockedBody(player.body, player.dims), 'Vehicle penetrated landmark');
    }
    assert.ok(events.collisions.terrain > 0 && clearance > 0 && maxTravel > 5, 'No building contact');
    return { landmark: site.name, startSpeedKph: 21.6, durationSeconds: 3,
      start: { x: rounded(startX), z: rounded(startZ) }, travelledTowardWallMetres: rounded(maxTravel),
      closestCentreToWallMetres: rounded(clearance), ...events };
  }
  throw new Error('No unobstructed landmark approach');
}

async function cinematicCamera() {
  const { ctx } = await simulator();
  // The telephoto candidate on Fucheng Road passes through Citigroup Tower.
  // Its endpoints are in free space, so checking the camera position alone
  // cannot reject this shot.
  const camera = new engine.Vector3(-543.52, 5.2, 68.99);
  const target = new engine.Vector3(-631.27, 1.1, 35.18);
  assert.equal(ctx.landscape.buildingAt(camera.x, camera.y, camera.z), false);
  assert.equal(ctx.landscape.buildingAt(target.x, target.y, target.z), false);
  assert.equal(engine.cameraSightline(ctx, camera, target), false);
  // The Citigroup Tower shaft is mapped separately from its two-storey podium.
  const roof = map.buildings.find(building => building.id === 446935273);
  assert.equal(roof?.parentId, 520990202);
  camera.y = target.y = roof.height + 10;
  assert.equal(engine.cameraSightline(ctx, camera, target), true);

  // Look east through the Shanghai Stock Exchange, between its end towers.
  // The lower block tops out at 60m and the bridge occupies 120–160m.
  for (const [y, occupied] of [[40, true], [90, false], [140, true], [190, false]]) {
    assert.equal(ctx.landscape.buildingAt(458, y, -250), occupied);
    assert.equal(ctx.landscape.obstructsView({x:400,y,z:-250}, {x:495,y,z:-250}, 0), occupied);
  }
  assert.ok(ctx.landscape.obstructsView({x:458,y:90,z:-250}, {x:458,y:190,z:-250}, 0));
  // The loop crosses beneath opposing sides of the Pearl Ring. A camera
  // ray looking upward must meet the steel soffit while a coach can pass.
  for (const station of [2036,2154]) {
    const {x,z} = map.sampleRoute(station);
    assert.equal(ctx.landscape.obstructsView({x,y:1,z},{x,y:5.5,z},0),false);
    assert.equal(ctx.landscape.obstructsView({x,y:5.5,z},{x,y:12,z},0),true);
  }
  const island = {x:-563,z:-465};
  assert.equal(ctx.landscape.obstructsView({...island,y:1},{...island,y:12},0),false);
  return { road: map.sampleRoute(3550).roadName, stationMetres: 3550, building: roof.name,
    obstructedShotRejected: true, elevatedSightlineMetres: camera.y, elevatedShotVisible: true,
    stockExchangeOpeningVisible: true, skywalkCrossingsClear: 2 };
}

try {
  const report = {
    command: 'node tools/pc-games/qa/lujiazui-circuit.mjs',
    environment: 'Shipped vehicle, tyres, suspension, autopilot and traffic stepped without rendering.',
    seed, timestepSeconds: '1/30', routeLengthMetres: rounded(map.routeLength),
    laps: [await driveLap('clear', 6), await driveLap('storm', 10)],
    water: await waterRecovery(), building: await buildingCollision(), cinematic: await cinematicCamera()
  };
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
