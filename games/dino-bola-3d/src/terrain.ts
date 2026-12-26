import * as T from 'three';
import { SeededRng } from '@arturo/game-core';
import type { Game } from './game';
import { worlds } from './content';

const pi = Math.PI;

function floorMap(id: number) {
  const colors = worlds[id].ground;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const c = canvas.getContext('2d')!;
  const rng = new SeededRng(1647 + id);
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
      ellipse(x + dx, y + dy, r, r * 0.68, colors[1 + i % 2]);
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

// One UV convention for the playable banks and their matching physics strips.
const vertexShader = `
varying vec2 p;
void main(){
  p = vec2(position.x, -position.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`;
const fragmentShader = `
varying vec2 p;
uniform sampler2D pattern;
uniform vec3 blue;
uniform float time;
uniform float repeats;
uniform int biome;
uniform bool sea;
void main(){
  vec2 q = p * repeats;
  vec3 sand = texture2D(pattern, q).rgb;
  float d = 10.;
  float t = time;
  if (biome==1 || biome==4) d = abs(p.x-.26*sin(6.8*p.y))-.109;
  if (biome==2) d = .56+.19*sin(1.24*t+4.2*p.y)-abs(p.x);
  if(sea) d=-1.;
  float edge = sin(q.x*32.+sin(q.y*13.+t*2.))*sin(q.y*18.-t)*.008;
  d += edge;
  float ripple = sin(q.y*30.-t*3.+sin(13.*q.x+t)+cos(7.*q.y+q.x*5.-t*2.));
  float shine = sin(q.x*16.+sin(q.y*15.+t)+t)*ripple;
  vec3 froth = biome==4?vec3(1.,.89,.12):vec3(.85,1.,.96);
  vec3 water = mix(blue, froth, .10+.078*ripple + .42*smoothstep(.78,.97,shine));
  water = mix(water, froth, .72*smoothstep(-.02,.0,d));
  vec3 strip = mix(water,sand,smoothstep(.0,.004,d));
  vec3 color = sea ? water : mix(strip, mix(sand,froth,.36),smoothstep(.977,.996,length(p)));
  gl_FragColor = vec4(color,1.);
  #include <colorspace_fragment>
}`;

const circle = new T.CircleGeometry(1, 128);
const box = new T.BoxGeometry();
const bridgeColors = [0xffba57, 0xffd883, 0xd66e31, 0xff6742].map(color => new T.Color(color));
const wood = new T.MeshPhongMaterial();
const floorMaps = new Map<number, T.Texture>();

export class Terrain extends T.Group {
  private water: T.ShaderMaterial[] = [];
  private bridges: T.InstancedMesh[] = [];
  private rim = new T.MeshLambertMaterial({ color: 0xe49954 });

  build(game: Game) {
    this.clear();
    this.bridges.forEach(bridge => bridge.dispose());
    this.bridges = [];
    this.water.forEach(m => m.dispose());
    this.water = [];
    const id = game.worldId;
    if (!floorMaps.has(id)) floorMaps.set(id, floorMap(id));
    const surface = (z: number, r: number, repeats: number, sea = false) => {
      const material = new T.ShaderMaterial({
        vertexShader, fragmentShader, uniforms: {
          time: { value: 0 }, pattern: { value: floorMaps.get(id) }, blue: { value: new T.Color(game.biome.sea) },
          repeats: { value: repeats }, biome: { value: id }, sea: { value: sea },
        }
      });
      this.water.push(material);
      const top = new T.Mesh(circle, material);
      top.rotation.x = -pi / 2;
      top.position.set(0, sea ? -0.46 : 0, z);
      top.scale.setScalar(r);
      this.add(top);
    };
    surface(-120, 480, 21, true);
    for (const [index, zone] of game.zones.entries()) {
      const { center, radius, scale } = zone;
      surface(center, radius, radius / (15 * scale));
      const rim = new T.Mesh(circle, this.rim);
      rim.rotation.x = -pi / 2;
      rim.position.set(0, -0.24, center);
      rim.scale.setScalar(radius + 0.3);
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
      this.add(bridge);
      this.bridges.push(bridge);
    }
  }

  update(game: Game) {
    this.water.forEach(m => m.uniforms.time.value = game.time);
    this.bridges.forEach((b, i) => b.visible = game.free || i < game.stars);
  }
}
