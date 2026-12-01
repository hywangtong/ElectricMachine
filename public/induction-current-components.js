import {
  BAR_COUNT,
  TURN,
  barComponents,
  barForce,
  torqueSums,
} from './induction-current-components-model.mjs';

const namespace = 'http://www.w3.org/2000/svg';
const positive = '#176e5d';
const negative = '#b76825';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const slider = document.querySelector('#current-lag');
const motion = document.querySelector('#current-motion');
let lag = Math.PI / 4;
let fieldAngle = 0;
let rotorAngle = 0;
let paused = reducedMotion.matches;
let lastTime;
let animationId;

function element(tag, attributes, parent, text) {
  const node = document.createElementNS(namespace, tag);
  for (const [key, value] of Object.entries(attributes))
    node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

const point = (angle, radius) => [
  radius * Math.cos(angle),
  -radius * Math.sin(angle),
];

function createMotor(card) {
  const component = card.dataset.component;
  const svg = element(
    'svg',
    {
      viewBox: '60 12 412 354',
      role: 'img',
      'aria-label': `${card.querySelector('h2').textContent}的两极电机剖面、电流和电磁力`,
    },
    card.querySelector('.motor-mount'),
  );
  // Reuse lesson 09's section: 266/187 center, 157/125 stator radii,
  // 97 rotor radius, 16 bars at radius 82, and four parallel closed flux loops.
  svg.innerHTML = `
    <defs>
      <radialGradient id="metal-${component}"><stop stop-color="#f9faf5"/><stop offset=".8" stop-color="#d8dfd6"/><stop offset="1" stop-color="#aabcb2"/></radialGradient>
      ${[
        ['positive', positive],
        ['negative', negative],
        ['demag', '#7951a0'],
      ]
        .map(
          ([name, color]) =>
            `<marker id="${name}-${component}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 10 5 0 10Z" fill="${color}"/></marker>`,
        )
        .join('')}
    </defs>
    <circle cx="266" cy="187" r="157" fill="#e2e9df" stroke="#91a99b" stroke-width="2"/>
    <circle cx="266" cy="187" r="125" fill="#fffef8" stroke="#91a99b" stroke-width="2"/>
    <g class="slots"></g>
    <g class="rotor"><circle r="97" fill="url(#metal-${component})" stroke="#748f84" stroke-width="2"/><g class="ribs"></g><g class="bars"></g><path d="M-20-8H51V8H-20Z" fill="#829c90"/></g>
    <g class="field"><g class="loops"></g><text x="-115" y="-49" fill="#a6233d" font-size="23" font-weight="700">N</text><text x="115" y="-49" fill="#a6233d" font-size="23" font-weight="700">S</text></g>
    <g class="windings"></g><g class="currents"></g><g class="forces"></g>
    <circle cx="266" cy="187" r="23" fill="#eff2e9" stroke="#748f84" stroke-width="3"/><circle cx="266" cy="187" r="10" fill="#849c90"/>
    <text x="108" y="39" fill="#a6233d" font-size="17">n₀ ↶</text><text x="266" y="357" fill="#176e5d" font-size="17">转子 n ↶　n &lt; n₀</text>
    ${component === 'reactive' ? `<g class="demag"><path stroke="#7951a0" stroke-width="4" marker-end="url(#demag-${component})"/><text fill="#7951a0" font-size="17" font-weight="700">F₂Q</text></g>` : ''}
  `;
  const loops = svg.querySelector('.loops');
  for (const side of [-1, 1]) {
    for (const [offset, radius, degrees] of [
      [32, 150, 22],
      [62, 138, 36],
    ]) {
      const y = side * offset;
      const chordX = Math.sqrt(125 ** 2 - offset ** 2);
      const angle = (degrees * Math.PI) / 180;
      const returnX = radius * Math.cos(angle);
      const returnY = side * radius * Math.sin(angle);
      element(
        'path',
        {
          class: 'field-loop',
          d: `M${-chordX} ${y}H${chordX}Q${radius} ${y} ${returnX} ${returnY}A${radius} ${radius} 0 0 ${side > 0 ? 1 : 0} ${-returnX} ${returnY}Q${-radius} ${y} ${-chordX} ${y}Z`,
        },
        loops,
      );
      for (const [arrowY, direction] of [
        [y, 1],
        [side * radius, -1],
      ]) {
        element(
          'path',
          {
            d: `M${-5 * direction} ${arrowY - 4}L${5 * direction} ${arrowY}L${-5 * direction} ${arrowY + 4}Z`,
            fill: '#a6233d',
          },
          loops,
        );
      }
    }
  }
  for (let index = 0; index < 36; index++) {
    const angle = (index * TURN) / 36;
    const [x, y] = point(angle, 140);
    element(
      'rect',
      {
        x: x + 260,
        y: y + 183,
        width: 12,
        height: 8,
        rx: 2,
        fill: '#b5c5b8',
        transform: `rotate(${(-angle * 180) / Math.PI} ${x + 266} ${y + 187})`,
      },
      svg.querySelector('.slots'),
    );
  }
  const windings = [];
  for (let index = 0; index < 6; index++) {
    const angle = (index * TURN) / 6;
    const [x, y] = point(angle, 140);
    const color = ['#bd404b', '#24779f', '#936000'][index % 3];
    element(
      'circle',
      {
        cx: x + 266,
        cy: y + 187,
        r: 12,
        fill: '#fffefa',
        stroke: color,
        'stroke-width': 2,
      },
      svg.querySelector('.windings'),
    );
    const mark = element(
      'text',
      {
        x: x + 266,
        y: y + 193,
        fill: color,
        'font-size': 19,
        'font-weight': 700,
      },
      svg.querySelector('.windings'),
    );
    windings.push({ angle, mark });
  }
  const bars = [];
  for (let index = 0; index < BAR_COUNT; index++) {
    const angle = (index * TURN) / BAR_COUNT;
    const [x, y] = point(angle, 82);
    const [innerX, innerY] = point(angle, 30);
    const [outerX, outerY] = point(angle, 69);
    element(
      'path',
      {
        d: `M${innerX} ${innerY}L${outerX} ${outerY}`,
        stroke: '#b4c2b6',
        'stroke-width': 2,
      },
      svg.querySelector('.ribs'),
    );
    element(
      'circle',
      {
        cx: x,
        cy: y,
        r: 6.8,
        fill: '#b98a4e',
        stroke: '#8a6334',
        'stroke-width': 1.3,
      },
      svg.querySelector('.bars'),
    );
    const mark = element(
      'text',
      {
        'font-size': 22,
        'font-weight': 700,
        fill: '#125a86',
        'dominant-baseline': 'central',
      },
      svg.querySelector('.currents'),
    );
    const force =
      index % 2 === 0
        ? element(
            'path',
            { fill: 'none', 'stroke-width': 2.8 },
            svg.querySelector('.forces'),
          )
        : null;
    bars.push({ angle, mark, force });
  }
  const field = svg.querySelector('.field');
  const rotor = svg.querySelector('.rotor');
  const demag = svg.querySelector('.demag');
  return {
    component,
    draw() {
      field.setAttribute(
        'transform',
        `translate(266 187) rotate(${(-fieldAngle * 180) / Math.PI})`,
      );
      field
        .querySelectorAll('text')
        .forEach((pole) =>
          pole.setAttribute(
            'transform',
            `rotate(${(fieldAngle * 180) / Math.PI} ${pole.getAttribute('x')} ${pole.getAttribute('y')})`,
          ),
        );
      rotor.setAttribute(
        'transform',
        `translate(266 187) rotate(${(-rotorAngle * 180) / Math.PI})`,
      );
      for (const { angle, mark } of windings) {
        const value = Math.sin(angle - fieldAngle);
        mark.textContent = Math.abs(value) < 0.08 ? '·' : value > 0 ? '⊙' : '⊗';
      }
      for (const { angle, mark, force } of bars) {
        const position = angle + rotorAngle;
        const [x, y] = point(position, 82);
        const current = barComponents(position, fieldAngle, lag)[component];
        mark.setAttribute('x', x + 266);
        mark.setAttribute('y', y + 187);
        mark.textContent =
          Math.abs(current) < 0.06 ? '' : current > 0 ? '⊙' : '⊗';
        mark.setAttribute('opacity', Math.min(1, Math.abs(current) * 1.3));
        if (force) {
          const vector = barForce(position, fieldAngle, current);
          const sign = vector.torque >= 0 ? 'positive' : 'negative';
          force.setAttribute(
            'd',
            `M${x + 266} ${y + 187}l${vector.x * 34} ${-vector.y * 34}`,
          );
          force.setAttribute(
            'stroke',
            sign === 'positive' ? positive : negative,
          );
          force.setAttribute('marker-end', `url(#${sign}-${component})`);
          force.setAttribute('opacity', Math.abs(current) < 0.06 ? 0 : 1);
        }
      }
      if (demag) {
        const length = 58 * Math.sin(lag);
        const [x, y] = point(fieldAngle, length);
        demag
          .querySelector('path')
          .setAttribute('d', `M${266 + x} ${187 + y}L${266 - x} ${187 - y}`);
        demag.querySelector('text').setAttribute('x', 266 - x);
        demag.querySelector('text').setAttribute('y', 173 - y);
        demag.setAttribute('opacity', length < 0.1 ? 0 : 1);
      }
    },
    updateTorque(value) {
      card.querySelector('[data-torque]').textContent =
        Math.abs(value).toFixed(3);
      card.querySelector('[data-meter]').style.width =
        `${Math.abs(value) * 100}%`;
    },
  };
}

const motors = [...document.querySelectorAll('[data-component]')].map(
  createMotor,
);

function draw() {
  motors.forEach((motor) => motor.draw());
}

function updateLag(degrees) {
  slider.value = String(degrees);
  lag = (degrees * Math.PI) / 180;
  document.querySelector('#lag-value').textContent = `${degrees}°`;
  document.querySelector('#total-lag').textContent = `${degrees}°`;
  slider.setAttribute('aria-valuetext', `滞后 ${degrees} 度`);
  const sums = torqueSums(fieldAngle, rotorAngle, lag);
  motors.forEach((motor) => motor.updateTorque(sums[motor.component]));
  const active = Math.cos(lag);
  const reactive = Math.sin(lag);
  document.querySelector('#component-values').textContent =
    `I₂P / I₂ = ${active.toFixed(3)}；I₂Q / I₂ = ${reactive.toFixed(3)}`;
  const x = 24 + active * 53;
  const y = 21 + reactive * 53;
  document.querySelector('#phasor-active').setAttribute('d', `M24 21H${x}`);
  document.querySelector('#phasor-reactive').setAttribute('d', `M${x} 21V${y}`);
  document.querySelector('#phasor-total').setAttribute('d', `M24 21L${x} ${y}`);
  for (const [id, labelX, labelY] of [
    ['p', (24 + x) / 2, 15],
    ['q', x + 9, (21 + y) / 2 + 5],
    ['i', (24 + x) / 2 - 20, (21 + y) / 2 + 15],
  ]) {
    const label = document.querySelector(`#phasor-${id}-label`);
    label.setAttribute('x', labelX);
    label.setAttribute('y', labelY);
  }
  draw();
}

function setPaused(value) {
  paused = value;
  lastTime = undefined;
  motion.textContent = paused ? '继续动画' : '暂停动画';
  motion.setAttribute('aria-pressed', String(paused));
}

function frame(now) {
  const dt =
    lastTime === undefined ? 0 : Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  if (!paused) {
    fieldAngle = (fieldAngle + dt * 0.85) % TURN;
    rotorAngle = (rotorAngle + dt * 0.85 * 0.84) % TURN;
    draw();
  }
  animationId = requestAnimationFrame(frame);
}

slider.addEventListener('input', () => updateLag(Number(slider.value)));
document
  .querySelectorAll('[data-lag]')
  .forEach((button) =>
    button.addEventListener('click', () =>
      updateLag(Number(button.dataset.lag)),
    ),
  );
motion.addEventListener('click', () => setPaused(!paused));
document.querySelector('#current-reset').addEventListener('click', () => {
  fieldAngle = 0;
  rotorAngle = 0;
  setPaused(reducedMotion.matches);
  updateLag(45);
});
// The common embedded-lesson script forwards course shortcuts. Let the slider
// keep its native arrow keys, and let Space activate the focused button.
document.addEventListener(
  'keydown',
  (event) => {
    if (
      event.target instanceof Element &&
      (event.target.closest('input') ||
        (event.key === ' ' && event.target.closest('button')))
    )
      event.stopImmediatePropagation();
  },
  true,
);
document.addEventListener(
  'touchstart',
  (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest('input, button')
    )
      event.stopImmediatePropagation();
  },
  { capture: true, passive: true },
);
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(animationId);
  lastTime = undefined;
  if (!document.hidden) animationId = requestAnimationFrame(frame);
});
reducedMotion.addEventListener('change', (event) => setPaused(event.matches));
setPaused(paused);
updateLag(45);
animationId = requestAnimationFrame(frame);
