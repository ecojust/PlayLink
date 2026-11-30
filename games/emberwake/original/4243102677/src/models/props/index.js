// Pickup, projectile, portal and Rift trial models (§5.3): kind -> factory(opts).
import { AltarModel, BarrierModel } from './altar.js';
import { equipmentGeometry } from './equipment.js';
import { PickupModel } from './pickup.js';
import { PICKUP_KINDS, pickupGeometry } from './pickups.js';
import { PortalModel } from './portal.js';
import { ProjectileModel } from './projectile.js';
import { PROJECTILE_TYPES, projectileParts } from './projectiles.js';

const pickup = ({ solid, glow }) => new PickupModel(solid, { glow });

export const FACTORIES = {
  ...Object.fromEntries(PICKUP_KINDS.map((kind) => [`pickup:${kind}`, () => pickup(pickupGeometry(kind))])),
  'pickup:equipment': ({ slot, rarity }) => pickup(equipmentGeometry(slot, rarity)),
  ...Object.fromEntries(PROJECTILE_TYPES.map((type) => [`projectile:${type}`, () => new ProjectileModel(projectileParts(type))])),
  portal: () => new PortalModel(),
  altar: () => new AltarModel(),
  barrier: () => new BarrierModel(),
};
