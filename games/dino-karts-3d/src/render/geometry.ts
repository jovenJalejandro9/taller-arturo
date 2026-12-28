import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const materials = new Map<number, T.MeshStandardMaterial>();
export function solid(parent: T.Object3D, geometry: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true }));
  const mesh = new T.Mesh(geometry, materials.get(color)!);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function box(parent: T.Object3D, color: number, x: number, y: number, z: number,
  width: number, height: number, depth: number, radius = 0) {
  return solid(parent, radius ? new RoundedBoxGeometry(width, height, depth, 1, radius)
    : new T.BoxGeometry(width, height, depth), color, x, y, z);
}

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const part = new T.Group();
  parent.add(part);
  part.position.set(x, y, z);
  return part;
}

// Project each cut face in world units. A shared UV scale keeps the fibre
// size consistent even when a large hill and a tiny post share one batch.
function project(geometry: T.BufferGeometry, scale: number) {
  const p = geometry.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    const n = b.cross(c), x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    const side = x > y && x > z, top = y > x && y > z;
    for (let j = i; j < i + 3; j++) {
      uv[j * 2] = (side ? p.getZ(j) : p.getX(j)) / scale;
      uv[j * 2 + 1] = (top ? -p.getZ(j) : p.getY(j)) / scale;
    }
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
}

function surface(g: T.BufferGeometry, material: T.Material) {
  const mesh = new T.Mesh(g, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Batch static parts of the same stock in their parent's local space.
// A zero scale preserves the original UVs, for example on stitched flags.
export function bake(parent: T.Group, material: T.Material, scale = 3) {
  parent.updateWorldMatrix(true, true);
  const inverse = parent.matrixWorld.clone().invert();
  const parts: T.BufferGeometry[] = [];
  parent.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const g = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry;
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, node.matrixWorld));
    if (scale) project(g, scale);
    const colors = new Float32Array(3 * g.getAttribute('position').count);
    for (let i = 0; i < colors.length; i += 3) node.material.color.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  });
  parent.clear();
  parent.add(surface(mergeGeometries(parts), material));
}

export class Paper {
  private positions: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];
  private color = new T.Color();

  triangle(color: number, a: T.Vector3, b: T.Vector3, c: T.Vector3) {
    this.color.setHex(color);
    for (const p of [a, b, c]) {
      this.positions.push(p.x, p.y, p.z);
      this.colors.push(this.color.r, this.color.g, this.color.b);
      this.uvs.push(p.x / 3, -p.z / 3);
    }
  }

  quad(color: number, a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3,
    u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const start = this.uvs.length;
    this.triangle(color, a, b, c);
    this.triangle(color, c, b, d);
    this.uvs.length = start;
    this.uvs.push(u0, v0, u1, v0, u0, v1, u0, v1, u1, v0, u1, v1);
  }

  mesh(material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2));
    g.computeVertexNormals();
    return surface(g, material);
  }
}
