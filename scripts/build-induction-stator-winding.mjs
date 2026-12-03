import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import {
  coilSlots,
  poleCount,
  windingExamples,
} from '../public/induction-stator-winding-model.mjs';
import * as anatomy from './anatomy-kit/iso-kit.mjs';
import * as audit from './anatomy-kit/audit.mjs';
import { disc, frameAlong } from './anatomy-kit/lathe.mjs';
import { tubePieces, tubeSvg } from './anatomy-kit/tube.mjs';

// Teaching proportions: semi-closed punched slots and an enlarged sheet thickness.
const sheetCount = 24;
const thickness = 2.8;
const stackHeight = sheetCount * thickness;
const firstSlot = (-175 * Math.PI) / 180;
const outerRadius = 144;
const boreRadius = 84;
const layers = {
  single: { from: 103.5, to: 103.5, radius: 4.7 },
  double: { from: 100, to: 107, radius: 3.3 },
};
const checking = process.argv.includes('--audit');
const width = 684;
const height = 420;
const outer = anatomy.circleRing(0, 0, outerRadius, 144);
const projection = anatomy.fitProjection(
  [0, 142].flatMap((z) => outer.map(([x, y]) => [x, y, z])),
  width - 140,
  height,
  { pad: 25, azimuth: 43, elevation: 33 },
);
const faceProjection = anatomy.fitProjection(
  outer.map(([x, y]) => [x, y, 0]),
  width - 140,
  height,
  { pad: 25, azimuth: 43, elevation: 90 },
);
const viewer = anatomy.towardViewer(projection);
const slotProfile = [
  [boreRadius, -4],
  [92, -4],
  [96, -8],
  [108, -9],
  [112, -6],
  [112, 6],
  [108, 9],
  [96, 8],
  [92, 4],
  [boreRadius, 4],
];

function atAngle(angle, radius, tangent = 0) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [radius * c - tangent * s, radius * s + tangent * c];
}

function edgesOf(outline) {
  return outline.map((start, index) => [
    start,
    outline[(index + 1) % outline.length],
  ]);
}

function visibleWalls(outline, inside) {
  return edgesOf(outline).flatMap(([a, b]) => {
    const direction = inside ? -1 : 1;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const facing = direction * (dy * viewer[0] - dx * viewer[1]);
    if (facing <= 0) return [];
    const light = (direction * (0.37 * dy + 0.93 * dx)) / Math.hypot(dx, dy);
    const tone = Math.min(3, Math.floor(2 + 2 * light));
    const shade = inside ? Math.max(0, tone - 1) : tone;
    return [
      {
        a,
        b,
        shade,
        depth: anatomy.depthOf(
          [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0],
          projection,
        ),
      },
    ];
  });
}

const outerEdges = visibleWalls(outer, false);
const firstEdge = outerEdges.findIndex(
  (edge, index) => outerEdges.at(index - 1).b !== edge.a,
);
const orderedArc = [
  ...outerEdges.slice(firstEdge),
  ...outerEdges.slice(0, firstEdge),
];
const rim = [orderedArc[0].a, ...orderedArc.map(({ b }) => b)];

function extrusion(bore, depth, withSeams = false) {
  const innerWalls = visibleWalls(bore, true).sort((a, b) => a.depth - b.depth);
  const inner = innerWalls
    .map(({ a, b, shade }) => {
      const path = anatomy.pathOf(
        [
          anatomy.iso([...a, 0], projection),
          anatomy.iso([...b, 0], projection),
          anatomy.iso([...b, depth], projection),
          anatomy.iso([...a, depth], projection),
        ],
        true,
      );
      return `<path class="sheet-wall" data-shade="${shade}" d="${path}"/>`;
    })
    .join('');
  const rimPath = anatomy.pathOf(
    [
      ...rim.map((point) => anatomy.iso([...point, 0], projection)),
      ...rim
        .slice()
        .reverse()
        .map((point) => anatomy.iso([...point, depth], projection)),
    ],
    true,
  );
  const outerWall = `<path class="stack-wall" d="${rimPath}"/>`;
  const seams = withSeams
    ? Array.from({ length: sheetCount - 1 }, (_, index) =>
        anatomy.onTop(rim, (index + 1) * thickness, projection),
      ).join('')
    : '';
  const seamLines = seams
    ? `<path class="iso-line sheet-seams" d="${seams}"/>`
    : '';
  return (
    inner +
    outerWall +
    seamLines +
    `<path class="sheet-face" d="${cap(bore, depth)}"/>`
  );
}

function cap(bore, z) {
  return (
    anatomy.onTop(outer, z, projection, true) +
    anatomy.onTop(bore, z, projection, true)
  );
}

function endTurn(from, to, { from: startRadius, to: endRadius }, rise, bow) {
  const top = stackHeight + 8;
  const arc = Array.from({ length: 81 }, (_, index) => {
    const t = index / 80;
    const sweep = t * t * (3 - 2 * t);
    const bend = Math.sin(Math.PI * t);
    const angle = from + (to - from) * sweep;
    const radius =
      startRadius + (endRadius - startRadius) * sweep + bow * bend ** 2;
    return [...atAngle(angle, radius), top + rise * bend];
  });
  return [
    [...atAngle(from, startRadius), stackHeight],
    ...arc,
    [...atAngle(to, endRadius), stackHeight],
  ];
}

function checkTurns(bore, routes, bundleRadius, recorder) {
  const bundles = routes.map((points) => audit.tube(points, bundleRadius));
  const core = audit.extruded(outer, 0, stackHeight, {
    cut: audit.extruded(
      bore,
      -2 * bundleRadius,
      stackHeight + 4 * bundleRadius,
    ),
  });
  for (const [index, points] of routes.entries()) {
    for (const point of points) {
      for (const [other, bundle] of bundles.entries()) {
        if (other !== index) {
          assert(audit.sdf(bundle, point) > bundleRadius, 'End turns cross');
        }
      }
      assert(audit.sdf(core, point) >= bundleRadius, 'Bundle touches the core');
    }
  }
  assert.equal(
    audit.depthOrder(recorder.items, projection, { skip: audit.sameRun })
      .problems.length,
    0,
  );
}

function winding(example, layer, slotAngleAt, bore) {
  const layerShape = layers[layer];
  const { radius } = layerShape;
  const slots = coilSlots(example, layer);
  if (checking && layer === 'single') {
    assert.equal(new Set(slots.flat()).size, slots.length * 2);
  }
  const routes = slots.map(([start, end], index) =>
    endTurn(
      slotAngleAt(start),
      slotAngleAt(end),
      layerShape,
      example.coilPitch === example.slotCount / poleCount
        ? 36
        : [26, 47][index],
      index === 0 ? -21 : 23,
    ),
  );
  const recorder = audit.recorder(projection);
  for (const [index, points] of routes.entries()) {
    const route = `coil-${index + 1}`;
    for (const [chunk, piece] of tubePieces(points, radius, projection, {
      caps: false,
      maxLength: 18,
    }).entries()) {
      recorder.put({
        name: `${route}.${chunk}`,
        route,
        piece: route,
        chunk,
        at: piece.mid,
        svg: `<g class="${route}">${tubeSvg(piece)}</g>`,
        shapes: [audit.tube(piece.points, radius)],
      });
    }
  }
  audit.settle(recorder, projection);
  if (checking) checkTurns(bore, routes, radius, recorder);
  const turns = recorder.items
    .sort((a, b) => a.key - b.key)
    .map(({ svg }) => svg)
    .join('');
  return `<g data-layer-model="${layer}" class="end-turns">${turns}</g>`;
}

function slotOccupancy(example, slotAngleAt, bore, camera, z) {
  function layerFace(layer, { from, to, radius }) {
    const radii = layer === 'double' ? [from, to] : [from];
    const clearance = audit.extruded(bore, -12, stackHeight + 24);
    if (checking && layer === 'double') {
      assert(to - from > 2 * radius, 'Layers overlap within the slot');
    }
    const slots = Array.from({ length: example.slotCount }, (_, index) => {
      const slot = index + 1;
      const sides = radii
        .map((radial, side) => {
          const [x, y] = atAngle(slotAngleAt(slot), radial);
          if (checking) {
            assert(
              -audit.sdf(clearance, [x, y, z]) > radius,
              'Coil side does not fit its slot',
            );
          }
          const section = anatomy.onTop(
            anatomy.circleRing(x, y, radius, 24),
            z,
            camera,
            true,
          );
          const center = anatomy.iso([x, y, z], camera);
          return `<path class="winding-side" data-side="${side + 1}" d="${section}"/>
<circle class="winding-side-highlight" cx="${center[0].toFixed(1)}" cy="${center[1].toFixed(1)}" r="1.1"/>`;
        })
        .join('');
      return `<g data-slot="${slot}">${sides}</g>`;
    }).join('');
    return `<g data-layer-model="${layer}" class="slot-occupancy">${slots}</g>`;
  }

  return Object.entries(layers)
    .map(([layer, geometry]) => layerFace(layer, geometry))
    .join('');
}

function stator(key, example) {
  const slotAngle = (2 * Math.PI) / example.slotCount;
  const slotAngleAt = (slot) => firstSlot + (slot - 1) * slotAngle;
  const mouthAngle = Math.atan2(4, boreRadius);
  const bore = Array.from({ length: example.slotCount }, (_, index) => {
    const angle = slotAngleAt(index + 1);
    const toothArc = Array.from({ length: 4 }, (_, step) => {
      const t = (step + 1) / 5;
      const toothAngle = angle + mouthAngle + t * (slotAngle - 2 * mouthAngle);
      return atAngle(toothAngle, Math.hypot(boreRadius, 4));
    });
    return [
      ...slotProfile.map(([radius, tangent]) =>
        atAngle(angle, radius, tangent),
      ),
      ...toothArc,
    ];
  }).flat();
  const lifted = [stackHeight + 28, stackHeight + 66]
    .map((z) => {
      const shift = anatomy.screenRise(z, projection);
      return `<use href="#stator-sheet-${key}" transform="translate(0,-${shift.toFixed(3)})"/>`;
    })
    .join('');
  const turns = Object.keys(layers)
    .map((layer) => winding(example, layer, slotAngleAt, bore))
    .join('');
  const frontFace = [outer, bore]
    .map((outline) => anatomy.onTop(outline, 0, faceProjection, true))
    .join('');
  const slotNumbers = Array.from({ length: example.slotCount }, (_, index) => {
    const slot = index + 1;
    const [x, y] = anatomy.iso(
      [...atAngle(slotAngleAt(slot), 125), 0],
      faceProjection,
    );
    return `<text class="end-face-slot-number" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${slot}</text>`;
  }).join('');
  return `<g data-pitch-model="${key}">
<defs><g id="stator-sheet-${key}">${extrusion(bore, thickness)}</g></defs>
<g class="isometric-core">
<path class="iso-halo" fill-rule="evenodd" d="${cap(bore, -2)}"/>
${extrusion(bore, stackHeight, true)}
<g class="lifted-sheets">${lifted}</g>
${slotOccupancy(example, slotAngleAt, bore, projection, stackHeight)}
${turns}
</g>
<g class="end-face-core">
<path class="end-face-steel sheet-face" d="${frontFace}"/>
${slotOccupancy(example, slotAngleAt, bore, faceProjection, 0)}
${slotNumbers}
</g>
</g>`;
}

// The slot inset reuses the punched profile and turns the radial dimension
// upward so the inner (upper) layer is nearest the bore.
function slotDetail() {
  const slotZ = (radius) => 114 - radius;
  const length = 16;
  const outline = [
    [boreRadius, -19],
    ...slotProfile,
    [boreRadius, 19],
    [120, 19],
    [120, -19],
  ];
  const detail = anatomy.fitProjection(
    [-length, 0].flatMap((y) => outline.map(([r, x]) => [x, y, slotZ(r)])),
    154,
    148,
    { pad: 10, azimuth: 57, elevation: 24 },
  );
  const { cosA, cosE, sinE } = anatomy.cameraOf(detail);
  const point = ([r, x], y) => anatomy.iso([x, y, slotZ(r)], detail);
  const walls = edgesOf(outline)
    .flatMap(([a, b]) => {
      const dx = b[1] - a[1];
      const dz = a[0] - b[0];
      if (-dz * cosA * cosE + dx * sinE <= 0) return [];
      const d = anatomy.pathOf(
        [point(a, -length), point(b, -length), point(b, 0), point(a, 0)],
        true,
      );
      const shade = Math.min(3, Math.floor(2 + (dx - dz) / Math.hypot(dx, dz)));
      return [
        `<path class="detail-wall sheet-wall" data-shade="${shade}" d="${d}"/>`,
      ];
    })
    .join('');
  const front = anatomy.pathOf(
    outline.map((p) => point(p, 0)),
    true,
  );

  function bundle(at, radius, index) {
    const z = slotZ(at);
    const frame = frameAlong([0, 0, z], [0, 1, 0]);
    const jacket = disc(-length, 0.2, radius, frame, detail);
    const strandRadius = 0.21 * radius;
    const centers = [[0, 0], ...anatomy.circleRing(0, 0, radius * 0.52, 6)];
    const strands = centers
      .map(([x, dz]) => {
        const d = anatomy.pathOf(
          anatomy
            .circleRing(x, z + dz, strandRadius, 12)
            .map(([px, pz]) => anatomy.iso([px, 0.22, pz], detail)),
          true,
        );
        return `<path class="detail-strand" d="${d}"/>`;
      })
      .join('');
    return `<g class="detail-bundle coil-${index + 1}">${anatomy.solidSvg(jacket, { tone: 'hi' })}${strands}</g>`;
  }

  const innerLayer = (layers.double.from + layers.double.to) / 2;
  const insulation = anatomy.pathOf(
    [
      point([innerLayer, -7.8], -length),
      point([innerLayer, 7.8], -length),
      point([innerLayer, 7.8], 0),
      point([innerLayer, -7.8], 0),
    ],
    true,
  );
  return `<g class="slot-detail" transform="translate(503 104)">
<rect class="detail-panel" width="169" height="218" rx="11"/>
<text class="detail-title" x="84.5" y="26">定子槽局部</text>
<g transform="translate(8 34)">
${walls}
<g data-layer-model="single">${bundle(layers.single.from, layers.single.radius, 0)}</g>
<g data-layer-model="double">
${bundle(layers.double.to, layers.double.radius, 1)}
<path class="detail-insulation" d="${insulation}"/>
${bundle(layers.double.from, layers.double.radius, 0)}
</g>
<path class="detail-face" d="${front}"/>
</g>
<text class="detail-caption" data-layer-model="single" x="84.5" y="195">每槽 1 条线圈边</text>
<text class="detail-caption" data-layer-model="double" x="84.5" y="195">每槽 2 条线圈边</text>
</g>`;
}

const models = Object.entries(windingExamples)
  .map(([key, example]) => stator(key, example))
  .join('');
if (checking) {
  console.log(
    'Stator audit passed: all four configurations, full-slot occupancy clearance, and end-turn depth order.',
  );
}

const drawing = `<svg class="iso-svg stator-drawing" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
<linearGradient id="steel-rim">
  <stop stop-color="#627b7e"/>
  <stop offset=".27" stop-color="#769093"/>
  <stop offset=".65" stop-color="#9eb3b4"/>
  <stop offset=".89" stop-color="#b2c4c4"/>
  <stop offset="1" stop-color="#8ba5a7"/>
</linearGradient>
<radialGradient id="stator-end-face-steel">
  <stop offset=".58" stop-color="#a6bdbd"/>
  <stop offset=".78" stop-color="#e3ebe9"/>
  <stop offset="1" stop-color="#a5bdbb"/>
</radialGradient>
</defs>
<g class="stator-models">${models}</g>
${slotDetail()}
</svg>`;
writeFileSync(
  new URL('../public/induction-stator-winding.svg', import.meta.url),
  drawing,
);
