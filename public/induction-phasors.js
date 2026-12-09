const steps = [
  [
    '选定感应电动势为基准',
    'Ė₁ = Ė₂′ = E₁∠0°',
    '绕组和频率折算后，两个感应电动势重合。从原点画一支水平向右的相量。',
  ],
  [
    '画出折算后的转子电流',
    'İ₂′ = Ė₂′ / (R₂′/s + jX₂′)',
    '转子支路含漏抗，İ₂′ 滞后于 Ė₂′。拖动滑块，观察滑差增大时，R₂′/s 减小，滞后角 φ₂ 增大。',
  ],
  [
    '合成转子支路电压',
    'Ė₂′ = (R₂′/s)İ₂′ + jX₂′İ₂′',
    '从原点沿 İ₂′ 画等效电阻压降，再逆时针转 90° 接上漏抗压降。两段首尾相接，终点落在 Ė₂′ 的箭头端。',
  ],
  [
    '画出励磁支路电流',
    'İ₀ = −Ė₁ / (R₀ + jX₀)',
    '按电路标出的极性，励磁支路上端对下端的电压为 −Ė₁。İ₀ 滞后于 −Ė₁，指向图中左上方。',
  ],
  [
    '合成定子电流',
    'İ₁ = İ₀ + (−İ₂′)',
    '把 İ₂′ 反向得到 −İ₂′，再与 İ₀ 作平行四边形。对角线就是定子电流 İ₁。',
  ],
  [
    '画出定子感应电动势的反向量',
    '−Ė₁ 与 Ė₁ 等长反向',
    '从原点沿水平线向左画出 −Ė₁。从它的箭头端开始接定子阻抗压降。',
  ],
  [
    '接上定子电阻和漏抗压降',
    'R₁İ₁ ∥ İ₁，jX₁İ₁ ⟂ İ₁',
    '先画与 İ₁ 同向的电阻压降，再把 İ₁ 逆时针转 90°，沿该方向画漏抗压降。',
  ],
  [
    '合成定子端电压',
    'U̇₁ = −Ė₁ + R₁İ₁ + jX₁İ₁',
    '从原点连到定子漏抗压降的箭头端，得到 U̇₁。拖动滑块可比较不同滑差下的完整相量图。',
  ],
];

const zero = [0, 0];
const add = ([x, y], [a, b]) => [x + a, y + b];
const scale = ([x, y], factor) => [x * factor, y * factor];
const rotate = ([x, y]) => [-y, x];
const midpoint = (start, end) => scale(add(start, end), 0.5);
const screen = ([x, y]) => [400 + x, 212 - y];

// Illustrative per-phase impedances in p.u. on the same base.
function solvePhasors(slip) {
  const [r1, x1] = [0.24, 0.52];
  const [r0, x0] = [0.42, 3.6];
  const r2 = 0.44 / slip;
  const x2 = 0.7;

  // Solve with E1 = 1∠0°, then scale all phasors to keep |U1| = 1 p.u.
  const e1 = [1, 0];
  const i2 = scale([r2, -x2], 1 / (r2 ** 2 + x2 ** 2));
  const i0 = scale([-r0, x0], 1 / (r0 ** 2 + x0 ** 2));
  const i1 = add(i0, scale(i2, -1));
  const rotorCorner = scale(i2, r2);
  const statorCorner = add(scale(e1, -1), scale(i1, r1));
  const u1 = add(statorCorner, scale(rotate(i1), x1));
  const gain = 1 / Math.hypot(...u1);
  return {
    voltage: [e1, rotorCorner, statorCorner, u1].map((p) => scale(p, gain)),
    current: [i2, i0, i1].map((p) => scale(p, gain)),
    angle: Math.atan2(i2[1], i2[0]),
    r2,
  };
}

function segment(start, end) {
  const [x1, y1] = screen(start);
  const [x2, y2] = screen(end);
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
}

function vector(step, color, start, end, label, position) {
  const [tipX, tipY] = screen(end);
  const [x, y] = screen(position);
  const [dx, dy] = add(end, scale(start, -1));
  const degrees = (Math.atan2(-dy, dx) * 180) / Math.PI;
  const arrowScale = Math.min(1, Math.hypot(dx, dy) / 16);
  return `<g class="vector ${color}" data-step="${step}">
    ${segment(start, end)}
    <polygon points="0,0 -12,-5 -12,5"
      transform="translate(${tipX} ${tipY}) rotate(${degrees}) scale(${arrowScale})" />
    <text x="${x}" y="${y}">${label}</text>
  </g>`;
}

function angleArc(angle, i2) {
  const radius = 44;
  const [x, y] = screen([radius, 0]);
  const arcEnd = [radius * Math.cos(angle), radius * Math.sin(angle)];
  const [tipX, tipY] = screen(arcEnd);
  const extension = Math.hypot(...i2) < radius;
  return `<g class="angle secondary" data-step="1">
    <path d="M${x} ${y} A${radius} ${radius} 0 0 1 ${tipX} ${tipY}" />
    <text x="${x + 13}" y="${y - 12}">φ₂</text>
    ${extension ? `<g class="construction">${segment(i2, arcEnd)}</g>` : ''}
  </g>`;
}

const plot = document.getElementById('vectors');
const circuitMarks = document.querySelectorAll('.phasor-circuit [data-step]');
const slipControl = document.getElementById('load-angle');
const slipStatus = document.getElementById('load-status');
const count = document.getElementById('step-count');
const title = document.getElementById('step-title');
const formula = document.getElementById('step-formula');
const detail = document.getElementById('step-detail');
const previous = document.getElementById('previous-step');
const next = document.getElementById('next-step');
let active = 0;

function highlightStep(marks) {
  for (const mark of marks) {
    const step = Number(mark.dataset.step);
    mark.classList.toggle('is-shown', step <= active);
    mark.classList.toggle('is-current', step === active);
  }
}

function drawPhasors({ voltage, current, angle }) {
  const [e1, rotorCorner, statorCorner, u1] = voltage.map((p) => scale(p, 322));
  const [i2, i0, i1] = current.map((p) => scale(p, 230));
  const negativeI2 = scale(i2, -1);
  const negativeE1 = scale(e1, -1);

  plot.innerHTML = [
    angleArc(angle, i2),
    `<g class="construction excitation" data-step="4">${segment(negativeI2, i1)}</g>`,
    `<g class="construction secondary" data-step="4">${segment(i0, i1)}</g>`,
    vector(0, 'emf', zero, e1, 'Ė₁ = Ė₂′', add(e1, [-15, 20])),
    vector(
      2,
      'reference',
      zero,
      rotorCorner,
      '(R₂′/s)İ₂′',
      add(midpoint(zero, rotorCorner), [48, -84]),
    ),
    vector(
      2,
      'primary',
      rotorCorner,
      e1,
      'jX₂′İ₂′',
      add(midpoint(rotorCorner, e1), [81, -54]),
    ),
    vector(1, 'secondary', zero, i2, 'İ₂′', add(midpoint(zero, i2), [-8, -28])),
    vector(3, 'excitation', zero, i0, 'İ₀', add(i0, [21, 15])),
    vector(
      4,
      'secondary',
      zero,
      negativeI2,
      '−İ₂′',
      add(negativeI2, [-29, 19]),
    ),
    vector(4, 'reference', zero, i1, 'İ₁', add(i1, [-20, 15])),
    vector(5, 'emf', zero, negativeE1, '−Ė₁', add(negativeE1, [80, 17])),
    vector(
      6,
      'reference',
      negativeE1,
      statorCorner,
      'R₁İ₁',
      add(midpoint(negativeE1, statorCorner), [22, 32]),
    ),
    vector(
      6,
      'primary',
      statorCorner,
      u1,
      'jX₁İ₁',
      add(midpoint(statorCorner, u1), [-34, 29]),
    ),
    vector(7, 'input', zero, u1, 'U̇₁', add(u1, [-4, -32])),
  ].join('');
  highlightStep(plot.querySelectorAll('[data-step]'));
}

function updateSlip() {
  const slip = slipControl.valueAsNumber;
  const readout = `s = ${slip.toFixed(2)}`;
  slipControl.setAttribute('aria-valuetext', readout);
  const phasors = solvePhasors(slip);
  const degrees = (-phasors.angle * 180) / Math.PI;
  slipStatus.textContent =
    active === 0 ? readout : `${readout}　·　φ₂ = ${degrees.toFixed(1)}°`;
  const equation = steps[active][1];
  formula.textContent =
    active === 1
      ? `${equation}\nR₂′/s = ${phasors.r2.toFixed(2)} p.u.`
      : equation;
  drawPhasors(phasors);
}

function selectStep(index) {
  active = index;
  highlightStep(circuitMarks);
  count.textContent = `第 ${active + 1} 步 / 共 ${steps.length} 步`;
  title.textContent = steps[active][0];
  detail.textContent = steps[active][2];
  previous.disabled = active === 0;
  next.textContent = active === steps.length - 1 ? '从头演示 ↺' : '下一步 →';
  updateSlip();
}

slipControl.addEventListener('input', updateSlip);
previous.addEventListener('click', () => {
  selectStep(active - 1);
  if (previous.disabled) next.focus();
});
next.addEventListener('click', () => selectStep((active + 1) % steps.length));
selectStep(0);
