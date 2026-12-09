import { PHASES, TURN } from './induction-rotating-field-model.mjs';

const transformer = document.getElementById('transformer').getContext('2d');
const motor = document.getElementById('motor').getContext('2d');
const buttons = [...document.querySelectorAll('[data-step]')];
const play = document.getElementById('play');
const ink = '#234c43';
const steel = '#dce5dc';
const copper = '#b97527';
const secondary = '#317c9b';
const flux = '#a52d50';
let stage = 4;
let time = 0.8;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let replayTime = null;
let previous;
let frame;
let motorMode = 'blocked';
const modeButtons = [...document.querySelectorAll('[data-motor-mode]')];
const matchRows = [...document.querySelectorAll('[data-match]')];
const matchingParts = {
  windings: ['primary', 'secondary'],
  'magnetic-load': ['core', 'field', 'load'],
  'field-frequency': ['field', 'wave', 'emf'],
};
let hoveredMatch = null;
let focusedMatch = null;
let difference = 'none';
const differenceButtons = [...document.querySelectorAll('[data-difference]')];
const differenceParts = {
  field: ['field'],
  'no-load': ['emf', 'secondary', 'load', 'field'],
  excitation: ['core', 'primary', 'supply', 'wave'],
  leakage: ['primary', 'secondary', 'core', 'leakage'],
  winding: ['primary', 'secondary'],
};
const differenceNotes = {
  field: [
    '① 交变磁场：磁场轴线固定，磁通大小及方向周期变化。',
    '① 旋转磁场：三相合成磁场以同步转速 n₀ 旋转。',
  ],
  'no-load': [
    '② 空载副边开路：E₂ ≠ 0，I₂ = 0；交变磁通仍交链二次绕组。',
    '② 实际空载 E₂ ≈ 0、I₂ ≈ 0；此图为理想空载，两者均为 0。',
  ],
  excitation: [
    '③ 铁芯无工作气隙，磁阻较小；空载电流通常约为额定电流的 2%～10%。',
    '③ 气隙增大磁阻，励磁电流较大；空载电流通常约为额定电流的 20%～30%。',
  ],
  leakage: [
    '④ 绕组紧密耦合，漏磁通和漏抗通常较小；紫色虚线为漏磁通 Φσ。',
    '④ 气隙、槽与端部等使漏磁及漏抗通常较大；紫色虚线只交链局部绕组。',
  ],
  winding: [
    '⑤ 整距集中绕组，可取绕组因数 k_w = 1。',
    '⑤ 通常采用短距、分布绕组；E ∝ N k_w Φ f，计算需计入绕组因数。',
  ],
};

function setDifference(next) {
  difference = next;
  differenceButtons.forEach((button) =>
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.difference === next),
    ),
  );
}

function showDifference() {
  return difference !== 'none' && !hoveredMatch && !focusedMatch;
}

function part(ctx, name) {
  const match = hoveredMatch ?? focusedMatch;
  const parts = match ? matchingParts[match] : differenceParts[difference];
  const highlighted = parts?.includes(name);
  ctx.globalAlpha = !parts || highlighted ? 1 : 0.16;
  ctx.shadowColor = '#dfaa42';
  ctx.shadowBlur = highlighted ? 5 : 0;
}

function updateMatch() {
  const match = hoveredMatch ?? focusedMatch;
  matchRows.forEach((row) => {
    row.dataset.active = String(row.dataset.match === match);
  });
  render();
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
function coil(ctx, x, color) {
  ctx.beginPath();
  ctx.moveTo(x, 112);
  for (let i = 0; i < 7; i++) {
    const y = 112 + i * 17;
    ctx.bezierCurveTo(x - 49, y + 2, x - 49, y + 17, x, y + 17);
    if (i < 6) ctx.bezierCurveTo(x + 46, y + 6, x + 46, y + 22, x, y + 17);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();
}
function switchPath(ctx, x, y, closed, color) {
  path(
    ctx,
    [
      [x - 14, y],
      [x + 14, closed ? y : y - 14],
    ],
    color,
    2.5,
  );
  circle(ctx, x - 14, y, 2, '#fffefa', color);
  circle(ctx, x + 14, y, 2, '#fffefa', color);
}
function drawTransformer(angle) {
  const ctx = transformer;
  ctx.clearRect(0, 0, 674, 340);
  const active = stage > 0;
  const value = active ? Math.sin(angle) : 0;
  const closed = stage === 4 && !['no-load', 'excitation'].includes(difference);
  part(ctx, 'core');
  ctx.fillStyle = steel;
  ctx.beginPath();
  ctx.roundRect(190, 60, 285, 218, 12);
  ctx.roundRect(245, 110, 175, 118, 5);
  ctx.fill('evenodd');
  text(ctx, '铁芯', 330, 263, '#697f70', 15);
  const input = [
    [217, 112],
    [75, 112],
    [75, 231],
    [217, 231],
  ];
  const output = [
    [447, 112],
    [520, 112],
  ];
  const load = [
    [548, 112],
    [591, 112],
    [591, 273],
    [447, 273],
    [447, 231],
  ];
  part(ctx, 'supply');
  path(ctx, input, active ? copper : '#aab9af');
  part(ctx, 'load');
  path(ctx, output, secondary);
  path(ctx, load, secondary);
  switchPath(ctx, 534, 112, closed, secondary);
  part(ctx, 'supply');
  circle(ctx, 75, 173, 24, '#fffefa', copper);
  text(ctx, '~', 75, 172, copper, 33);
  text(ctx, '交流电源 u₁', 82, 83, copper);
  part(ctx, 'load');
  resistor(ctx, 591, 164, secondary);
  text(ctx, 'RＬ', 631, 187, secondary);
  part(ctx, 'primary');
  coil(ctx, 217, copper);
  text(ctx, '一次绕组 N₁', 190, 309, copper);
  part(ctx, 'secondary');
  coil(ctx, 447, secondary);
  text(ctx, '二次绕组 N₂', 453, 309, secondary);
  part(ctx, 'supply');
  if (active)
    dots(
      ctx,
      input,
      ['no-load', 'excitation'].includes(difference) ? Math.cos(angle) : value,
      copper,
      ['no-load', 'excitation'].includes(difference) ? -Math.PI / 2 : 0,
    );
  part(ctx, 'field');
  if (stage >= 2) {
    ctx.save();
    ctx.strokeStyle = flux;
    ctx.globalAlpha *= 0.2 + 0.8 * Math.abs(Math.cos(angle));
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.roundRect(219, 84, 228, 169, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    const direction = Math.cos(angle) >= 0 ? 0 : Math.PI;
    arrow(ctx, 333, 84, direction, flux);
    arrow(ctx, 333, 253, direction + Math.PI, flux);
    ctx.restore();
    if (difference !== 'winding') {
      text(ctx, 'Φ = Φₘ cos ωt', 332, 152, flux, 18);
      text(ctx, '轴线固定，方向交变', 332, 183, flux, 15);
    }
  }
  if (stage >= 3) {
    part(ctx, 'emf');
    text(
      ctx,
      difference === 'no-load' ? 'E₂ ≠ 0；I₂ = 0' : 'e₂ ∝ −dΦ/dt',
      536,
      44,
      secondary,
      18,
    );
    arrow(
      ctx,
      490,
      175,
      value >= 0 ? -Math.PI / 2 : Math.PI / 2,
      secondary,
      15 * Math.abs(value) + 3,
    );
    text(ctx, 'e₂', 512, 178, secondary);
  }
  if (closed) {
    part(ctx, 'load');
    dots(ctx, [...output, ...load], value, secondary);
    text(ctx, 'i₂', 560, 247, secondary, 20);
  }
  drawDifference(ctx, false, angle);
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
  const idealNoLoad = motorMode === 'no-load';
  const rotorAngle = idealNoLoad && stage > 0 ? angle : 0;
  part(ctx, 'core');
  circle(ctx, cx, cy, 140, steel, '#91aa99');
  circle(ctx, cx, cy, 103, '#fffefa', '#a9bbb0');
  circle(ctx, cx, cy, 89, '#d6e0d3', '#91aa99');
  circle(ctx, cx, cy, 16, '#adbbb1', '#91aa99');
  if (idealNoLoad) {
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
    const induced = !idealNoLoad && stage >= 3 ? Math.sin(angle - axis) : 0;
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
    resistor(ctx, x, 269, color);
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
        ? '恒幅旋转磁场 · n₀'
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
  text(ctx, 'Rext', 611, 291, secondary, 18);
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
  drawDifference(ctx, true, angle);
}

function drawDifference(ctx, isMotor, angle) {
  if (!showDifference()) return;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  const gold = '#ad6c0b';
  if (difference === 'field') {
    text(
      ctx,
      isMotor ? '旋转磁场' : '交变磁场',
      isMotor ? 500 : 333,
      isMotor ? 106 : 209,
      gold,
      19,
    );
  } else if (difference === 'no-load') {
    text(
      ctx,
      isMotor ? '无相对运动 → 转子 E₂ = 0' : '副边开路 → I₂ = 0',
      isMotor ? 500 : 531,
      isMotor ? 106 : 84,
      gold,
      16,
    );
  } else if (difference === 'excitation') {
    // Both range bars share a 0–30% rated-current scale; they are not instantaneous readings.
    const y = isMotor ? 124 : 101;
    ctx.fillStyle = '#e8e3d4';
    ctx.fillRect(420, y, 160, 7);
    ctx.fillStyle = gold;
    ctx.fillRect(
      420 + (160 * (isMotor ? 20 : 2)) / 30,
      y,
      (160 * (isMotor ? 10 : 8)) / 30,
      7,
    );
    text(
      ctx,
      isMotor ? 'I₀ / IＮ ≈ 20%～30%' : 'I₀ / IＮ ≈ 2%～10%',
      500,
      y - 13,
      gold,
      16,
    );
    if (isMotor) {
      ctx.beginPath();
      ctx.arc(186, 169, 96, 0, TURN);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 5;
      ctx.stroke();
      text(ctx, '工作气隙', 331, 292, gold, 16);
      path(
        ctx,
        [
          [302, 287],
          [255, 236],
        ],
        gold,
      );
    } else {
      text(ctx, '闭合铁芯 · 无工作气隙', 332, 33, gold, 16);
    }
  } else if (difference === 'leakage') {
    const purple = '#8054ad';
    const x = isMotor ? 186 : 206;
    const y = isMotor ? 48 : 171;
    ctx.beginPath();
    ctx.ellipse(x, y, isMotor ? 25 : 56, isMotor ? 20 : 74, 0, 0, TURN);
    ctx.strokeStyle = purple;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    arrow(
      ctx,
      x + (isMotor ? 25 : 56),
      y,
      (isMotor ? Math.cos(angle) : Math.sin(angle)) >= 0
        ? -Math.PI / 2
        : Math.PI / 2,
      purple,
    );
    text(ctx, 'Φσ', isMotor ? 230 : 144, isMotor ? 46 : 172, purple, 20);
    text(
      ctx,
      isMotor ? '漏磁与漏抗通常较大' : '漏磁与漏抗通常较小',
      isMotor ? 501 : 332,
      isMotor ? 107 : 33,
      purple,
      17,
    );
  } else if (difference === 'winding') {
    text(
      ctx,
      isMotor ? '短距、分布绕组' : '整距集中绕组',
      isMotor ? 501 : 332,
      isMotor ? 106 : 152,
      gold,
      18,
    );
    text(
      ctx,
      isMotor ? 'k_w = k_p k_d（需计入）' : 'k_w = 1',
      isMotor ? 501 : 332,
      isMotor ? 124 : 183,
      gold,
      18,
    );
    if (isMotor)
      text(ctx, '截面为简图，未展开所有槽与线圈', 186, 312, gold, 12);
  }
  ctx.restore();
}

const transformerNotes = [
  '电源断开：无持续交变磁通，无感应电动势与电流。',
  '原边接交流电源，励磁电流开始建立磁通。',
  '铁芯中的主磁通大小、方向周期变化，同时交链两侧。',
  '二次侧开路：有感应电动势 e₂，但 i₂ = 0。',
  '二次侧接电阻负载：e₂ 驱动交流电流 i₂。',
];
const motorNotes = [
  '定子断电：无旋转磁场，转子无持续感应电流。',
  '定子 A、B、C 三相绕组通入相差 120° 的电流。',
  '三相电流合成旋转磁场，磁通经铁芯与气隙闭合。',
  '转子回路开路：磁链变化产生 e₂，转子电流为零。',
  '电刷回路闭合：三相转子电流经滑环流过外接电阻。',
];
function render() {
  const angle = (time * TURN) / 5;
  drawTransformer(angle);
  drawMotor(angle);
}
function selectStage(next) {
  stage = next;
  buttons.forEach((button) =>
    button.setAttribute(
      'aria-pressed',
      String(
        Number(button.dataset.step) === stage &&
          !['no-load', 'excitation'].includes(difference),
      ),
    ),
  );
  const transformerNote =
    differenceNotes[difference]?.[0] ?? transformerNotes[stage];
  document.getElementById('transformer-note').textContent = transformerNote;
  const motorNote =
    motorMode === 'no-load'
      ? '理想空载：转子与磁场同速，磁链不变，e₂ = i₂ = 0。'
      : motorNotes[stage];
  const finalMotorNote = differenceNotes[difference]?.[1] ?? motorNote;
  document.getElementById('motor-note').textContent = finalMotorNote;
  if (difference === 'excitation')
    document.getElementById('operating-note').textContent =
      'I₀% = I₀ / IＮ × 100%；图示为典型范围，随容量及设计而变。';
  document.getElementById('stage-status').textContent =
    `${stage ? `第 ${stage} 步。` : ''}${transformerNote}${finalMotorNote}`;
  render();
}
function setMotorMode(mode) {
  motorMode = mode;
  modeButtons.forEach((button) =>
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.motorMode === mode),
    ),
  );
  document.getElementById('motor-state').textContent =
    mode === 'no-load' ? 'n = n₀，s = 0' : 'n = 0，s = 1';
  document.getElementById('motor-frequency').textContent =
    mode === 'no-load'
      ? '旋转磁场；理想空载 s = 0，f₂ = 0（n = n₀）'
      : '旋转磁场；堵转 f₂ = f₁，转动时 f₂ = s f₁';
  document.getElementById('operating-note').textContent =
    mode === 'no-load'
      ? '理想空载忽略机械损耗；实际空载仍有小转差和转子电流。'
      : '慢放示意 · 堵转时无机械输出；正常电动运行还将电能转为机械能。';
}
function animate(now) {
  if (previous !== undefined) {
    const delta = Math.min((now - previous) / 1000, 0.1);
    time += delta;
    if (replayTime !== null) {
      replayTime += delta;
      const next = Math.min(4, Math.floor(replayTime / 4) + 1);
      if (next !== stage) selectStage(next);
      if (replayTime >= 12) replayTime = null;
    }
  }
  previous = now;
  render();
  frame = requestAnimationFrame(animate);
}
function playback() {
  cancelAnimationFrame(frame);
  previous = undefined;
  play.textContent = playing ? '暂停动画' : '播放动画';
  play.setAttribute('aria-pressed', String(!playing));
  if (playing && !document.hidden && stage)
    frame = requestAnimationFrame(animate);
}
buttons.forEach((button) =>
  button.addEventListener('click', () => {
    replayTime = null;
    setDifference('none');
    setMotorMode('blocked');
    selectStage(Number(button.dataset.step));
    playback();
  }),
);
play.addEventListener('click', () => {
  playing = !playing;
  playback();
});
document.getElementById('power').addEventListener('click', () => {
  replayTime = null;
  time = 0.8;
  setDifference('none');
  setMotorMode('blocked');
  selectStage(0);
  playback();
});
document.getElementById('replay').addEventListener('click', () => {
  replayTime = 0;
  time = 0.8;
  playing = true;
  setDifference('none');
  setMotorMode('blocked');
  selectStage(1);
  playback();
});
// Let focused controls retain native Space activation inside the course iframe.
document.addEventListener(
  'keydown',
  (event) => {
    if (event.target.closest('button') && event.key === ' ')
      event.stopImmediatePropagation();
  },
  true,
);
document.addEventListener('visibilitychange', playback);
modeButtons.forEach((button) =>
  button.addEventListener('click', () => {
    replayTime = null;
    setDifference('none');
    setMotorMode(button.dataset.motorMode);
    selectStage(4);
    playback();
  }),
);
differenceButtons.forEach((button) =>
  button.addEventListener('click', () => {
    replayTime = null;
    setDifference(button.dataset.difference);
    if (difference !== 'none')
      setMotorMode(
        ['no-load', 'excitation'].includes(difference) ? 'no-load' : 'blocked',
      );
    else setMotorMode(motorMode);
    selectStage(4);
    playback();
  }),
);
matchRows.forEach((row) => {
  row.addEventListener('pointerenter', () => {
    hoveredMatch = row.dataset.match;
    updateMatch();
  });
  row.addEventListener('pointerleave', () => {
    hoveredMatch = null;
    updateMatch();
  });
  row.addEventListener('focus', () => {
    focusedMatch = row.dataset.match;
    updateMatch();
  });
  row.addEventListener('blur', () => {
    focusedMatch = null;
    updateMatch();
  });
});
setDifference('field');
selectStage(4);
playback();
