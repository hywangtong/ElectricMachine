// Anatomy Figure: a fixed exploded/cutaway teaching pose. Distances are
// illustrative, not manufacturing dimensions. Each detached assembly has a
// grounded display root; nested parts retain their real geometry in the audit.
import { writeFileSync } from 'node:fs';
import * as k from './anatomy-kit/iso-kit.mjs';
import * as G from './anatomy-kit/lathe.mjs';
import * as A from './anatomy-kit/audit.mjs';

const P = k.fitProjection(
  k.boxCorners({ x: -300, y: -95, w: 600, d: 190, r: 0 }, -90, 160),
  950,
  470,
  { pad: 28, azimuth: 72, elevation: 22 },
);
const F = G.frameAlong([0, 0, 0], [1, 0, 0]);
const R = A.recorder(P);
let count = 0;
function put(part, name, at, paths, shape, material = '') {
  count++;
  shape.name = name;
  shape.owner = part;
  R.put({
    name,
    piece: part,
    at,
    svg: `<g data-component="${part}"${name.startsWith('independent.') ? ' data-independent="true" style="display:none"' : ''}${name.startsWith('mount.flange') ? ' data-mount-view="flange" style="display:none"' : ''}${name.startsWith('mount.feet') ? ' data-mount-view="feet"' : ''} class="motor-piece ${material}">${k.solidSvg(paths, { tone: 'mid', crease: 'lo' })}</g>`,
    shapes: [R.solid(shape)],
  });
}
function ring(part, name, a, b, ri, ro, material = '', root = false) {
  if (ri === 0) {
    put(
      part,
      name,
      [(a + b) / 2, 0, 0],
      G.disc(a, b, ro, F, P),
      A.disc(F, a, b, ro, { ground: root }),
      material,
    );
    return;
  }
  // Split wrapping parts into convex sectors so occlusion can be ordered
  // against the shaft and rolling elements without painter-order cycles.
  for (let i = 0; i < 32; i++) {
    sector(
      part,
      `${name}.${i}`,
      a,
      b,
      ri,
      ro,
      (i * Math.PI) / 16,
      ((i + 1) * Math.PI) / 16,
      material,
      root,
    );
  }
}
function box(part, name, x, y, z, w, d, h, material = '', root = false) {
  const plan = { x, y, w, d, r: 1.2 };
  put(
    part,
    name,
    [x + w / 2, y + d / 2, z + h / 2],
    k.slabOf(plan, z, h, P, 3, 0.5),
    A.slab(plan, z, h, { ground: root }, 3),
    material,
  );
}
function sector(
  part,
  name,
  a,
  b,
  ri,
  ro,
  start,
  end,
  material = '',
  root = false,
) {
  // Convex annular facets: their exact polygons are shared by render and audit.
  const poly = [
    [ri * Math.cos(start), ri * Math.sin(start)],
    [ro * Math.cos(start), ro * Math.sin(start)],
    [ro * Math.cos(end), ro * Math.sin(end)],
    [ri * Math.cos(end), ri * Math.sin(end)],
  ];
  const mid = (start + end) / 2;
  put(
    part,
    name,
    [
      (a + b) / 2,
      ((ri + ro) / 2) * Math.cos(mid),
      ((ri + ro) / 2) * Math.sin(mid),
    ],
    G.prismOf(F, poly, a, b, P),
    A.prism(F, poly, a, b, { ground: root }),
    material,
  );
}

// Main body: remove the upper/front quadrant to expose the stator bore.
// 16 facets share their boundaries; the winding end turns meet slot conductors.
for (let i = 0; i < 16; i++) {
  const a = ((i * 22.5 + 90) * Math.PI) / 180;
  const b = a + Math.PI / 8;
  const cut = i >= 12;
  if (!cut) {
    sector('housing', `housing.${i}`, -132, 5, 65, 73, a, b, 'housing', true);
    sector('stator', `stator.${i}`, -120, -6, 47, 65, a, b, 'steel', true);
    for (const x of [-128, -6]) {
      sector(
        'stator',
        `end-turn.${i}.${x}`,
        x,
        x + 8,
        48,
        61,
        a + 0.025,
        b - 0.025,
        'copper',
        true,
      );
    }
    const mid = (a + b) / 2;
    const y = 49 * Math.cos(mid),
      z = 49 * Math.sin(mid);
    const slot = G.frameAlong([0, y, z], [1, 0, 0]);
    put(
      'stator',
      `slot.${i}`,
      [-63, y, z],
      G.disc(-120, -6, 2.4, slot, P),
      A.disc(slot, -120, -6, 2.4),
      'copper',
    );
  }
}
// Cooling ribs are closed solids ending on the two body rims.
for (let i = 0; i < 9; i++) {
  const a = ((112.5 + i * 22.5) * Math.PI) / 180;
  const runs =
    i === 7
      ? [
          [-129, -112],
          [-87, -20],
        ]
      : [[-129, 2]];
  for (const [from, to] of runs) {
    sector(
      'housing',
      `fin.${i}.${from}`,
      from,
      to,
      73,
      79,
      a,
      a + 0.018,
      'housing',
    );
  }
}
ring('housing', 'housing.rear-rim', -138, -132, 65, 77, 'housing');
// The front rim is cut too, preserving the view into the stator.
for (let i = 0; i < 12; i++) {
  const a = ((90 + i * 22.5) * Math.PI) / 180;
  sector(
    'housing',
    `housing.front-rim.${i}`,
    5,
    10,
    65,
    77,
    a,
    a + Math.PI / 8,
    'housing',
  );
}

// Rotor withdrawn axially: laminated core, real shaft and a squirrel cage.
for (let i = 0; i < 72; i++) {
  const a = (i * Math.PI) / 36,
    b = ((i + 1) * Math.PI) / 36;
  sector(
    'rotor',
    `rotor.core.${i}`,
    55,
    153,
    12,
    i % 4 === 0 ? 37 : 41,
    a,
    b,
    'steel',
    true,
  );
  if (i % 4 === 0)
    sector('rotor', `rotor.bar.${i}`, 55, 153, 37, 41, a, b, 'aluminium');
}
for (const [a, b] of [
  [22, 49],
  [49, 55],
  [55, 153],
  [153, 159],
  [159, 197],
  [197, 207],
  [207, 218],
  [218, 226],
  [226, 233],
  [233, 260],
]) {
  ring('rotor', `rotor.shaft.${a}`, a, b, 0, 12, 'steel');
}
ring('rotor', 'rotor.end-ring.rear', 49, 55, 34, 44, 'aluminium');
ring('rotor', 'rotor.end-ring.front', 153, 159, 34, 44, 'aluminium');
box('rotor', 'rotor.key', 239, -3, 11.6, 19, 6, 3, 'steel');

// Detached end shields and two ball bearings. The open front bearing shows
// races and rolling elements, rather than depicting a plain sleeve.
for (const x of [-172, 197]) {
  ring('bearings', `bearing.outer.${x}`, x, x + 10, 24, 29, 'steel', true);
  ring('bearings', `bearing.inner.${x}`, x, x + 10, 12, 17, 'steel', true);
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    const point = [x + 5, 20.5 * Math.cos(a), 20.5 * Math.sin(a)];
    put(
      'bearings',
      `ball.${x}.${i}`,
      point,
      G.sphereOf(point, 3.5, P),
      A.ball(point, 3.5),
      'aluminium',
    );
  }
}
for (const x of [-204, 218]) {
  ring('end-caps', `shield.${x}`, x, x + 8, 29, 72, 'housing', true);
  ring('end-caps', `shield.hub.${x}`, x + 8, x + 15, 12, 31, 'steel');
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const bolt = G.frameAlong(
      [0, 64 * Math.cos(a), 64 * Math.sin(a)],
      [1, 0, 0],
    );
    put(
      'end-caps',
      `shield.bolt.${x}.${i}`,
      [x + 10, 64 * Math.cos(a), 64 * Math.sin(a)],
      G.disc(x + 8, x + 11, 3, bolt, P),
      A.disc(bolt, x + 8, x + 11, 3),
      'steel',
    );
  }
}

// Terminal box: a hollow open box with an insulating board and six studs.
box('terminals', 'box.base', -112, -30, 85, 79, 60, 5, 'housing', true);
box('terminals', 'box.back', -112, -30, 90, 79, 4, 18, 'housing');
box('terminals', 'box.front', -112, 26, 90, 79, 4, 18, 'housing');
box('terminals', 'box.left', -112, -26, 90, 4, 52, 18, 'housing');
box('terminals', 'box.right', -37, -26, 90, 4, 52, 18, 'housing');
box('terminals', 'board', -102, -20, 90, 59, 40, 3, 'insulator');
for (let row = 0; row < 2; row++)
  for (let col = 0; col < 3; col++) {
    const x = -92 + col * 19,
      y = -11 + row * 22;
    put(
      'terminals',
      `stud.${row}.${col}`,
      [x, y, 98],
      k.cylinder(x, y, 3, 93, 10, P),
      A.cylinder(x, y, 3, 93, 10),
      'copper',
    );
  }
box('terminals', 'box.lid', -111, -30, 132, 77, 60, 4, 'housing', true);
for (const x of [-105, -42])
  for (const y of [-24, 24]) {
    put(
      'terminals',
      `lid.screw.${x}.${y}`,
      [x, y, 137],
      k.cylinder(x, y, 1.7, 136, 2, P),
      A.cylinder(x, y, 1.7, 136, 2),
      'steel',
    );
  }

// Rear cooling fan on the main shaft; all blades are real thin prisms.
ring('fan', 'fan.hub', -247, -235, 0, 15, 'insulator', true);
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4;
  sector('fan', `fan.blade.${i}`, -242, -237, 15, 60, a, a + 0.22, 'insulator');
}
ring('fan', 'fan.cover', -262, -257, 0, 62, 'housing', true);
ring('fan', 'fan.rim', -257, -250, 57, 62, 'housing');
// Forced ventilation is one self-contained fan motor assembly. Its own
// terminal box supplies the small motor; there is no external mechanical drive.
ring('fan', 'independent.motor', -321, -269, 0, 30, 'steel', true);
ring('fan', 'independent.motor-rear-cover', -325, -321, 0, 31, 'housing');
for (const [from, to] of [
  [-269, -262],
  [-262, -257],
  [-257, -247],
  [-247, -235],
]) {
  ring('fan', `independent.motor-shaft.${from}`, from, to, 0, 6, 'steel');
}
// Dedicated terminal box on the small motor, with a lid and cable gland.
box('fan', 'independent.terminal-box', -313, -13, 30, 34, 26, 17, 'housing');
box('fan', 'independent.terminal-lid', -314, -14, 47, 36, 28, 3, 'housing');
for (const x of [-310, -282])
  for (const y of [-10, 10]) {
    put(
      'fan',
      `independent.terminal-screw.${x}.${y}`,
      [x, y, 51],
      k.cylinder(x, y, 1.5, 50, 2, P),
      A.cylinder(x, y, 1.5, 50, 2),
      'steel',
    );
  }
const fanGland = G.frameAlong([-295, 13, 39], [0, 1, 0]);
put(
  'fan',
  'independent.terminal-gland',
  [-295, 17, 39],
  G.disc(0, 8, 4, fanGland, P),
  A.disc(fanGland, 0, 8, 4),
  'insulator',
);
for (const x of [-112, -20]) {
  box(
    'housing',
    `mount.feet.base.${x}`,
    x,
    -70,
    -90,
    25,
    140,
    5,
    'housing',
    true,
  );
  box('housing', `mount.feet.web.${x}`, x, -13, -85, 25, 26, 12, 'housing');
}
ring('housing', 'mount.flange', 229, 235, 31, 87, 'housing', true);

// Choose the physical painter order from the true recorded shapes.
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);
A.auditOrExit(R, P);
const body = R.items.map((item) => item.svg).join('');
const flangeHoles = k.dotsSvg(
  G.dotsOf(F, 235, 78, 4, P, { all: true, phase: Math.PI / 4 }),
  { size: 2.4, tone: 'hi' },
);
const footHoles = k.dotsSvg(
  [-112, -20].flatMap((x) =>
    [-61, 61].map((y) => k.iso([x + 12.5, y, -85], P)),
  ),
  { size: 2.4, tone: 'hi' },
);
writeFileSync(
  new URL('../public/induction-motor-anatomy.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="120 90 680 320" role="img" aria-label="三相笼型异步电动机的展开剖切结构：风扇、端盖、轴承、机壳内的定子、抽出的笼型转子和六端子接线盒">` +
    `<defs><filter id="shadow"><feGaussianBlur stdDeviation="10"/></filter></defs>` +
    `<ellipse cx="470" cy="368" rx="355" ry="30" fill="#194f43" opacity=".07" filter="url(#shadow)"/>` +
    body +
    `<g data-component="housing" class="motor-piece housing" data-mount-view="feet">${footHoles}</g>` +
    `<g data-component="housing" class="motor-piece housing" data-mount-view="flange" style="display:none">${flangeHoles}</g></svg>`,
);
writeFileSync(
  new URL('../public/induction-motor-anatomy-kit.css', import.meta.url),
  k.ISO_CSS,
);
console.log(
  `Built induction anatomy: ${count} solids; fixed exploded teaching pose.`,
);
