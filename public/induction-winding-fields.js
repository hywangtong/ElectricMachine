import {
  TURN,
  phaseCurrent,
  windingSides,
} from './induction-rotating-field-model.mjs';
import {
  QUADRATURE_AXES,
  symmetricAxes,
  windingFrame,
  windingGeometry,
} from './induction-winding-fields-model.mjs';

const get = (id) => document.getElementById('winding-' + id);
const lesson = document.querySelector('.winding-fields');
const modeButtons = [...lesson.querySelectorAll('[data-mode]')];
const diagram = get('diagram').getContext('2d');
const circuit = get('circuit').getContext('2d');
const chart = get('currents').getContext('2d');
const phaseCount = get('phase-count');
const angleInput = get('angle');
const openingInput = get('opening');
const playButton = get('play');
const unfoldButton = get('unfold-play');
const colors = [
  '#bd404b',
  '#966205',
  '#24779f',
  '#7951a0',
  '#b35822',
  '#386886',
  '#726326',
  '#9d427b',
  '#4657a8',
];
const fieldColor = '#176e5d';
const returnColor = '#7951a0';
const ink = '#254740';
const guide = '#a4b9ad';
const threeAxes = symmetricAxes(3);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let mode = 'two';
let manyAxes = symmetricAxes(Number(phaseCount.value));
let degrees = 0;
let opening = 0;
let playing = !reducedMotion.matches;
let unfolding = false;
let lastTime;

function line(ctx, a, b, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function dot(ctx, [x, y], radius, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TURN);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function label(ctx, value, [x, y], color = ink, size = 16) {
  ctx.font = `600 ${size}px "Segoe UI", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function arrow(ctx, a, b, color, width = 2, headSize = 9) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (length < 1) return;
  const tip = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const head = Math.min(headSize, length / 2);
  line(ctx, a, b, color, width);
  ctx.beginPath();
  ctx.moveTo(...b);
  for (const offset of [-0.48, 0.48]) {
    ctx.lineTo(
      b[0] - head * Math.cos(tip + offset),
      b[1] - head * Math.sin(tip + offset),
    );
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function coilSide(ctx, xy, current, color, radius = 9) {
  const [x, y] = xy;
  dot(ctx, xy, radius, '#fffefa', color);
  if (current > 0.015) dot(ctx, xy, 3.2, color);
  if (current < -0.015) {
    line(ctx, [x - 3.6, y - 3.6], [x + 3.6, y + 3.6], color, 2);
    line(ctx, [x + 3.6, y - 3.6], [x - 3.6, y + 3.6], color, 2);
  }
}

function drawRound(axes, { currents, field }) {
  const center = [394, 207];
  const point = (angle, radius) => [
    center[0] + radius * Math.cos(angle),
    center[1] - radius * Math.sin(angle),
  ];
  const two = axes === QUADRATURE_AXES;
  const scale = two ? 128 : 236 / axes.length;
  dot(diagram, center, 155, '#dbe7dc', guide);
  dot(diagram, center, 122, '#f9fbf5', guide);
  diagram.setLineDash([5, 5]);
  dot(diagram, center, Math.hypot(...field) * scale, null, '#78a69b');
  axes.forEach((axis, index) => {
    const color = colors[index];
    line(diagram, center, point(axis, 166), color, 1);
    label(
      diagram,
      String.fromCharCode(65 + index) + (two ? ' 相轴' : ''),
      point(axis, 183),
      color,
    );
  });
  diagram.setLineDash([]);

  axes.forEach((axis, index) => {
    const color = colors[index];
    const current = currents[index];
    // With an even phase count, opposite phases share angular positions.
    const inner = !two && axes.length % 2 === 0 && index >= axes.length / 2;
    for (const side of windingSides(axis, current)) {
      coilSide(
        diagram,
        point(side.angle, inner ? 130 : 147),
        side.current,
        color,
        8,
      );
    }
    arrow(diagram, center, point(axis, current * scale), color, 2.5, 10);
  });

  const tip = [center[0] + field[0] * scale, center[1] - field[1] * scale];
  arrow(diagram, center, tip, '#fffefa', 9, 25);
  arrow(diagram, center, tip, fieldColor, 5.5, 20);
  dot(diagram, center, 3.5, fieldColor);
  label(
    diagram,
    two ? '|BΣ| = Bₘ' : '|BΣ| = mBₘ / 2',
    [682, 189],
    fieldColor,
    23,
  );
  label(diagram, '虚线：合成矢量端点轨迹', [682, 229], ink, 16);
}

function signed(value) {
  if (Math.abs(value) < 0.005) return '0.00';
  return (value < 0 ? '−' : '+') + Math.abs(value).toFixed(2);
}

function drawCircuit({ currents: [a, b], sum }) {
  circuit.clearRect(0, 0, circuit.canvas.width, circuit.canvas.height);
  const source = 53;
  const load = 462;
  const yA = 51;
  const yB = 107;
  const yReturn = 163;
  label(circuit, '两相电源', [source, 16]);
  label(circuit, '绕组共端', [load, 16]);
  line(circuit, [source, yA], [source, yReturn], guide, 2);
  line(circuit, [load, yA], [load, yReturn], guide, 2);
  for (const [y, current, color, name] of [
    [yA, a, colors[0], 'A 相'],
    [yB, b, colors[1], 'B 相'],
    [yReturn, sum, returnColor, '回流'],
  ]) {
    const isReturn = y === yReturn;
    line(circuit, [source, y], [load, y], color, 2);
    dot(circuit, [source, y], 3.5, color);
    dot(circuit, [load, y], 3.5, color);
    if (!isReturn) {
      dot(circuit, [source + 30, y], 11, '#fffefa', color);
      label(circuit, '~', [source + 30, y], color);
      circuit.fillStyle = '#fffefa';
      circuit.fillRect(load - 57, y - 9, 30, 18);
      circuit.strokeStyle = color;
      circuit.strokeRect(load - 57, y - 9, 30, 18);
    }
    const direction = (isReturn ? -1 : 1) * Math.sign(current);
    if (Math.abs(current) >= 0.015) {
      arrow(circuit, [143, y], [143 + direction * 32, y], color, 4, 12);
    }
    label(
      circuit,
      `${name}电流 / Iₘ = ${signed(current)}`,
      [272, y - 16],
      color,
      17,
    );
  }
  label(
    circuit,
    '第三根线  i回 = iA + iB（回流为正）',
    [259, 200],
    returnColor,
    18,
  );
}

function drawCurrents(axes, timeAngle, { currents, sum }) {
  chart.clearRect(0, 0, chart.canvas.width, chart.canvas.height);
  const left = 42;
  const right = 477;
  const top = 27;
  const bottom = 172;
  const xAt = (angle) => left + ((right - left) * angle) / TURN;
  const yAt = (current) => top + ((bottom - top) * (1 - current)) / 2;

  label(chart, 'i/Iₘ', [19, 10], ink, 14);
  label(chart, 'ωt', [504, 188], ink, 14);
  for (const [current, tick] of [
    [1, '+1'],
    [0, '0'],
    [-1, '−1'],
  ]) {
    const y = yAt(current);
    line(chart, [left, y], [right, y], current === 0 ? guide : '#e2eae1');
    label(chart, tick, [21, y], ink, 14);
  }
  for (let quarter = 0; quarter <= 4; quarter++) {
    const x = xAt((quarter * TURN) / 4);
    line(chart, [x, top], [x, bottom], quarter === 0 ? guide : '#e2eae1');
    label(chart, `${quarter * 90}°`, [x, 188], ink, 14);
  }

  axes.forEach((axis, index) => {
    const color = colors[index];
    chart.beginPath();
    for (let sample = 0; sample <= 120; sample++) {
      const angle = (sample * TURN) / 120;
      const x = xAt(angle);
      const y = yAt(phaseCurrent(angle, axis));
      if (sample === 0) chart.moveTo(x, y);
      else chart.lineTo(x, y);
    }
    chart.lineWidth = 2.2;
    chart.strokeStyle = color;
    chart.stroke();

    const legendX = left + ((right - left) * (index + 0.5)) / axes.length;
    line(chart, [legendX - 16, 214], [legendX - 3, 214], color, 2.5);
    label(chart, String.fromCharCode(65 + index), [legendX + 7, 214], color);
  });

  const cursorX = xAt(timeAngle);
  chart.setLineDash([4, 4]);
  line(chart, [cursorX, top - 6], [cursorX, bottom + 4], ink, 1.5);
  chart.setLineDash([]);
  currents.forEach((current, index) => {
    dot(chart, [cursorX, yAt(current)], 4, colors[index], '#fffefa');
  });
  label(
    chart,
    `瞬时电流和  Σi / Iₘ = ${signed(sum)}`,
    [259, 241],
    fieldColor,
    17,
  );
}

function drawLinear(timeAngle, { currents, fieldAt }) {
  const point = (angle, distance = 0) => {
    const { x, y, normal } = windingGeometry(angle, opening, 109);
    return [394 + x + normal[0] * distance, 299 + y + normal[1] * distance];
  };
  const trace = (color, width, pointAt) => {
    diagram.beginPath();
    for (let index = 0; index <= 96; index++) {
      const xy = pointAt((index * TURN) / 96);
      if (index === 0) diagram.moveTo(...xy);
      else diagram.lineTo(...xy);
    }
    diagram.strokeStyle = color;
    diagram.lineWidth = width;
    diagram.stroke();
  };
  trace('#94ada0', 27, (angle) => point(angle));
  trace('#dbe7dc', 24, (angle) => point(angle));

  diagram.setLineDash([4, 4]);
  trace('#98b4a6', 1, (angle) => point(angle, -56));
  diagram.setLineDash([]);
  const waveTip = (angle) => point(angle, -56 + 26 * fieldAt(angle));
  trace('#70a194', 2, waveTip);
  for (let index = 0; index < 36; index++) {
    const angle = ((index + 0.5) * TURN) / 36;
    arrow(diagram, point(angle, -56), waveTip(angle), fieldColor, 1.8, 6);
  }
  dot(diagram, waveTip(timeAngle % TURN), 6.5, fieldColor, '#fffefa');

  threeAxes.forEach((axis, index) => {
    const color = colors[index];
    windingSides(axis, currents[index]).forEach((side, sideIndex) => {
      const angle = (side.angle + TURN) % TURN;
      coilSide(diagram, point(angle), side.current, color);
      const name = String.fromCharCode(65 + index) + (sideIndex ? '′' : '');
      label(diagram, name, point(angle, 25), color, 17);
    });
  });

  for (const angle of [0, TURN]) {
    diagram.setLineDash([4, 3]);
    line(diagram, point(angle, -20), point(angle, 20), '#ad7439', 2);
    diagram.setLineDash([]);
  }
  if (opening < 0.03) {
    label(diagram, '切口', [394, 49], '#966205', 17);
  }
  if (opening === 1) {
    arrow(diagram, [266, 138], [522, 138], fieldColor, 3.5, 14);
    label(diagram, '磁场行波方向', [394, 112], fieldColor, 21);
    const start = point(0)[0];
    const end = point(TURN)[0];
    line(diagram, [start, 349], [end, 349], guide, 1.5);
    for (const x of [start, 394, end]) {
      line(diagram, [x, 343], [x, 355], guide, 1.5);
    }
    label(diagram, '0', [start, 373]);
    label(diagram, 'τ', [394, 373]);
    label(diagram, '2τ', [end, 373]);
  }
}

function render() {
  diagram.clearRect(0, 0, diagram.canvas.width, diagram.canvas.height);
  const timeAngle = (degrees / 360) * TURN;
  if (mode === 'linear') {
    drawLinear(timeAngle, windingFrame(threeAxes, timeAngle));
  } else {
    const axes = mode === 'two' ? QUADRATURE_AXES : manyAxes;
    const frame = windingFrame(axes, timeAngle);
    drawRound(axes, frame);
    if (mode === 'two') drawCircuit(frame);
    else drawCurrents(axes, timeAngle, frame);
  }
  angleInput.value = Math.floor(degrees);
  get('angle-value').value = angleInput.value + '°';
  openingInput.value = Math.round(opening * 100);
  get('opening-value').value = openingInput.value + '%';
}

function setPlaying(value) {
  playing = value;
  playButton.textContent = playing ? '暂停磁场' : '播放磁场';
}

function setUnfolding(value) {
  unfolding = value;
  unfoldButton.textContent = unfolding
    ? '暂停展开'
    : opening === 1
      ? '重播展开'
      : '播放展开';
}

function animate(now) {
  const elapsed = Math.min(now - (lastTime ?? now), 48);
  lastTime = now;
  const wasUnfolding = unfolding;
  if (playing) degrees = (degrees + elapsed * 0.06) % 360;
  if (unfolding) {
    opening = Math.min(1, opening + elapsed / 3900);
    if (opening === 1) setUnfolding(false);
  }
  if (playing || wasUnfolding) render();
  requestAnimationFrame(animate);
}

const titles = {
  two: '两根正交相轴上的磁场合成',
  many: '多相定子与合成磁场',
  linear: '沿气隙观察磁场的正负与峰值',
};
const roundLegend = '⊙ 电流出纸面　⊗ 电流入纸面　绿色箭头：合成磁场';

modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    mode = button.dataset.mode;
    for (const option of modeButtons) {
      const selected = option === button;
      option.setAttribute('aria-pressed', String(selected));
      get(option.dataset.mode).hidden = !selected;
    }
    get('title').textContent = titles[mode];
    get('legend').textContent =
      mode === 'linear'
        ? '同色点叉：同一相的两条线圈边　绿色圆点：磁密正峰（朝铁芯为正）'
        : roundLegend;
    diagram.canvas.setAttribute(
      'aria-label',
      mode === 'linear'
        ? '三相定子从圆形逐渐展开为直线，磁场峰值沿气隙运动'
        : '相绕组槽边、各相磁场矢量及旋转的合成磁场',
    );
    if (mode !== 'linear') setUnfolding(false);
    render();
  });
});

phaseCount.addEventListener('change', () => {
  const count = Number(phaseCount.value);
  manyAxes = symmetricAxes(count);
  get('spacing').value = Number((360 / count).toFixed(2)) + '°';
  get('amplitude').value = count / 2;
  render();
});
angleInput.addEventListener('input', () => {
  degrees = Number(angleInput.value);
  setPlaying(false);
  render();
});
openingInput.addEventListener('input', () => {
  opening = Number(openingInput.value) / 100;
  setUnfolding(false);
  render();
});
playButton.addEventListener('click', () => setPlaying(!playing));
unfoldButton.addEventListener('click', () => {
  if (opening === 1) opening = 0;
  setUnfolding(!unfolding);
  render();
});
get('reset').addEventListener('click', () => {
  degrees = 0;
  opening = 0;
  setUnfolding(false);
  render();
});

// Leave the controls' native keyboard and touch behavior available in the iframe.
lesson.addEventListener('keydown', (event) => {
  if (
    (event.target.matches('input, select') &&
      [
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'PageUp',
        'PageDown',
        'Home',
        'End',
        ' ',
      ].includes(event.key)) ||
    (event.target.matches('select') && event.key === 'Escape') ||
    (event.target.matches('button') && event.key === ' ')
  ) {
    event.stopPropagation();
  }
});
for (const control of [angleInput, openingInput, phaseCount]) {
  for (const type of ['touchstart', 'touchend']) {
    control.addEventListener(type, (event) => event.stopPropagation(), {
      passive: true,
    });
  }
}

setPlaying(playing);
render();
requestAnimationFrame(animate);
