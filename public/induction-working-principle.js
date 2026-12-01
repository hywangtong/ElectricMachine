const svgNamespace = 'http://www.w3.org/2000/svg';
const turn = Math.PI * 2;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const steps = [
  [
    '给定子通入三相交流电',
    '三相绕组在空间对称分布，三相电流在时间上互差 120°。',
  ],
  [
    '三相磁场合成为旋转磁场',
    '合成磁场以同步转速 n₀ 旋转；转子此时还没有转动。',
  ],
  [
    '切割导体，感应产生 e 和 i',
    '旋转磁场切割转子导体，感应出 e；转子导条与端环构成闭合回路，产生 i。',
  ],
  [
    '电磁力合成电磁转矩',
    '载流导体在磁场中受力，合成转矩 T，方向与旋转磁场一致。',
  ],
  [
    '转子沿磁场方向加速',
    '电磁转矩克服阻转矩后，转子开始旋转；电动运行时 n < n₀。',
  ],
  [
    '通过轴把机械能传给负载',
    '转子带动风机等负载。保留转速差，才能持续感应电流与转矩。',
  ],
];
const stepButtons = [...document.querySelectorAll('[data-step]')];
const back = document.querySelector('#principle-back');
const next = document.querySelector('#principle-next');
const play = document.querySelector('#principle-play');
const motion = document.querySelector('#principle-motion');
const rotor = document.querySelector('#rotor');
const fieldVector = document.querySelector('#field-vector');
const poles = [...fieldVector.querySelectorAll('.pole')];
const fan = document.querySelector('#fan');
const currents = [];
const forces = [];
const windings = [];
let step = 1;
let automatic = false;
let paused = false;
let elapsed = 0;
let fieldAngle = 0;
let rotorAngle = 0;
let rotorSpeed = 0;
let lastTime;
let animationId;

function element(tag, attributes, parent, text) {
  const node = document.createElementNS(svgNamespace, tag);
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
const fieldLoops = document.querySelector('#field-loops');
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
    // Parallel N→S chords cross the rotor; the return arcs close in the stator.
    element(
      'path',
      {
        class: 'field-loop',
        d: `M${-chordX} ${y}H${chordX}Q${radius} ${y} ${returnX} ${returnY}A${radius} ${radius} 0 0 ${side > 0 ? 1 : 0} ${-returnX} ${returnY}Q${-radius} ${y} ${-chordX} ${y}Z`,
      },
      fieldLoops,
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
        fieldLoops,
      );
    }
  }
}
const slots = document.querySelector('#stator-slots');
for (let index = 0; index < 36; index++) {
  const angle = (index / 36) * turn;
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
    slots,
  );
}

for (let index = 0; index < 6; index++) {
  const angle = (index * turn) / 6;
  const [x, y] = point(angle, 140);
  const color = ['#bd404b', '#24779f', '#936000'][index % 3];
  const winding = element('g', {}, document.querySelector('#windings'));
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
    winding,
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
    winding,
  );
  const [labelX, labelY] = point(angle, 176);
  element(
    'text',
    {
      x: labelX + 266,
      y: labelY + 193,
      fill: color,
      'font-size': 16,
      'font-weight': 650,
    },
    winding,
    ['U', 'W′', 'V', 'U′', 'W', 'V′'][index],
  );
  windings.push({ angle, mark });
}

for (let index = 0; index < 16; index++) {
  const angle = (index * turn) / 16;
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
    document.querySelector('#rotor-ribs'),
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
    document.querySelector('#rotor-bars'),
  );
  const current = element(
    'text',
    {
      'font-size': 22,
      'font-weight': 700,
      fill: '#125a86',
      'dominant-baseline': 'central',
    },
    document.querySelector('#current-markers'),
  );
  currents.push({ angle, current });
  if (index % 2 === 0) {
    const force = element(
      'path',
      {
        fill: 'none',
        stroke: '#ba6b20',
        'stroke-width': 2.8,
        'marker-end': 'url(#force-arrow)',
      },
      document.querySelector('#force-vectors'),
    );
    forces.push({ angle, force });
  }
}

for (let index = 0; index < 5; index++) {
  element(
    'path',
    {
      d: 'M0-7C9-41 37-47 34-27C33-12 16-4 0 7Z',
      fill: '#78998a',
      stroke: '#547b68',
      'stroke-width': 1,
      transform: `rotate(${index * 72})`,
    },
    fan,
  );
}

function showStep(value) {
  step = Math.max(1, Math.min(steps.length, value));
  elapsed = 0;
  stepButtons.forEach((button) => {
    const selected = Number(button.dataset.step) === step;
    button.classList.toggle('reached', Number(button.dataset.step) <= step);
    if (selected) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-visible], [data-link]').forEach((node) => {
    node.classList.toggle(
      'reached',
      Number(node.dataset.visible ?? node.dataset.link) <= step,
    );
  });
  document.querySelector('#stage-tag').textContent =
    `0${step} / 0${steps.length}`;
  document.querySelector('#stage-title').textContent = steps[step - 1][0];
  document.querySelector('#stage-description').textContent = steps[step - 1][1];
  document.querySelector('#principle-takeaway').textContent =
    step >= 5
      ? '为什么叫“异步”？电动运行时 n < n₀，有转速差才能持续感应。'
      : '能量路径：三相交流电能 → 磁场 → 转子机械能 → 负载';
  back.disabled = step === 1;
  next.disabled = step === steps.length;
  if (step < 5) {
    rotorAngle = 0;
    rotorSpeed = 0;
  }
  if (step === steps.length) setAutomatic(false);
  draw();
}

function setAutomatic(value) {
  automatic = value;
  elapsed = 0;
  play.textContent = automatic ? '暂停推进' : '自动演示';
  play.setAttribute('aria-pressed', String(automatic));
}

function setPaused(value) {
  paused = value;
  lastTime = undefined;
  motion.textContent = paused ? '继续动画' : '暂停动画';
  motion.setAttribute('aria-pressed', String(paused));
}

function draw() {
  poles.forEach((pole) =>
    pole.setAttribute(
      'transform',
      `rotate(${(fieldAngle * 180) / Math.PI} ${pole.getAttribute('x')} ${pole.getAttribute('y')})`,
    ),
  );
  fieldVector.setAttribute(
    'transform',
    `translate(266 187) rotate(${(-fieldAngle * 180) / Math.PI})`,
  );
  rotor.setAttribute(
    'transform',
    `translate(266 187) rotate(${(-rotorAngle * 180) / Math.PI})`,
  );
  fan.setAttribute(
    'transform',
    `translate(510 282) rotate(${step === steps.length ? (-rotorAngle * 180) / Math.PI : 0})`,
  );
  windings.forEach(({ angle, mark }) => {
    const value = Math.sin(angle - fieldAngle);
    mark.textContent = Math.abs(value) < 0.08 ? '·' : value > 0 ? '⊙' : '⊗';
  });
  currents.forEach(({ angle, current }) => {
    const position = angle + rotorAngle;
    const [x, y] = point(position, 82);
    const value = Math.cos(position - fieldAngle);
    current.setAttribute('x', x + 266);
    current.setAttribute('y', y + 187);
    current.textContent = Math.abs(value) < 0.12 ? '' : value > 0 ? '⊙' : '⊗';
    current.setAttribute('opacity', Math.max(0.3, Math.abs(value)));
  });
  forces.forEach(({ angle, force }) => {
    const position = angle + rotorAngle;
    const [x, y] = point(position, 82);
    // For B=(cos θ,sin θ), induced axial current ∝ cos(φ−θ).
    // F=i(l×B); its tangential component is proportional to cos²(φ−θ).
    const value = Math.cos(position - fieldAngle);
    const dx = -Math.sin(fieldAngle) * value * 33;
    const dy = -Math.cos(fieldAngle) * value * 33;
    force.setAttribute('d', `M${x + 266} ${y + 187}l${dx} ${dy}`);
    force.setAttribute('opacity', Math.abs(value) < 0.15 ? 0 : 1);
  });
}

function frame(now) {
  const dt =
    lastTime === undefined ? 0 : Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  if (!paused && !reducedMotion.matches) {
    if (step >= 2) fieldAngle = (fieldAngle + dt * 0.85) % turn;
    if (step >= 5) {
      // Normalized illustrative acceleration; the rotor remains below n₀.
      rotorSpeed += (0.84 - rotorSpeed) * (1 - Math.exp(-dt * 0.7));
      rotorAngle = (rotorAngle + dt * 0.85 * rotorSpeed) % turn;
    }
    draw();
  }
  if (!paused && automatic) {
    elapsed += dt;
    if (elapsed >= 4.5) showStep(step + 1);
  }
  animationId = requestAnimationFrame(frame);
}

stepButtons.forEach((button) =>
  button.addEventListener('click', () => {
    setAutomatic(false);
    showStep(Number(button.dataset.step));
  }),
);
back.addEventListener('click', () => {
  setAutomatic(false);
  showStep(step - 1);
});
next.addEventListener('click', () => {
  setAutomatic(false);
  showStep(step + 1);
});
document.querySelector('#principle-reset').addEventListener('click', () => {
  setAutomatic(false);
  setPaused(false);
  fieldAngle = 0;
  showStep(1);
});
play.addEventListener('click', () => {
  if (step === steps.length) {
    fieldAngle = 0;
    showStep(1);
  }
  setAutomatic(!automatic);
  if (automatic) setPaused(false);
});
motion.addEventListener('click', () => setPaused(!paused));
// Keep Space native on buttons while preserving all other course shortcuts.
document.addEventListener(
  'keydown',
  (event) => {
    if (
      event.key === ' ' &&
      event.target instanceof Element &&
      event.target.closest('button')
    )
      event.stopImmediatePropagation();
  },
  true,
);
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(animationId);
  lastTime = undefined;
  if (!document.hidden) animationId = requestAnimationFrame(frame);
});
showStep(1);
animationId = requestAnimationFrame(frame);
