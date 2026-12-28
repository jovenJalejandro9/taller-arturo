import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const materials = new Map<number, T.MeshLambertMaterial>();
export function solid(parent: T.Object3D, geometry: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
  if (!materials.has(color)) materials.set(color, new T.MeshLambertMaterial({ color, flatShading: true }));
  const mesh = new T.Mesh(geometry, materials.get(color)!);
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

// Combine static, single-colour parts into one draw call (local to their parent).
export function bake(parent: T.Group) {
  parent.updateWorldMatrix(true, true);
  const inverse = parent.matrixWorld.clone().invert();
  const parts: T.BufferGeometry[] = [];
  parent.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const g = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry;
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, node.matrixWorld));
    g.deleteAttribute('uv');
    const colors = new Float32Array(3 * g.getAttribute('position').count);
    for (let i = 0; i < colors.length; i += 3) node.material.color.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  });
  parent.clear();
  parent.add(new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
}

export class Paper {
  private positions: number[] = [];
  private colors: number[] = [];
  private color = new T.Color();

  triangle(color: number, a: T.Vector3, b: T.Vector3, c: T.Vector3) {
    this.color.setHex(color);
    for (const p of [a, b, c]) {
      this.positions.push(p.x, p.y, p.z);
      this.colors.push(this.color.r, this.color.g, this.color.b);
    }
  }

  quad(color: number, a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) {
    this.triangle(color, a, b, c);
    this.triangle(color, c, b, d);
  }

  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    return new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  }
}
