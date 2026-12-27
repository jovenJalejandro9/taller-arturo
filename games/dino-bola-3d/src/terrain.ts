import * as T from 'three';
import { SeededRng } from '@arturo/game-core';
import type { Game } from './game';
import { paper } from './paper';
import { Scenery } from './scenery';
import { ramps, type Relief } from './relief';
import { worlds } from './content';

const pi = Math.PI;

function floorMap(id: number, stop: number) {
  const colors = worlds[id].ground;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const c = canvas.getContext('2d')!;
  const rng = new SeededRng(1647 + id + stop * 31);
  c.fillStyle = colors[0];
  c.fillRect(0, 0, 768, 768);
  function ellipse(x: number, y: number, w: number, h: number, color: string, a = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, 2 * pi);
    c.fill();
  }
  for (let i = 0; i < 282; i++) {
    const x = rng.range(0, 768), y = rng.range(0, 768), r = rng.range(5, i < 40 ? 64 : 14);
    for (const dx of [-768, 0, 768]) for (const dy of [-768, 0, 768]) {
      if (r > 30) {
        ellipse(x + dx, y + dy + 3, r, r * 0.68, '#45271940');
        ellipse(x + dx, y + dy, r, r * 0.68, colors[1 + i % 2]);
        c.strokeStyle = '#ffefb899';
        c.setLineDash([6, 5]);
        c.lineWidth = 1.6;
        c.stroke();
      } else ellipse(x + dx, y + dy, r, r * 0.68, colors[1 + i % 2]);
    }
  }
  // Bake landmarks into the ground once, keeping the playfield clear of extra meshes.
  if (stop > 0) {
    c.fillStyle = [
      ['', '#fff47233', '#00825430', '#ff96ae24'],
      ['', '#ffef4230', '#07559535', '#55ffff24'],
      ['', '#ff698830', '#fffce743', '#ff8b472c'],
      ['', '#ae8cff3b', '#00cceb36', '#ffe8fd49'],
      ['', '#ffad533b', '#52289548', '#ff395a32'],
    ][id][stop];
    c.fillRect(0, 0, 768, 768);
    for (let i = 0; i < 16; i++) {
      const x = 95 + (i % 4) * 192 + rng.range(-50, 50);
      const y = 95 + Math.floor(i / 4) * 192 + rng.range(-50, 50);
      if (stop === 1) {
        // Rings of petals, shells or ice facets.
        for (let j = 0; j < 6; j++) {
          const a = j * pi / 3;
          ellipse(x + Math.sin(a) * 14, y + Math.cos(a) * 14, 5, 10, '#fffde863', -a);
        }
        ellipse(x, y, 5, 5, '#fffedd9c');
      } else if (stop === 2) {
        const ink = colors[3] + '82';
        ellipse(x, y, 14, 11, ink);
        for (let j = -1; j <= 1; j++) ellipse(x + j * 13, y - 22 + Math.abs(j) * 6, 5, 8, ink, j * 0.6);
      } else {
        c.fillStyle = '#fffed076';
        c.beginPath();
        c.moveTo(x - 15, y + 11);
        for (const [dx, dy] of [[-21, -12], [-9, -4], [0, -21], [9, -4], [21, -12], [15, 11]]) c.lineTo(x + dx, y + dy);
        c.fill();
        c.fillRect(x - 14, y + 15, 28, 4);
      }
    }
  }
  for (let i = 0; i < 164; i++) {
    const x = rng.range(14, 754), y = rng.range(14, 754), s = rng.range(0.5, 1.3);
    for (let j = -1; j < 2; j++) {
      if (id < 2) ellipse(x + j * 4 * s, y, 2 * s, 5 * s, colors[3 + i % 2], j * 0.67);
      else ellipse(x + j * 7 * s, y + j * j * 4 * s, (j + 3) * 1.3 * s, 2 * s, colors[3 + i % 2]);
    }
    if (i % 8 === 0 && id < 2) {
      for (let j = 0; j < 5; j++) ellipse(x + Math.sin(j * 1.257) * 5, y + Math.cos(j * 1.257) * 5, 3.8, 3.8, '#ffffe9');
      ellipse(x, y, 3.5, 3.5, '#ffb314');
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

// Keep Three's lighting, shadow and fog chunks. Only the printed ink changes
// along the same normalised river banks as the fixed-step simulation.
const print = `
  vec2 p = vec2(uvSheet.x,-uvSheet.y);
  vec2 q = p * repeats;
  vec3 sand = texture2D(pattern, q).rgb;
  float d = 10.;
  if (biome==1 || biome==4) d = abs(p.x-.26*sin(6.8*p.y))-.109;
  if (biome==2) d = .56+.19*sin(1.24*time+4.2*p.y)-abs(p.x);
  if(sea) d=-1.;
  float fold = q.y*12. + .38*sin(7.*q.x+time) + .21*cos(q.x*12.-time) - time*.68;
  float pleat = abs(fract(fold)-.5)*2.;
  float crease = smoothstep(.93,1.,pleat);
  vec3 foam = biome==4 ? vec3(1.,.72,.046) : vec3(.79,.98,.85);
  d += .005*sin(31.*q.x+time)*cos(16.*q.y-time);
  vec3 water = blue * (.72 + .26*pleat + .19*step(.5,fract(fold)));
  water = mix(water,foam,crease*(.24+.19*sin(q.x*31.))+.55*smoothstep(-.012,0.,d));
  sand *= .78+.22*smoothstep(.002,.012,d);
  vec3 ink = mix(water, sand, smoothstep(.001,.003,d));
  if(!sea) {
    // Printed racing stripes, cream stitching and three folded chevrons.
    for (int i=0; i<3; i++) {
      vec4 ramp = runways[i];
      vec2 lane = (p - ramp.xy) / ramp.zw;
      float w = abs(lane.x);
      float t = -lane.y;
      if (w < .6 && t >= 0. && t <= 1.) {
        vec3 dye = mix(vec3(.87,.133,.035),vec3(1.,.51,.045),t);
        if (w>.49) dye = vec3(.55,.08,.019);
        float mark = fract((t + w*.34)*3.);
        if (w>.56 || w>.51 && fract(t*18.)<.6 || (w<.39 && mark>.43 && mark<.79)) dye = vec3(1.,.93,.63);
        ink = dye * (.91+.09*step(.5,fract(t*12.)));
      }
    }
    float edge = length(p);
    float stitch = step(.42,fract(atan(p.y,p.x)*63.662));
    ink = mix(ink,vec3(1.,.79,.46),step(.99,edge)+.68*stitch*(1.-smoothstep(.001,.002,abs(edge-.981))));
  }
  diffuseColor.rgb *= ink;
  if(biome==4 && d<0.) totalEmissiveRadiance += vec3(.7,.075,.009)+foam*crease*.38;
`;

const circle = new T.CircleGeometry(1, 128);
const edge = new T.CylinderGeometry(1, 1, 1, 128, 1, true);
const runways = ramps.map(r => new T.Vector4(r.u, r.v, r.width, r.run));

function islandMesh(field: Relief) {
  const n = field.divisions;
  const geometry = new T.PlaneGeometry(2, 2, n, n);
  const position = geometry.getAttribute('position');
  for (let k = 0; k < position.count; k++) {
    const x = position.getX(k), y = position.getY(k);
    // Only the flat perimeter is trimmed. PlaneGeometry splits each cell
    // from bottom left to top right, just like Relief.height.
    const d = Math.max(1, Math.hypot(x, y));
    position.setXYZ(k, x / d, y / d, field.samples[k] / field.radius);
  }
  const faces = geometry.index!.array;
  const indices: number[] = [];
  for (let i = 0; i < faces.length; i += 3) {
    const k = faces[i];
    if (Math.hypot(k % (n + 1) - n / 2, Math.floor(k / (n + 1)) - n / 2) <= n / 2 + 1) {
      indices.push(faces[i], faces[i+1], faces[i+2]);
    }
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
const box = new T.BoxGeometry();
const bridgeColors = [0xffba57, 0xffd883, 0xd66e31, 0xff6742].map(color => new T.Color(color));
const wood = paper('kraft', false);

export class Terrain extends T.Group {
  private islands: T.BufferGeometry[] = [];
  private floor?: T.Texture;
  private level = 0;
  private water: T.MeshStandardMaterial[] = [];
  private scenery = new Scenery();
  private time = { value: 0 };
  private bridges: T.InstancedMesh[] = [];
  private rim = paper('kraft', false);

  build(game: Game) {
    this.islands.forEach(g => g.dispose());
    this.islands = [];
    this.clear();
    this.bridges.forEach(bridge => bridge.dispose());
    this.bridges = [];
    this.water.forEach(m => { m.map?.dispose(); m.dispose(); });
    this.water = [];
    const id = game.worldId;
    this.rim.color.set(0xd0995c);
    this.rim.map!.repeat.set(128, 1);
    this.scenery.build(game);
    this.add(this.scenery);
    if (this.level !== game.level) {
      this.floor?.dispose();
      this.floor = floorMap(id, (game.level - 1) % 4);
      this.level = game.level;
    }
    const surface = (z: number, r: number, repeats: number, field?: Relief) => {
      const sea = !field;
      const material = paper('card', false);
      material.map!.repeat.setScalar(repeats * 12);
      material.map!.anisotropy = 4;
      material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, {
          time: this.time, runways: { value: runways }, pattern: { value: this.floor }, blue: { value: new T.Color(game.biome.sea) },
          repeats: { value: repeats }, biome: { value: id }, sea: { value: sea },
        });
        shader.vertexShader = 'varying vec2 uvSheet;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n uvSheet = position.xy;');
        shader.fragmentShader = `varying vec2 uvSheet;
          uniform sampler2D pattern;
          uniform vec4 runways[3];
          uniform vec3 blue;
          uniform float time, repeats;
          uniform int biome;
          uniform bool sea;
          ` + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + print);
      };
      this.water.push(material);
      const geometry = field ? islandMesh(field) : circle;
      if (field) this.islands.push(geometry);
      const top = new T.Mesh(geometry, material);
      top.receiveShadow = true;
      if (sea) top.renderOrder = 1;
      top.rotation.x = -pi / 2;
      top.position.set(0, sea ? -6.5 : 0, z);
      top.scale.setScalar(r);
      this.add(top);
    };
    surface(-120, 480, 21);
    for (const [index, zone] of game.zones.entries()) {
      const { center, radius, scale } = zone;
      surface(center, radius, radius / (15 * scale), zone.field);
      const rim = new T.Mesh(edge, this.rim);
      rim.position.set(0, -3.32, center);
      rim.scale.set(radius, 6.6, radius);
      this.add(rim);
      if (index === 2) break;
      // Planks and bollards share the same box and lighting.
      const bridge = new T.InstancedMesh(box, wood, 34);
      const plank = new T.Object3D();
      bridge.count = 0;
      const next = game.zones[index + 1];
      const length = center - radius - next.center - next.radius + 2.4 * scale;
      const block = (x: number, y: number, z: number, w: number, h: number, l: number, c: number) => {

        plank.scale.set(w, h, l);
        plank.position.set(x, y, z);
        plank.updateMatrix();
        bridge.setMatrixAt(bridge.count, plank.matrix);
        bridge.setColorAt(bridge.count++, bridgeColors[c]);
      };
      for (let i = 0; i < 14; i++) {
        const z = -length * (i + 0.5) / 14;
        block(0, -0.08, z, 6.6 * scale, 0.22, length / 14 * 0.94, i % 2);
        if (i % 3 === 0) for (const side of [-1, 1]) {
          block(side * 3.1 * scale, 0.36 * scale, z, 0.32 * scale, 1.1 * scale, 0.32 * scale, 2);
          block(side * 3.1 * scale, 0.93 * scale, z, 0.39 * scale, 0.19 * scale, 0.39 * scale, 3);
        }
      }
      bridge.position.set(0, 0, center - radius + 1.2 * scale);
      bridge.receiveShadow = bridge.castShadow = true;
      this.add(bridge);
      this.bridges.push(bridge);
    }
  }

  update(game: Game) {
    this.time.value = game.time;
    this.scenery.update(game);
    this.bridges.forEach((b, i) => b.visible = game.free || i < game.stars);
  }
}
