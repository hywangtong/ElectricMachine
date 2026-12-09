import { referral } from './induction-equivalent-referral-model.mjs';
import { PHASES, TURN } from './induction-rotating-field-model.mjs';

const $ = (id) => document.getElementById(id);
const winding = document.body.dataset.factor === 'winding';
const motor = $('motor').getContext('2d');
const ink = '#234c43';
const steel = '#dce5dc';
const copper = '#b97527';
const secondary = '#317c9b';
const flux = '#a52d50';
const stage = 4;
const part = () => {};
const showDifference = () => false;
let time = 0.8;
let rotorPosition = 0;
let previous;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let data;
const fmt = (value) => Number(value.toFixed(2)).toString();

function circuit(d, after, id) {
  const referred = winding && after;
  const actual = !winding && !after;
  const prime = referred ? '′' : '';
  const emf = actual ? 'E₂ₛ' : `E₂${prime}`;
  const current = actual ? 'İ₂ₛ' : `İ₂${prime}`;
  const r = referred
    ? d.referredResistance
    : actual || winding
      ? d.r2
      : d.equivalentResistance;
  const x = referred ? d.referredReactance : actual ? d.x2s : d.x2;
  const e = referred ? d.e1 : actual ? d.e2s : d.e2;
  const i = referred ? d.referredCurrent : d.i2;
  const rotorFrequency = actual ? `f₂ = sf₁ = ${fmt(d.f2)} Hz` : 'f₁ = 50 Hz';
  const label = after
    ? winding
      ? '折算后 · 与定子相同的绕组'
      : '折算后 · 同频静止等效转子'
    : winding
      ? '折算前 · 实际堵转转子'
      : '折算前 · 实际旋转转子';
  return `<svg viewBox="0 0 700 220" role="img" aria-labelledby="${id}-title">
    <title id="${id}-title">${label}，定子频率50 Hz，转子${rotorFrequency}，${emf}=${fmt(e)} V，电流${fmt(i)} A</title>
    <text class="state" x="8" y="22">${label}</text>
    <g class="wire"><path d="M42 68H112 M154 68H197 M269 68H318V91 c-20 0 -20 16 0 16 c-20 0 -20 16 0 16 c-20 0 -20 16 0 16 V185H42"/>
    <rect x="112" y="60" width="42" height="16"/><path d="M197 68c0 -18 18 -18 18 0c0 -18 18 -18 18 0c0 -18 18 -18 18 0c0 -18 18 -18 18 0"/>
    <circle cx="42" cy="68" r="3" fill="white"/><circle cx="42" cy="185" r="3" fill="white"/>
    <path d="M341 87V150 M351 87V150" stroke="#9ab5a5"/></g>
    <g class="wire rotor-wire"><path d="M374 91V68H407 M479 68H527 M569 68H663V185H374V139 c20 0 20 -16 0 -16 c20 0 20 -16 0 -16 c20 0 20 -16 0 -16"/>
    <path d="M407 68c0 -18 18 -18 18 0c0 -18 18 -18 18 0c0 -18 18 -18 18 0c0 -18 18 -18 18 0"/><rect x="527" y="60" width="42" height="16"/></g>
    <g fill="#b46436"><path d="M76 68l-9 -5v10Z"/><path d="M613 68l9 -5v10Z"/></g>
    <text x="133" y="50">R₁</text><text x="231" y="41">jX₁</text><text x="81" y="51">İ₁</text>
    <text x="22" y="129">U₁</text><text x="22" y="83">+</text><text x="22" y="179">−</text>
    <text x="295" y="123">Ė₁</text><text x="295" y="96">−</text><text x="295" y="152">+</text>
    <text class="rotor-label" x="400" y="96">−</text><text class="rotor-label" x="400" y="152">+</text>
    <text class="rotor-label" x="443" y="41">j${actual ? 'sX₂' : `X₂${prime}`}</text>
    <text class="rotor-label" x="548" y="50">${!winding && after ? 'R₂/s' : `R₂${prime}`}</text><text class="rotor-label" x="616" y="51">${current}</text>
    <ellipse cx="173" cy="128" rx="83" ry="24" fill="#367b65"/><text class="frequency" x="173" y="136">f₁ = 50 Hz</text>
    <ellipse cx="533" cy="128" rx="116" ry="24" fill="#b36d33"/><text class="frequency" x="533" y="136">${rotorFrequency}</text>
    <text class="small" x="173" y="173">E₁ = ${fmt(d.e1)} V</text><text class="small rotor-label" x="533" y="173">${emf} = ${fmt(e)} V · ${fmt(i)} A</text>
    <text class="small" x="173" y="211">m₁ = 3 · k<tspan baseline-shift="sub" font-size="11">w1</tspan>N₁</text>
    <text class="small rotor-label" x="533" y="211">${winding ? (referred ? 'm₁ = 3 · kw₁N₁' : 'm₂ = 3 · kw₂N₂') : `${!after ? 'sX₂' : 'X₂'} = ${fmt(x)} Ω · ${after ? 'R₂/s' : 'R₂'} = ${fmt(r)} Ω`}</text>
  </svg>`;
}
function wave(amplitude, frequency) {
  return Array.from(
    { length: 601 },
    (_, j) =>
      `${j ? 'L' : 'M'}${8 + j} ${(40 - 32 * amplitude * Math.sin((TURN * frequency * 0.1 * j) / 600)).toFixed(2)}`,
  ).join(' ');
}
function update() {
  data = referral(
    winding ? 1 : Number($('slip').value),
    winding ? Number($('ke').value) : 1,
  );
  $('before-circuit').innerHTML = circuit(data, false, 'before');
  $('after-circuit').innerHTML = circuit(data, true, 'after');
  if (winding) {
    $('ke-value').textContent = data.ke.toFixed(1);
    $('readout').textContent = `E₁ = ${fmt(data.e1)} V · E₂ = 100 V`;
  } else {
    $('slip-value').textContent = data.s.toFixed(2);
    $('motor-state').textContent =
      data.s === 1 ? '堵转' : `n = ${Math.round(3000 * (1 - data.s))} r/min`;
    $('readout').textContent =
      `E₂ₛ = ${fmt(data.e2s)} V · f₂ = ${fmt(data.f2)} Hz`;
    $('stator-wave').setAttribute('d', wave(1, 50));
    $('rotor-wave').setAttribute('d', wave(data.s, data.f2));
  }
  drawMotor((time * TURN) / 5);
}
function path(ctx, points, color = ink, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function text(ctx, value, x, y, color = ink, size = 17) {
  ctx.fillStyle = color;
  ctx.font = `500 ${size}px 'Segoe UI', 'Microsoft YaHei', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}
function circle(ctx, x, y, radius, fill, stroke = ink) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TURN);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function arrow(ctx, x, y, angle, color, size = 8) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  path(
    ctx,
    [
      [-size, -size / 2],
      [0, 0],
      [-size, size / 2],
    ],
    color,
    2.5,
  );
  ctx.restore();
}
function dots(ctx, points, current, color, axis = 0) {
  if (Math.abs(current) < 0.04) return;
  const lengths = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  // Integral of sinusoidal current: particles reverse smoothly each half-cycle.
  const offset = -Math.cos((time * TURN) / 5 - axis) * 35;
  for (
    let distance = ((offset % 44) + 44) % 44;
    distance < total;
    distance += 44
  ) {
    let left = distance;
    for (let i = 0; i < lengths.length; i++) {
      if (left <= lengths[i]) {
        const f = left / lengths[i];
        const x = points[i][0] + f * (points[i + 1][0] - points[i][0]);
        const y = points[i][1] + f * (points[i + 1][1] - points[i][1]);
        circle(ctx, x, y, 3.2, color, color);
        break;
      }
      left -= lengths[i];
    }
  }
}
function resistor(ctx, x, y, color) {
  ctx.fillStyle = '#fffefa';
  ctx.fillRect(x - 9, y, 18, 45);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 9, y, 18, 45);
}
function side(ctx, x, y, value, color, radius = 11) {
  circle(ctx, x, y, radius, '#fffefa', color);
  if (value > 0.04) circle(ctx, x, y, 3.3, color, color);
  if (value < -0.04) {
    path(
      ctx,
      [
        [x - 4, y - 4],
        [x + 4, y + 4],
      ],
      color,
    );
    path(
      ctx,
      [
        [x + 4, y - 4],
        [x - 4, y + 4],
      ],
      color,
    );
  }
}
function drawMotor(angle) {
  const ctx = motor;
  ctx.clearRect(0, 0, 674, 340);
  const cx = 186;
  const cy = 169;
  const idealNoLoad = false;
  const rotorAngle = rotorPosition;
  part(ctx, 'core');
  circle(ctx, cx, cy, 140, steel, '#91aa99');
  circle(ctx, cx, cy, 103, '#fffefa', '#a9bbb0');
  circle(ctx, cx, cy, 89, '#d6e0d3', '#91aa99');
  circle(ctx, cx, cy, 16, '#adbbb1', '#91aa99');
  if (true) {
    path(
      ctx,
      [
        [cx, cy],
        [cx + 13 * Math.cos(rotorAngle), cy - 13 * Math.sin(rotorAngle)],
      ],
      ink,
      3,
    );
  }
  text(ctx, '定子铁芯', 95, 29, ink, 15);
  text(ctx, '转子铁芯', 140, 170, ink, 12);
  text(ctx, '气隙', 333, 266, ink, 15);
  path(
    ctx,
    [
      [319, 258],
      [277, 218],
    ],
    '#91aa99',
  );
  if (stage >= 2) {
    part(ctx, 'field');
    // Draw proper closed loops across the rotor, returning around the stator yoke.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-angle);
    for (const offset of [-20, 20]) {
      ctx.beginPath();
      const entry = Math.asin(offset / 127);
      const edge = Math.sqrt(127 ** 2 - offset ** 2);
      ctx.moveTo(-edge, offset);
      ctx.lineTo(edge, offset);
      ctx.arc(0, 0, 127, entry, Math.PI - entry, offset < 0);
      ctx.closePath();
      ctx.strokeStyle = flux;
      ctx.lineWidth = 2.3;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      arrow(ctx, 35, offset, 0, flux);
      arrow(ctx, 0, offset > 0 ? 127 : -127, Math.PI, flux);
    }
    text(ctx, 'N', -71, -5, flux, 18);
    text(ctx, 'S', 71, -5, flux, 18);
    ctx.restore();
  }
  PHASES.forEach(({ angle: axis, color, name }, index) => {
    const current = stage ? Math.cos(angle - axis) : 0;
    const induced =
      !idealNoLoad && stage >= 3 ? Math.sin(angle - rotorAngle - axis) : 0;
    for (const sign of [-1, 1]) {
      const a = axis + (sign * Math.PI) / 2;
      part(ctx, 'primary');
      side(
        ctx,
        cx + 121 * Math.cos(a),
        cy - 121 * Math.sin(a),
        sign * current,
        color,
      );
      part(ctx, 'secondary');
      const rotorSide = a + rotorAngle;
      side(
        ctx,
        cx + 70 * Math.cos(rotorSide),
        cy - 70 * Math.sin(rotorSide),
        stage === 4 ? sign * induced : 0,
        color,
        9,
      );
    }
    part(ctx, 'primary');
    text(
      ctx,
      name,
      cx + 147 * Math.cos(axis + Math.PI / 2),
      cy - 147 * Math.sin(axis + Math.PI / 2),
      color,
      16,
    );
    const x = 415 + index * 70;
    // Dashed end connections belong to the winding outside this cross-section.
    part(ctx, 'secondary');
    const terminalAngle = axis + rotorAngle + Math.PI / 2;
    const start = [
      cx + 70 * Math.cos(terminalAngle),
      cy - 70 * Math.sin(terminalAngle),
    ];
    const finish = [
      cx - 70 * Math.cos(terminalAngle),
      cy + 70 * Math.sin(terminalAngle),
    ];
    ctx.save();
    ctx.globalAlpha *= 0.48;
    ctx.setLineDash([3, 4]);
    path(ctx, [start, [284, 133 + index * 17]], color, 1.3);
    path(ctx, [finish, [cx, cy]], color, 1.3);
    ctx.restore();
    circle(ctx, cx, cy, 3, ink, ink);
    // Wiring is unfolded: three rotor free ends, three insulated rings, stationary brushes.
    part(ctx, 'load');
    const lead = [
      [284, 133 + index * 17],
      [x, 133 + index * 17],
      [x, 191],
    ];
    path(ctx, lead, color, 1.8);
    ctx.beginPath();
    ctx.ellipse(x, 197, 18, 11, 0, 0, TURN);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#53655e';
    ctx.fillRect(x - 7, 207, 14, 11);
    path(
      ctx,
      [
        [x, 218],
        [x, 231],
      ],
      color,
    );
    // Switch drawn vertically with a visible open gap.
    path(
      ctx,
      [
        [x, 231],
        [stage === 4 ? x : x + 13, 257],
      ],
      color,
    );
    path(
      ctx,
      [
        [x, 257],
        [x, 269],
      ],
      color,
    );
    path(
      ctx,
      [
        [x, 269],
        [x, 314],
      ],
      color,
      3,
    );
    path(
      ctx,
      [
        [x, 314],
        [x, 327],
        [415, 327],
      ],
      color,
    );
    if (stage === 4) dots(ctx, [...lead, [x, 327]], induced, color, axis);
    if (stage >= 3) {
      part(ctx, 'emf');
      text(
        ctx,
        idealNoLoad ? `e₂${name} = 0` : `e₂${name} ${induced >= 0 ? '+' : '−'}`,
        x + 12,
        178,
        color,
        13,
      );
    }
  });
  part(ctx, 'wave');
  text(
    ctx,
    idealNoLoad ? '定子励磁电流 i₀ ≠ 0' : '三相电源 → 定子 A / B / C',
    503,
    22,
    copper,
    17,
  );
  PHASES.forEach(({ color, angle: axis }, index) => {
    const x = 401 + index * 78;
    path(
      ctx,
      [
        [x, 48],
        [x + 60, 48],
      ],
      '#c5d3c8',
    );
    const points = Array.from({ length: 41 }, (_, i) => [
      x + i * 1.5,
      48 - (stage ? 12 * Math.cos(angle + (i * TURN) / 40 - axis) : 0),
    ]);
    path(ctx, points, color, 2);
  });
  part(ctx, 'field');
  text(
    ctx,
    idealNoLoad
      ? 'n = n₀ · s = 0 · f₂ = 0'
      : stage >= 2
        ? `n₀ = 3000 r/min · n = ${Math.round(3000 * (1 - data.s))}`
        : '三相对称绕组 · 两极',
    502,
    82,
    flux,
    17,
  );
  part(ctx, 'secondary');
  if (!showDifference()) {
    text(
      ctx,
      idealNoLoad
        ? '理想稳态 · 忽略机械损耗 · T = 0'
        : '转子 Y 接 · 三端引出（展开）',
      496,
      112,
      ink,
      15,
    );
  }
  part(ctx, 'load');
  text(ctx, '三只滑环', 628, 196, copper, 15);
  text(ctx, '电刷', 612, 218, ink, 14);
  text(ctx, '短接', 611, 291, secondary, 18);
  if (idealNoLoad) text(ctx, 'i₂ = 0', 622, 246, secondary, 15);
  part(ctx, 'secondary');
  text(
    ctx,
    idealNoLoad
      ? '转子与磁场同速旋转 → 转子磁链不变'
      : '外圈：定子绕组 / 内圈：一层转子绕组',
    186,
    330,
    '#657c6e',
    12,
  );
}

const play = $('play');
function updatePlay() {
  play.textContent = playing ? '暂停动画' : '继续动画';
  play.setAttribute('aria-pressed', String(!playing));
}
play.addEventListener('click', () => {
  playing = !playing;
  updatePlay();
});
for (const input of document.querySelectorAll('input'))
  input.addEventListener('input', update);
document.querySelectorAll('[data-slip]').forEach((button) =>
  button.addEventListener('click', () => {
    $('slip').value = button.dataset.slip;
    update();
  }),
);
function animate(now) {
  const dt =
    previous === undefined ? 0 : Math.min((now - previous) / 1000, 0.05);
  previous = now;
  if (playing && !document.hidden) {
    time += dt;
    rotorPosition += ((dt * TURN) / 5) * (1 - data.s);
    drawMotor((time * TURN) / 5);
  }
  requestAnimationFrame(animate);
}
update();
updatePlay();
requestAnimationFrame(animate);
// Keep control keys and horizontal slider gestures inside the lesson.
document.addEventListener('keydown', (event) => {
  if (event.target.closest('input, select, button')) return;
  if (
    window.parent === window ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return;
  if (
    ![
      'ArrowRight',
      'ArrowLeft',
      'ArrowUp',
      'ArrowDown',
      'PageDown',
      'PageUp',
      'Home',
      'End',
      ' ',
      'f',
      'F',
      'm',
      'M',
      'Escape',
    ].includes(event.key)
  )
    return;
  event.preventDefault();
  window.parent.document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key: event.key, bubbles: true }),
  );
});
let touchStart;
document.addEventListener(
  'touchstart',
  (event) => {
    touchStart = event.target.closest('input, select, button')
      ? null
      : event.touches[0];
  },
  { passive: true },
);
document.addEventListener(
  'touchend',
  (event) => {
    if (!touchStart || window.parent === window) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) <= 60 || Math.abs(dx) <= 1.5 * Math.abs(dy)) return;
    window.parent.document.body.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: dx < 0 ? 'ArrowRight' : 'ArrowLeft',
        bubbles: true,
      }),
    );
  },
  { passive: true },
);
function resize() {
  document.documentElement.style.setProperty(
    '--lesson-scale',
    Math.min(innerWidth / 1444, innerHeight / 744),
  );
}
window.addEventListener('resize', resize);
resize();
