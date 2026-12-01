import {
  BAR_COUNT,
  TURN,
  barForce,
} from './induction-current-components-model.mjs';

const namespace = 'http://www.w3.org/2000/svg';
const positive = '#176e5d';
const negative = '#b76825';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motion = document.querySelector('#states-motion');
const ratios = {
  braking: -0.6,
  locked: 0,
  motor: 0.7,
  idle: 1,
  generator: 1.4,
};
let elapsed = 0;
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
  const component = card.dataset.state;
  const svg = element(
    'svg',
    {
      viewBox: '60 12 412 370',
      role: 'img',
      'aria-label': `${card.dataset.title}：两极电机剖面、磁场与转子相对运动、电流和电磁力`,
    },
    card,
  );
  // Reuse lesson 10's section: 266/187 center, 157/125 stator radii,
  // 97 rotor radius, 16 bars at radius 82, and four parallel closed flux loops.
  svg.innerHTML = `
    <defs>
      <radialGradient id="metal-${component}"><stop stop-color="#f9faf5"/><stop offset=".8" stop-color="#d8dfd6"/><stop offset="1" stop-color="#aabcb2"/></radialGradient>
      ${[
        ['positive', positive],
        ['negative', negative],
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
    <text x="108" y="39" fill="#a6233d" font-size="17">n₀ ↶</text><text x="266" y="357" fill="#176e5d" class="rotor-label" font-size="20">转子 n</text>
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
  const ratio = ratios[component];
  const slip = 1 - ratio;
  const lag = Math.atan(Math.abs(slip) * 0.8);
  const amplitude = Math.abs(slip) / Math.hypot(0.35, slip);
  svg.querySelector('.rotor-label').textContent =
    ratio === 0 ? 'n = 0 · 静止' : ratio < 0 ? '转子 n ↷' : '转子 n ↶';
  return {
    draw() {
      const fieldAngle = elapsed * 0.8;
      const rotorAngle = fieldAngle * ratio;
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
        const alpha = position - fieldAngle;
        // Signed slip reverses the active current and mean torque in generation;
        // the reactive component continues to oppose the main field.
        const current =
          amplitude *
          (Math.sign(slip) * Math.cos(lag) * Math.cos(alpha) -
            Math.sin(lag) * Math.sin(alpha));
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
            `M${x + 266} ${y + 187}l${vector.x * 25} ${-vector.y * 25}`,
          );
          force.setAttribute(
            'stroke',
            vector.torque >= 0 ? positive : negative,
          );
          force.setAttribute('marker-end', `url(#${sign}-${component})`);
          force.setAttribute('opacity', Math.abs(current) < 0.06 ? 0 : 1);
        }
      }
    },
  };
}
const motors = [...document.querySelectorAll('.motor-mount')].map(createMotor);
function draw() {
  motors.forEach((motor) => motor.draw());
}
function syncButton() {
  motion.textContent = paused ? '继续动画' : '暂停动画';
  motion.setAttribute('aria-pressed', String(paused));
}
function tick(time) {
  if (!paused && !document.hidden && lastTime !== undefined)
    elapsed += Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;
  draw();
  if (!paused && !document.hidden) animationId = requestAnimationFrame(tick);
}
function restart() {
  cancelAnimationFrame(animationId);
  lastTime = undefined;
  if (!paused && !document.hidden) animationId = requestAnimationFrame(tick);
}
motion.addEventListener('click', () => {
  paused = !paused;
  syncButton();
  restart();
});
document.querySelector('#states-reset').addEventListener('click', () => {
  elapsed = 0;
  lastTime = undefined;
  draw();
});
reducedMotion.addEventListener('change', () => {
  paused = reducedMotion.matches;
  syncButton();
  restart();
});
document.addEventListener('visibilitychange', restart);
// Retain native keyboard activation and avoid navigation during control gestures.
const controls = document.querySelector('.controls');
controls.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.stopPropagation();
});
controls.addEventListener('touchstart', (event) => event.stopPropagation(), {
  passive: true,
});
controls.addEventListener('touchend', (event) => event.stopPropagation(), {
  passive: true,
});
syncButton();
draw();
restart();
