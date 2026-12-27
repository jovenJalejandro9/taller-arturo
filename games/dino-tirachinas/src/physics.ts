import type Phaser from 'phaser';
import type { Block, Hero, Plan, Shape } from './castles';

export type Point = { x: number; y: number };
export type Piece = {
  body: MatterJS.BodyType;
  kind: Block | 'target' | 'hero';
  shape: Shape;
  w: number;
  h: number;
  life: number;
  maxLife: number;
  origin: Point;
  boss?: boolean;
  fragment?: boolean;
  born?: number;
  toppled?: boolean;
};
export const gravity = 1.44;
const materials = {
  wood:    { density: .002,  friction: .75, restitution: .12, life: 9 },
  ice:     { density: .001,  friction: .36, restitution: .15, life: 6 },
  stone:   { density: .0055, friction: .88, restitution: .05, life: 29 },
  tnt:     { density: .0022, friction: .60, restitution: .09, life: 3 },
  target:  { density: .0014, friction: .52, restitution: .21, life: 2 },
  rubber:  { density: .005,  friction: .10, restitution: 1.08, life: 80 },
  balloon: { density: .002,  friction: .25, restitution: .38, life: 1 },
};

// Multipliers for direct contact. Debris and TNT retain their own damage.
export const affinity: Record<Hero, Record<Block | 'target', number>> = {
  rex:    { wood: 1.65, ice: .48, stone: .45, tnt: 1.4, target: 1, rubber: .2, balloon: 1 },
  raptor: { wood: .55, ice: 2.4, stone: .22, tnt: .8, target: .9, rubber: .2, balloon: 2 },
  estego: { wood: .8, ice: .55, stone: 2.4, tnt: 1, target: 1, rubber: .2, balloon: 1 },
  huevo:  { wood: .62, ice: .8, stone: .7, tnt: 2, target: 1.4, rubber: .2, balloon: 1 },
  trini:  { wood: 1.15, ice: .9, stone: .8, tnt: 1, target: 1.2, rubber: .2, balloon: 1 },
};

export function cracks(p: Piece) {
  return Math.min(3, Math.ceil(3 * (1 - p.life / p.maxLife)));
}

type Link = { type: 'pivot' | 'rope' | 'lift' | 'pin'; joint: MatterJS.ConstraintType };
export function ends({ joint }: Link) {
  const { pointA, pointB, bodyA, bodyB } = joint;
  return {
    a: { x: pointA.x + (bodyA?.position.x ?? 0), y: pointA.y + (bodyA?.position.y ?? 0) },
    b: { x: pointB.x + (bodyB?.position.x ?? 0), y: pointB.y + (bodyB?.position.y ?? 0) },
  };
}

export function nearSegment(p: Point, a: Point, b: Point, radius: number) {
  const x = p.x - a.x, y = p.y - a.y;
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.min(1, Math.max(0, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - dx * t, y - dy * t) <= radius;
}

export class Structure {
  pieces = new Map<number, Piece>();
  links = new Set<Link>();
  private lift = new Map<MatterJS.BodyType, number>();

  constructor(private physics: Phaser.Physics.Matter.MatterPhysics) {}

  clear() {
    for (const { joint } of this.links) this.physics.world.remove(joint);
    for (const piece of this.pieces.values()) this.physics.world.remove(piece.body);
    this.pieces.clear();
    this.links.clear();
    this.lift.clear();
  }

  private add(plan: Plan, scale: number) {
    const { kind, x, y, w, h, shape, boss } = plan;
    const { life, ...material } = materials[kind];
    const maxLife = life * scale;
    const options = {
      ...material, label: kind, isStatic: kind === 'rubber',
      sleepThreshold: plan.cargo || plan.rig === 'lift' || kind === 'balloon' ? Infinity : 40,
    };
    const factory = this.physics.add;
    const body = shape === 'wheel' || shape === 'balloon' ? factory.circle(x, y, w / 2, options) :
      shape === 'roof' ? factory.fromVertices(x, y + h / 6, [{ x: 0, y: h }, { x: w / 2, y: 0 }, { x: w, y: h }], options) :
      factory.rectangle(x, y, w, h, options);
    // Matter sets restitution to zero and friction to one when it makes
    // a body static. Restore the material of the fixed trampoline face.
    if (kind === 'rubber') {
      body.restitution = material.restitution;
      body.friction = material.friction;
    }
    const piece: Piece = { kind, body, w, h, shape, boss, life: maxLife, maxLife, origin: { x, y } };
    this.pieces.set(body.id, piece);
    return piece;
  }

  build(plans: Plan[], armour: number, resistance: number) {
    for (const plan of plans) {
      const scale = plan.kind === 'target' ? resistance * (plan.boss ? 3 : 1) :
        plan.kind === 'balloon' || plan.kind === 'tnt' ? 1 : armour;
      const { body } = this.add(plan, scale);
      const { x, y, rig } = plan;
      if (rig === 'pivot' || rig === 'rope') {
        const length = rig === 'pivot' ? 0 : y - 146;
        const joint = this.physics.add.worldConstraint(body, length, .94, {
          label: rig, pointA: { x, y: y - length }, damping: .06,
        });
        this.links.add({ type: rig, joint });
      } else if (rig === 'lift') {
        // A swivel through the passenger keeps the deck and payload coupled
        // without relying on contact penetration to transfer their weight.
        const seat = plan.h / 2 + 28;
        const passenger = this.add({
          kind: 'target', x, y: y - seat, w: 62, h: 54, shape: 'box', cargo: true,
        }, resistance).body;
        this.links.add({ type: 'pin', joint: this.physics.add.constraint(body, passenger, 0, .9, {
          label: 'pin', pointA: { x: 0, y: -seat },
        }) });
        const load = body.mass + passenger.mass;
        for (const offset of [-69, 69]) {
          const balloon = this.add({
            x: x + offset, y: y - 138, w: 60, h: 60, kind: 'balloon', shape: 'balloon',
          }, 1).body;
          const joint = this.physics.add.constraint(balloon, body, 110, .82, {
            label: rig, pointB: { x: offset, y: -28 }, damping: .035,
          });
          this.links.add({ type: rig, joint });
          // Each envelope displaces its own weight plus half the laden deck.
          this.lift.set(balloon, (balloon.mass + load / 2) * gravity * .001);
        }
      }
    }
  }

  beforeStep() {
    for (const [body, buoyancy] of this.lift) body.force.y -= buoyancy;
  }

  cut(projectiles: Piece[]) {
    for (const link of this.links) {
      if (link.type !== 'rope') continue;
      const { a, b } = ends(link);
      for (const { body, w } of projectiles) {
        if (nearSegment(body.position, a, b, w / 2 + 4)) {
          this.detach(link);
          break;
        }
      }
    }
  }

  private detach(link: Link) {
    this.physics.world.remove(link.joint);
    this.links.delete(link);
    for (const body of [link.joint.bodyA, link.joint.bodyB])
      if (body) this.physics.body.set(body, 'isSleeping', false);
  }

  remove(body: MatterJS.BodyType) {
    for (const link of this.links)
      if (link.joint.bodyA === body || link.joint.bodyB === body) this.detach(link);
    this.physics.world.remove(body);
    this.lift.delete(body);
    this.pieces.delete(body.id);
  }

  split({ body, w, h, kind, fragment }: Piece, shot: number) {
    if (fragment || w < 150 || h > 32 || (kind !== 'wood' && kind !== 'stone')) return;
    const cos = Math.cos(body.angle), sin = Math.sin(body.angle);
    for (const sign of [-1, 1]) {
      const dx = sign * w / 4 * cos, dy = sign * w / 4 * sin;
      const half = this.add({
        x: body.position.x + dx, y: body.position.y + dy, w: w / 2, h, kind, shape: 'box',
      }, .85);
      half.fragment = true;
      half.born = shot;
      // Velocity of the new centre of mass: v + omega cross r. The two
      // separation impulses are equal and opposite in the plank's frame.
      this.physics.body.setAngle(half.body, body.angle);
      this.physics.body.setAngularVelocity(half.body, body.angularVelocity + sign * .052);
      this.physics.body.setVelocity(half.body, {
        x: body.velocity.x - body.angularVelocity * dy + sign * cos * 1.4,
        y: body.velocity.y + body.angularVelocity * dx + sign * sin * 1.4,
      });
    }
  }
}
