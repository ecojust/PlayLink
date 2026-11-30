// The `hit` and `die` events. Both name what they land on, so a host can route a killing blow after its
// target has left the world: `entity` is the target's kind ('monster' | 'hero' | 'building' | 'player' |
// 'fire') and `entityType` the monster, hero or building type, or the id of the player ('player') and
// the fire ('heartfire'), which have no type.
const entityType = (target) => target.type ?? target.id;

// Every damage and heal number. `via` is the type of the projectile that landed the hit ('arrow',
// 'rock', 'fireball', ...); melee, skill, burn, hunger and darkness hits leave it out.
export function emitHit(sim, target, { amount, crit = false, damageType, y }, via = null) {
  const hit = {
    type: 'hit', targetId: target.id, entity: target.kind, entityType: entityType(target),
    amount, crit, damageType, x: target.x, y, z: target.z,
  };
  if (via !== null) hit.via = via;
  sim.emit(hit);
}

export function emitDie(sim, target) {
  sim.emit({ type: 'die', id: target.id, entity: target.kind, entityType: entityType(target), x: target.x, z: target.z });
}
