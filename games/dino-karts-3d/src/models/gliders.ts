import * as T from 'three';
import { bake, group, Paper } from '../render/geometry';
import type { Materials } from '../render/materials';
import type { Loadout } from './catalog';
import { cream, gold, ink, rod, sides, span, V } from './paper';

const balsa = 0xc4813a;

function canopy(id: Loadout['glider'], side: number, m: Materials) {
  const panel = new T.Group(), skin = new Paper(), frame = group(panel), edging = group(panel);
  const nose = new V(0, 0.235, -2.175), keel = new V(0, -0.164, 1.49);
  const point = (x: number, y: number, z: number) => new V(side * x, y, z);
  const tip = point(4.27, 0.426, 1.627);
  const joints: T.Vector3[] = [];
  if (id === 'hoja') {
    // Fold down from the midrib to alternating deep cuts in the leaf.
    const stem = point(0, 0, 0.54), end = point(4.36, 0.58, -0.12);
    for (const edge of sides) {
      let last = edge === -1 ? nose : keel;
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        const rib = stem.clone().lerp(end, t), prev = stem.clone().lerp(end, t - 0.125);
        const outer = point(t * 4.36, rib.y - (1 - t) * (i % 2 ? 0.18 : 0.42),
          rib.z + edge * (1 - t ** 2) * (i % 2 ? 1.94 : 1.28));
        if (i === (edge < 0 ? 3 : 4)) joints.push(prev.clone().lerp(outer, 0.47));
        skin.triangle(i % 2 ? 0x158e60 : 0x72c83e, prev, last, outer);
        skin.triangle(i % 2 ? 0xbada3a : 0x22b478, prev, outer, rib);
        rod(edging, 0xdcfa61, prev, outer, 0.029, 0.014);
        rod(frame, 0x075d48, last, outer, 0.032);
        last = outer;
      }
    }
    rod(edging, 0xdcf762, stem, end, 0.074, 0.029);
    rod(frame, balsa, nose, stem, 0.05);
    rod(frame, balsa, stem, keel, 0.05);
  } else {
    const star = id === 'estrella';
    const center = point(0, 0.461, 0);
    const outline = star
      ? [nose, point(1.37, 0.04, -0.71), point(4.45, 0.412, -0.52),
          point(2.58, 0.006, 0.451), point(3.21, 0.37, 2.084), keel]
      : [keel, point(0.54, 0.18, 1.14), point(1.74, 0.016, 0.721), point(2.16, 0.141, 0.772),
          point(2.71, 0.008, 1.022), point(3.36, 0.311, 1.32), tip];
    const palette = star ? [0xffc36e, 0xfff0a3, 0xffa43e, 0xffea87, 0xffb358]
      : [gold, cream, 0xed3e25, cream, 0x06afcb, 0x05618a];
    const apex = star ? center : nose;
    if (star) {
      joints.push(center.clone().lerp(outline[1], 0.87), center.clone().lerp(outline[4], 0.58));
    } else {
      joints.push(nose.clone().lerp(tip, 0.306), nose.clone().lerp(outline[3], 0.903));
    }
    const inlay = new Paper();
    for (let i = 1; i < outline.length; i++) {
      const a = outline[i - 1], b = outline[i];
      skin.triangle(palette[i - 1], apex, a, b);
      rod(frame, balsa, apex, b, 0.026);
      rod(edging, star ? gold : cream, a, b, star ? 0.082 : 0.044);
      if (star) {
        const inscribe = (p: T.Vector3) => p.clone().lerp(apex, 0.218).add(new V(0, 0.014, 0));
        rod(edging, cream, inscribe(a), inscribe(b), 0.027);
        inlay.quad(i % 2 ? gold : 0xff921b, a.clone().add(new V(0, 0.014, 0)),
          b.clone().add(new V(0, 0.014, 0)), inscribe(a), inscribe(b));
      }
    }
    if (star) panel.add(inlay.mesh(m.gold));
    rod(frame, balsa, nose, keel, 0.05);
    if (!star) {
      rod(edging, gold, tip, nose, 0.053);
      rod(frame, ink, nose, tip, 0.065);
    }
  }
  bake(frame, m.kraft, 1);
  bake(edging, id === 'estrella' ? m.hoop : m.card, 1.5);
  panel.add(skin.mesh(id === 'estrella' ? m.ice : m.card));
  return { panel, joints };
}

export function makeGlider(id: Loadout['glider'], m: Materials) {
  const root = new T.Group();
  const wings = sides.map(side => {
    const { panel, joints } = canopy(id, side, m);
    root.add(panel);
    const anchor = new V(0.666 * side, 0.302, 0.311);
    const struts = joints.map(joint => {
      const spar = group(root);
      rod(spar, balsa, new V(0, -0.5, 0), new V(0, 0.5, 0), 0.041);
      rod(spar, gold, new V(0, 0.442, 0), new V(0, 0.5, 0), 0.064);
      bake(spar, m.kraft, 1);
      return { spar, joint };
    });
    return { side, panel, anchor, struts };
  });
  return { root, wings, deploy(open: number) {
    root.visible = open > 0.014;
    for (const { panel, side, anchor, struts } of wings) {
      panel.rotation.z = side * (1 - open) * 1.28;
      panel.scale.set(Math.max(0.01, open), 1, Math.max(0.01, open));
      panel.position.set(0, 1.29 + 1.895 * Math.min(1, open * 1.63), 1.88 * (1 - open ** 2));
      panel.updateMatrix();
      for (const { spar, joint } of struts) span(spar, anchor, joint.clone().applyMatrix4(panel.matrix));
    }
  } };
}
