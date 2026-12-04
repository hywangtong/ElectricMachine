// Anatomy Figure: rotor laminations, 24 cage bars, two end rings, shaft,
// shoulders, insulated phase bundles, end turns and three slip rings.
// Teaching proportions, not manufacturing geometry. End-turn connections in
// the wound view are representative; the page carries the electrical schematic.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import * as k from './anatomy-kit/iso-kit.mjs';
import * as G from './anatomy-kit/lathe.mjs';
import * as A from './anatomy-kit/audit.mjs';
import { tubePieces, tubeSvg } from './anatomy-kit/tube.mjs';

const P = k.fitProjection(
  k.boxCorners({ x: -155, y: -80, w: 380, d: 160, r: 0 }, -80, 90),
  760,
  390,
  { pad: 25, azimuth: 60, elevation: 25 },
);
const F = G.frameAlong([0, 0, 0], [1, 0, 0]);
const tau = 2 * Math.PI;
const checking = process.argv.includes('--audit');
const at = (x, r, angle) => [x, r * Math.cos(angle), r * Math.sin(angle)];
const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

function rotor(type) {
  const R = A.recorder(P);
  const slotCount = type === 'cage' ? 24 : 12;
  const slotAngle = tau / slotCount;
  const gap = type === 'cage' ? 0.062 : 0.083;
  const phases = ['phase-u', 'phase-v', 'phase-w'];

  function put(name, paths, shape, material, atPoint, inner = '') {
    shape.name = name;
    shape.owner = name;
    R.put({
      name,
      piece: name,
      at: atPoint,
      svg: `<g class="${material}">${k.solidSvg(paths, { tone: 'mid', crease: 'lo', inner })}</g>`,
      shapes: [R.solid(shape)],
    });
  }

  function disc(name, from, to, radius, material, origin = [0, 0, 0]) {
    const frame = G.frameAlong(origin, [1, 0, 0]);
    put(
      name,
      G.disc(from, to, radius, frame, P),
      A.disc(frame, from, to, radius, { ground: true }),
      material,
      [(from + to) / 2, origin[1], origin[2]],
    );
  }

  function sector(name, from, to, ri, ro, a, b, material, seams = false) {
    // A narrow annular polygon, identical for drawing and depth audit.
    const steps = Math.max(2, Math.ceil((b - a) * 50));
    const angles = Array.from(
      { length: steps + 1 },
      (_, i) => a + ((b - a) * i) / steps,
    );
    const poly = [
      ...angles.map((angle) => polar(ro, angle)),
      ...angles
        .slice()
        .reverse()
        .map((angle) => polar(ri, angle)),
    ];
    const paths = G.prismOf(F, poly, from, to, P);
    // Preserve the concave inner rim instead of the prism helper's hull fill.
    paths.fill = paths.shades.join('') + paths.top;
    // Hide mesh boundaries on the core; real lamination lines follow its rim.
    paths.outline = '';
    paths.crease = '';
    const ribs = seams
      ? Array.from({ length: 25 }, (_, i) => {
          const x = -90 + i * 7.5;
          return k.pathOf(angles.map((angle) => k.iso(at(x, ro, angle), P)));
        }).join('')
      : '';
    const borders = seams
      ? [a, b]
          .map((angle) =>
            k.pathOf([
              k.iso(at(from, ro, angle), P),
              k.iso(at(to, ro, angle), P),
            ]),
          )
          .join('')
      : '';
    put(
      name,
      paths,
      A.prism(F, poly, from, to, { ground: true }),
      material,
      at((from + to) / 2, (ri + ro) / 2, (a + b) / 2),
      ribs
        ? k.lineSvg(ribs + borders, {
            tone: 'lo',
            className: 'lamination-seam',
          })
        : '',
    );
  }

  function ring(name, from, to, ri, ro, material) {
    // Split wrapping rings so the bars/shaft may pass between back and front.
    for (let i = 0; i < 12; i++) {
      sector(
        `${name}.${i}`,
        from,
        to,
        ri,
        ro,
        (i * tau) / 12,
        ((i + 1) * tau) / 12,
        material,
      );
    }
  }

  disc('shaft', -147, type === 'wound' ? 218 : 147, 17.5, 'rotor-shaft');
  for (const [from, to] of [
    [-101, -90],
    [90, 101],
  ]) {
    ring(`shoulder.${from}`, from, to, 17.5, 25, 'rotor-shaft');
  }
  // A continuous inner yoke and outer teeth leave real open slots around
  // every conductor, instead of painting copper onto a solid cylinder.
  for (let i = 0; i < 24; i++) {
    sector(
      `yoke.${i}`,
      -90,
      90,
      17.5,
      60,
      (i * tau) / 24,
      ((i + 1) * tau) / 24,
      'rotor-core',
    );
  }
  for (let i = 0; i < slotCount; i++) {
    sector(
      `tooth.${i}`,
      -90,
      90,
      60,
      73,
      i * slotAngle + gap,
      (i + 1) * slotAngle - gap,
      'rotor-core',
      true,
    );
  }

  if (type === 'cage') {
    ring('end-ring.left', -108, -98, 61, 73, 'rotor-copper');
    ring('end-ring.right', 98, 108, 61, 73, 'rotor-copper');
    for (let i = 0; i < slotCount; i++) {
      const angle = i * slotAngle;
      disc(`bar.${i}`, -98, 98, 3.4, 'rotor-copper', at(0, 67, angle));
      if (checking) {
        assert(67 * Math.sin(gap) > 3.4, 'Bar does not fit its slot');
        assert(67 - 3.4 > 60, 'Bar intersects the yoke');
      }
    }
  } else {
    const routes = [];
    // Twelve slot sides form six representative full-pitch coils (two poles).
    // Axially staggered end baskets keep adjacent phase bundles apart.
    for (let i = 0; i < 6; i++) {
      const a = i * slotAngle;
      // Smooth baskets leave the slot tangentially along the axis and bend
      // inward, clear of every other coil's axial slot side. Different rises
      // separate the baskets without abrupt radial elbows.
      const turn = (sign, reverse = false) =>
        Array.from({ length: 121 }, (_, j) => {
          const t = reverse ? 1 - j / 120 : j / 120;
          const sine = Math.sin(Math.PI * t);
          return at(
            sign * (90 + (i === 0 ? 30 : 40 + 15 * i) * sine),
            67 - 30 * sine * sine,
            a + Math.PI * t * t * (3 - 2 * t),
          );
        });
      const front = turn(1);
      const seam = i === 5 ? 20 : 60;
      // Parameterize the closed curve from its end-turn crown, keeping the
      // arbitrary SVG seam away from the embedded slot sides.
      const smooth = [
        ...front.slice(seam),
        ...turn(-1, true),
        ...front.slice(0, seam + 1),
      ];
      const route = `coil.${i}`;
      const radius = 1.1;
      routes.push({ points: smooth, radius });
      for (const shape of R.route(route, smooth, radius, {
        closed: true,
        piece: route,
      })) {
        shape.ground = true;
      }
      const material = phases[Math.floor(i / 2)];
      // Each slot side is one continuous round solid. Splitting it into short
      // screen-space tubes can alternate its painter order at the slot lip.
      for (const angle of [a, a + Math.PI]) {
        const origin = at(0, 67, angle);
        const frame = G.frameAlong(origin, [1, 0, 0]);
        R.put({
          name: `${route}.side.${angle}`,
          piece: route,
          at: origin,
          svg: `<g class="${material}">${k.solidSvg(G.disc(-90, 90, radius, frame, P), { tone: 'mid', crease: 'none' })}</g>`,
          shapes: [A.disc(frame, -90, 90, radius)],
        });
      }
      for (const sign of [-1, 1]) {
        for (const [chunk, piece] of tubePieces(turn(sign), radius, P, {
          caps: false,
          maxLength: 26,
        }).entries()) {
          R.put({
            name: `${route}.end.${sign}.${chunk}`,
            route,
            piece: route,
            chunk: chunk + (sign === 1 ? 1000 : 0),
            at: piece.mid,
            svg: `<g class="${material}">${tubeSvg(piece)}</g>`,
            shapes: [A.tube(piece.points, radius)],
          });
        }
      }
    }
    // Insulated sleeve and three electrically separate continuous slip rings.
    ring('slip-sleeve', 160, 207, 17.5, 25, 'rotor-insulation');
    for (let i = 0; i < 3; i++) {
      ring(
        `slip-ring.${i}`,
        164 + 14 * i,
        172 + 14 * i,
        25,
        34,
        'rotor-copper',
      );
    }
    if (checking) {
      for (const { points, radius } of routes) {
        for (const point of points) {
          if (Math.abs(point[0]) > 90 + radius) continue;
          const r = Math.hypot(point[1], point[2]);
          const angle = Math.atan2(point[2], point[1]);
          const nearest = Math.round(angle / slotAngle) * slotAngle;
          assert(r > 60 + radius, 'Winding intersects the yoke');
          assert(
            r * Math.sin(gap - Math.abs(angle - nearest)) > radius,
            'Winding leaves its slot',
          );
        }
      }
    }
  }

  A.settle(R, P, { step: 1.5 });
  // The rotor is held in a fixed teaching pose, so each solid is a display root.
  // No explode translation is used: hiding steel changes visibility only.
  A.auditOrExit(R, P);
  if (type === 'cage' && checking) {
    const cage = A.recorder(P);
    cage.items = R.items.filter((item) => item.svg.includes('rotor-copper'));
    cage.solids = R.solids.filter(
      (shape) =>
        shape.name.startsWith('bar.') || shape.name.startsWith('end-ring.'),
    );
    A.settle(cage, P, { step: 1.5 });
    A.auditOrExit(cage, P);
  }
  console.log(`Built ${type} rotor: ${R.items.length} geometry pieces.`);
  return `<g data-rotor="${type}">${R.items
    .sort((a, b) => a.key - b.key)
    .map((item) => item.svg)
    .join('')}</g>`;
}

const drawing = `<svg class="iso-svg rotor-drawing" viewBox="100 40 560 310" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
${rotor('cage')}${rotor('wound')}
</svg>`;
writeFileSync(
  new URL('../public/induction-rotor.svg', import.meta.url),
  drawing,
);
