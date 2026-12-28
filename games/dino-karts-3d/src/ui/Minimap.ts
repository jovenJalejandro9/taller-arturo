import type { Race } from '../gameplay/Race';
import type { Ghost } from '../gameplay/ghost';
import type { Circuit } from '../track/Circuit';
import { catalog } from '../models/catalog';

const colors = { rex: '#78df77', chispa: '#ff9468', ola: '#6edaff', trini: '#efa5ff' };
const svg = 'http://www.w3.org/2000/svg';

// All coordinates are projected from the same world (including the ghost and
// shortcuts). Build the paper cutout once, then move only the marker groups.
export class Minimap {
  readonly root = document.createElementNS(svg, 'svg');
  private markers: SVGGElement[] = [];
  private scale = 1;
  private x = 0;
  private y = 0;

  constructor() {
    this.root.classList.add('minimap');
    this.root.setAttribute('viewBox', '0 0 200 150');
    this.root.setAttribute('role', 'img');
    this.root.setAttribute('aria-label', 'Minimapa del circuito');
  }

  private project(p: { x: number; z: number }) {
    return { x: this.x + p.x * this.scale, y: this.y + p.z * this.scale };
  }

  build(track: Circuit, race: Race, ghost: Ghost) {
    const xs = track.frames.map(f => f.center.x), zs = track.frames.map(f => f.center.z);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...zs), bottom = Math.max(...zs);
    this.scale = Math.min(154 / (right - left), 106 / (bottom - top));
    this.x = 100 - this.scale * (right + left) / 2;
    this.y = 75 - this.scale * (top + bottom) / 2;
    const points = track.frames.filter((_, i) => i % 4 === 0).map(f => {
      const { x, y } = this.project(f.center);
      return x.toFixed(1) + ',' + y.toFixed(1);
    });
    const path = 'M' + points.join(' ') + 'Z';
    this.root.innerHTML = `
      <g fill="none" stroke-linejoin="round">
        <path d="${path}" stroke="#082536" stroke-width="12"/>
        <path d="${path}" stroke="#faf3e0" stroke-width="8"/>
        <path d="${path}" stroke="#bc885b" stroke-width="2" stroke-dasharray="4 3"/>
      </g>
      <path d="M${points[0]}h-7v-4h14v4h-7v4h7v4h-14v-4h7Z" fill="#133247"/>`;
    this.markers = race.pack.map((e, i) => {
      const marker = document.createElementNS(svg, 'g');
      const id = e.loadout.driver;
      marker.dataset.driver = id;
      marker.innerHTML = `<title>${catalog.driver[id].name}</title>
        ${i ? '' : '<circle r="13" fill="#ffce2c" stroke="#142d40" stroke-width="2"/>'}
        <circle r="9" stroke="#142d40" stroke-width="2" fill="${colors[id]}"/>
        <text y="4.3" text-anchor="middle" fill="#102c3c" font-size="12" font-weight="1000">${catalog.driver[id].name[0]}</text>`;
      return marker;
    });
    if (ghost.active) {
      const marker = document.createElementNS(svg, 'g');
      marker.dataset.driver = 'ghost';
      marker.innerHTML = `<title>Fantasma</title>
        <path d="M-9 9V0a9 9 0 1 1 18 0v9L4 6 0 9-4 6Z" fill="#a5ffff" stroke="#102c3c" stroke-width="2"/>
        <circle cx="-3" r="2"/><circle cx="3" r="2"/>`;
      this.markers.push(marker);
    }
    this.root.append(...this.markers.slice().reverse());
    for (const marker of this.markers) {
      const line = document.createElementNS(svg, 'path');
      line.setAttribute('stroke', '#102c3c');
      line.setAttribute('stroke-width', '2');
      marker.prepend(line);
    }
  }

  update(race: Race, ghost: Ghost) {
    const placed: { x: number; y: number }[] = [];
    for (const [i, marker] of this.markers.entries()) {
      const p = race.pack[i]?.k.p ?? (ghost.active ? ghost.p : null);
      if (!p) {
        marker.style.display = 'none';
        continue;
      }
      const origin = this.project(p);
      let { x, y } = origin;
      // Fan out tightly packed stickers on the grid, keeping J1 pinned.
      for (let n = 0; n < 16 && placed.some(q => Math.hypot(x - q.x, y - q.y) < 19); n++) {
        const a = Math.atan2(origin.y - placed[0].y, origin.x - placed[0].x) + Math.ceil(n / 2) * (n % 2 ? 1 : -1) * Math.PI / 4;
        const r = n < 8 ? 24 : 38;
        x = Math.min(188, Math.max(12, origin.x + r * Math.cos(a)));
        y = Math.min(138, Math.max(12, origin.y + r * Math.sin(a)));
      }
      placed.push({ x, y });
      marker.firstElementChild!.setAttribute('d', x === origin.x && y === origin.y ? '' :
        'M0 0L' + (origin.x - x).toFixed(1) + ' ' + (origin.y - y).toFixed(1));
      marker.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
    }
  }
}
