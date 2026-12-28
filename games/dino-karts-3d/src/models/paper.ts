import * as T from 'three';
import { solid } from '../render/geometry';

export const ink = 0x18283b, cream = 0xfff2d2, gold = 0xffb51b, sides = [-1, 1];
export const V = T.Vector3;
const up = new V(0, 1, 0);

// Align a Y-axis part between two anchors in the same local space.
export function span(part: T.Object3D, a: T.Vector3, b: T.Vector3) {
  const delta = b.clone().sub(a);
  part.position.lerpVectors(a, b, 0.5);
  part.scale.y = delta.length();
  part.quaternion.setFromUnitVectors(up, delta.normalize());
}

export function rod(parent: T.Group, color: number, a: T.Vector3, b: T.Vector3, r: number, tip = r, facets = 8) {
  const part = solid(parent, new T.CylinderGeometry(tip, r, 1, facets), color);
  span(part, a, b);
  return part;
}

// A die-cut oval facing the nose (-Z). Used for stacked paper appliqués.
export function dot(parent: T.Group, color: number, x: number, y: number, z: number,
  rx: number, ry = rx, depth = 0.025, facets = 16) {
  const disk = solid(parent, new T.CylinderGeometry(1, 1, depth, facets), color, x, y, z);
  disk.scale.set(rx, 1, ry);
  disk.rotation.x = -Math.PI / 2;
  return disk;
}

// A tapered folded feather with a raised spine and two creased flanks.
export function plume(parent: T.Group, color: number, width: number, height: number, sweep: number) {
  const geometry = new T.BufferGeometry();
  const base = [0, 0, 0], left = [-width, height * 0.51, sweep * 0.32];
  const right = [width, height * 0.51, sweep * 0.32], ridge = [0, height * 0.48, sweep * 0.32 - width * 0.55];
  const end = [0, height, sweep];
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    ...base, ...left, ...ridge, ...base, ...ridge, ...right,
    ...left, ...end, ...ridge, ...ridge, ...end, ...right,
  ], 3));
  geometry.computeVertexNormals();
  return solid(parent, geometry, color);
}
