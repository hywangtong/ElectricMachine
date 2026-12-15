import {
  deltaStart,
  finish,
  lineVoltage,
  openSeconds,
  starEnd,
  startingPoint,
  synchronousSpeed,
} from './induction-star-delta-starting-model.mjs';

const root = document.querySelector('.star-delta');
const play = document.querySelector('#play');
const progress = document.querySelector('#progress');
const rotor = document.querySelector('#rotor');
const stageTitle = document.querySelector('#stage-title');
const stageDetail = document.querySelector('#stage-detail');
const stageButtons = Array.from(document.querySelectorAll('[data-stage]'));

const phases = {
  idle: ['待启动', 'Q₁ 断开，电机静止。可逐段查看接线和运行数据。'],
  star: [
    'Y 接升速',
    `三尾端连成星点，每相约 ${Math.round(lineVoltage / Math.sqrt(3))} V。线电流随升速下降。`,
  ],
  open: [
    '先断 Y',
    `Q₁ 保持闭合，Y、Δ 触点均断开 ${openSeconds * 1000} ms。线电流为零。`,
  ],
  delta: [
    '再合 Δ',
    `各尾端接到下一相首端，每相 ${lineVoltage} V。线电流回升后回落。`,
  ],
};

// The switch symbols use local horizontal coordinates, rotated onto each wire.
function along([x1, y1], [x2, y2], draw) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return `<g transform="translate(${x1} ${y1}) rotate(${angle})">${draw(Math.hypot(dx, dy))}</g>`;
}

function wire(path, flow = true) {
  return `<path class="wire" d="${path}"/>${flow ? `<path class="flow" d="${path}"/>` : ''}`;
}

function contact(start, end) {
  return `<g class="contact">
    <path class="wire open" d="M${start} 0l${(end - start) * 0.82} -13"/>
    <g class="closed">${wire(`M${start} 0H${end}`)}</g>
    <circle class="contact-dot" cx="${start}" r="2.8"/>
    <circle class="contact-dot" cx="${end}" r="2.8"/>
  </g>`;
}

function feed(from, to, name, x, y, anchor = 'start') {
  const drawing = along(from, to, (length) => {
    const fuse = length * 0.64;
    return `${wire(`M0 0H14 M33 0H${length}`)}
      <rect x="${fuse - 9}" y="-5" width="18" height="10" rx="1" fill="white" stroke="currentColor" stroke-width="2"/>
      ${wire(`M${fuse - 9} 0H${fuse + 9}`)}
      ${contact(14, 33)}<circle class="contact-dot" r="4"/>`;
  });
  return `<g class="feed">${drawing}<text x="${x}" y="${y}" text-anchor="${anchor}">${name}</text></g>`;
}

function winding(from, to) {
  return `<g class="winding">${along(from, to, (length) => {
    const entry = (length - 72) / 2;
    return wire(`M0 0H${entry}${'q6 -13 12 0'.repeat(6)}H${length}`);
  })}</g>`;
}

function link(from, to, type) {
  return `<g class="${type}-link">${along(from, to, (length) => {
    const left = (length - 20) / 2;
    return `${wire(`M0 0H${left} M${left + 20} 0H${length}`)}${contact(left, left + 20)}`;
  })}</g>`;
}

function drawCircuit() {
  const first = [
    [182, 274],
    [382, 105],
    [582, 274],
  ];
  const last = [
    [347, 134],
    [547, 244],
    [230, 274],
  ];
  const neutral = [382, 204];
  const terminals = [
    [first[0], 'U₁', -10, 24],
    [last[0], 'U₂', -28, -13],
    [first[1], 'V₁', 14, -1],
    [last[1], 'V₂', 16, -8],
    [first[2], 'W₁', 5, 24],
    [last[2], 'W₂', -10, 24],
  ];
  document.querySelector('#wiring').innerHTML = `
    <text class="legend-text" x="22" y="35">Q₁ 主开关 · FU 熔断器</text>
    <text class="legend-text star-label" x="22" y="64">Y 触点 · 接成公共星点</text>
    <text class="legend-text delta-label" x="22" y="93">Δ 触点 · 连接各相首尾端</text>
    ${feed([32, 274], first[0], 'L1', 21, 252)}
    ${feed([382, 15], first[1], 'L2', 395, 21)}
    ${feed([738, 274], first[2], 'L3', 749, 252, 'end')}
    ${first.map((point, index) => winding(point, last[index])).join('')}
    ${last.map((point, index) => link(point, first[(index + 1) % first.length], 'delta')).join('')}
    ${last.map((point) => link(point, neutral, 'star')).join('')}
    <g class="star-link"><circle class="contact-dot" cx="382" cy="204" r="4.5"/></g>
    <text class="star-label" x="392" y="190">星点</text>
    ${terminals
      .map(
        ([[x, y], name, dx, dy]) => `
      <circle class="contact-dot" cx="${x}" cy="${y}" r="4"/>
      <text class="terminal-label" x="${x + dx}" y="${y + dy}">${name}</text>`,
      )
      .join('')}`;
}

const plot = { left: 40, right: 480, top: 10, bottom: 74 };
const plotX = (time) => plot.left + (time / finish) * (plot.right - plot.left);
const plotY = (value, max) =>
  plot.bottom - (value / max) * (plot.bottom - plot.top);
const segments = [
  ['star', 0, starEnd],
  ['open', starEnd, deltaStart],
  ['delta', deltaStart, finish],
];

function drawTrend(channel, maximum, digits) {
  const trend = document.querySelector(`[data-channel="${channel}"]`);
  const svg = trend.querySelector('svg');
  const value = trend.querySelector('strong span');
  const bands = segments
    .map(
      ([phase, start, end]) =>
        `<rect class="band-${phase}" x="${plotX(start)}" y="${plot.top}" width="${plotX(end) - plotX(start)}" height="${plot.bottom - plot.top}"/>`,
    )
    .join('');
  // Include both sides of each switch event to draw the current jumps at the correct time.
  const points = segments
    .flatMap(([phase, start, end]) =>
      Array.from({ length: 81 }, (_, index) => {
        const time = start + (index / 80) * (end - start);
        return `${plotX(time)},${plotY(startingPoint(time, phase)[channel], maximum)}`;
      }),
    )
    .join(' ');
  svg.innerHTML = `
    <defs><clipPath id="clip-${channel}"><rect x="${plot.left - 2}" width="0" height="83"/></clipPath></defs>
    ${bands}
    <path class="gridline" d="M${plot.left} ${plot.top}V${plot.bottom}H${plot.right}" fill="none"/>
    <text x="34" y="15">${maximum}</text><text x="34" y="78">0</text>
    <polyline class="trace trace-preview" points="${points}"/>
    <polyline class="trace" clip-path="url(#clip-${channel})" points="${points}"/>
    <line class="cursor" y1="${plot.top}" y2="${plot.bottom}"/>
    <circle class="sample" r="4"/>`;
  const clip = svg.querySelector('clipPath rect');
  const cursor = svg.querySelector('.cursor');
  const sample = svg.querySelector('.sample');
  return (time, point) => {
    const x = plotX(time);
    const reading = point[channel];
    value.textContent = reading.toFixed(digits);
    clip.setAttribute('width', x - plot.left + 2);
    cursor.setAttribute('x1', x);
    cursor.setAttribute('x2', x);
    sample.setAttribute('cx', x);
    sample.setAttribute('cy', plotY(reading, maximum));
  };
}

drawCircuit();
const trends = [
  drawTrend('lineCurrent', 120, 1),
  drawTrend('emf', 400, 1),
  drawTrend('speed', synchronousSpeed, 0),
];
const flowPaths = Array.from(document.querySelectorAll('.flow'));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const angleStep = 0.05;
const rotorAngles = [0];
for (let index = 1; index <= finish / angleStep; index++) {
  const { speed } = startingPoint((index - 0.5) * angleStep);
  rotorAngles.push(
    rotorAngles[index - 1] + (speed / synchronousSpeed) * 110 * angleStep,
  );
}

let time = 0;
let started = false;
let running = false;
let animationFrame;
let previousFrame;

function render() {
  const point = started ? startingPoint(time) : startingPoint(0, 'idle');
  if (root.dataset.phase !== point.phase) {
    root.dataset.phase = point.phase;
    [stageTitle.textContent, stageDetail.textContent] = phases[point.phase];
    for (const button of stageButtons) {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.stage === point.phase),
      );
    }
  }
  const playLabel = running
    ? '暂停'
    : time >= finish
      ? '重新启动'
      : started
        ? '继续演示'
        : '启动演示';
  if (play.textContent !== playLabel) play.textContent = playLabel;
  progress.value = time;
  for (const trend of trends) trend(time, point);

  if (!reducedMotion.matches) {
    const angleIndex = Math.floor(time / angleStep);
    const angle =
      rotorAngles[angleIndex] +
      (point.speed / synchronousSpeed) * 110 * (time - angleIndex * angleStep);
    rotor.setAttribute('transform', `rotate(${angle})`);
    for (const path of flowPaths) path.style.strokeDashoffset = -time * 39;
  }
}

function animate(now) {
  const dt =
    previousFrame === undefined
      ? 0
      : Math.min((now - previousFrame) / 1000, 0.05);
  previousFrame = now;
  time = Math.min(finish, time + dt);
  running = time < finish;
  render();
  if (running) animationFrame = requestAnimationFrame(animate);
}

function pause() {
  cancelAnimationFrame(animationFrame);
  running = false;
  previousFrame = undefined;
}

function seek(target) {
  pause();
  time = target;
  started = target > 0;
  render();
}

play.addEventListener('click', () => {
  if (running) {
    pause();
  } else {
    if (time >= finish) time = 0;
    started = true;
    running = true;
    animationFrame = requestAnimationFrame(animate);
  }
  render();
});

document.querySelector('#reset').addEventListener('click', () => seek(0));
progress.addEventListener('input', () => seek(Number(progress.value)));
const inspectionTimes = {
  star: 0.85,
  open: (starEnd + deltaStart) / 2,
  delta: deltaStart,
};
for (const button of stageButtons) {
  button.addEventListener('click', () =>
    seek(inspectionTimes[button.dataset.stage]),
  );
}

// Keep native keyboard and touch controls from triggering a course-page turn.
document.querySelector('.toolbar').addEventListener('keydown', (event) => {
  if (
    event.key === ' ' ||
    (event.target === progress &&
      [
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
        'PageUp',
        'PageDown',
      ].includes(event.key))
  ) {
    event.stopPropagation();
  }
});
for (const type of ['touchstart', 'touchend']) {
  progress.addEventListener(type, (event) => event.stopPropagation(), {
    passive: true,
  });
}

render();
