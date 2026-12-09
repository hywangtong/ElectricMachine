import {
  F1,
  N0,
  rotorRelations,
  advanceAngles,
  viewAngles,
  normalizedEmf,
} from './induction-rotor-relations-model.mjs';

const speedInput = document.getElementById('rotor-speed');
const motion = document.getElementById('motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !reducedMotion.matches;
let field = 0;
let rotor = 0;
let previous;
let frame;
let values = rotorRelations(Number(speedInput.value));

const setText = (id, value) => {
  document.getElementById(id).textContent = value;
};
const degrees = (angle) => (angle * 180) / Math.PI;

function makeView(id) {
  const group = document.getElementById(id);
  group.innerHTML = `
    <g class="stator-disc">
    <circle r="123" fill="#e7eee7" stroke="#afc3b4" stroke-width="3"/>
    <circle r="106" fill="#fffdf6" stroke="#bed0c0" stroke-width="2"/>
    ${Array.from({ length: 24 }, (_, i) => `<path d="M0 -109V-119" stroke="#91ab9d" stroke-width="4" transform="rotate(${i * 15})"/>`).join('')}
    <path d="M-7 -128H7L0 -113Z" fill="#416b9b"/>
    <circle cx="0" cy="-116" r="3" fill="#fff"/>
    </g>
    <g class="rotor-disc"><circle r="86" fill="url(#rotor-metal)" stroke="#9eafa3" stroke-width="2"/>
      ${Array.from({ length: 16 }, (_, i) => `<circle cx="0" cy="-74" r="4" fill="#b6b8a7" transform="rotate(${i * 22.5})"/>`).join('')}
      <path d="M0 -69V69" stroke="#b7672c" stroke-width="6"/>
      <circle cy="-69" r="9" fill="#b7672c" stroke="#fffaf0" stroke-width="2"/>
      <text x="0" y="-65" fill="white" font-size="12" text-anchor="middle">A</text>
      <circle cy="69" r="8" fill="#b7672c" stroke="#fffaf0" stroke-width="2"/>
    </g>
    <g class="field-disc" fill="none" stroke="#287e70" stroke-width="3" marker-end="url(#field-arrow)">
      <path d="M-55 0H55"/><path d="M-48 -32Q0 -45 48 -32"/><path d="M-48 32Q0 45 48 32"/>
      <path d="M-95 -44A105 105 0 0 1 44 -95"/>
      <text x="-96" y="8" fill="#287e70" stroke="none" font-size="20" text-anchor="middle">N</text>
      <text x="96" y="8" fill="#287e70" stroke="none" font-size="20" text-anchor="middle">S</text>
    </g>
    <circle r="17" fill="#e8ece4" stroke="#8c9f93" stroke-width="2"/><circle r="5" fill="#718b7e"/>`;
  return {
    stator: group.querySelector('.stator-disc'),
    field: group.querySelector('.field-disc'),
    rotor: group.querySelector('.rotor-disc'),
  };
}
const statorView = makeView('stationary-view');
const rotorView = makeView('rotor-view');

function render() {
  for (const [view, referenceAngle] of [
    [statorView, 0],
    [rotorView, rotor],
  ]) {
    const angles = viewAngles(field, rotor, referenceAngle);
    for (const part of ['stator', 'rotor', 'field']) {
      view[part].setAttribute('transform', `rotate(${degrees(angles[part])})`);
    }
  }
  const wave = Array.from({ length: 401 }, (_, i) => {
    const t = (i / 400) * 0.1;
    const y =
      57 -
      41 *
        normalizedEmf(
          values.s,
          field - rotor + 2 * Math.PI * F1 * values.s * t,
        );
    return `${i ? 'L' : 'M'}${42 + (i / 400) * 672},${y}`;
  }).join(' ');
  document.getElementById('wave-path').setAttribute('d', wave);
  document
    .getElementById('wave-dot')
    .setAttribute('cy', 57 - 41 * normalizedEmf(values.s, field - rotor));
}

function update() {
  values = rotorRelations(Number(speedInput.value));
  const { n, s, relativeSpeed, f2, e2s, x2s } = values;
  setText('speed-value', `${n} r/min`);
  speedInput.setAttribute(
    'aria-valuetext',
    `${n} 转每分，转差率 ${s.toFixed(3)}`,
  );
  setText('slip-value', s.toFixed(3));
  setText('rotor-rpm', `${n}`);
  setText('relative-rpm', `${relativeSpeed} r/min`);
  setText('frequency-value', `${f2.toFixed(2)} Hz`);
  setText('emf-value', `${e2s.toFixed(2)} V`);
  setText('reactance-value', `${x2s.toFixed(2)} Ω`);
  setText(
    'wave-period',
    f2 === 0 ? '无交变感应电势' : `周期 T₂ = ${(1 / f2).toFixed(3)} s`,
  );
  setText(
    'state-title',
    n === 0
      ? '转子静止：s = 1，f₂ = f₁'
      : n === N0
        ? '同步极限：s = 0，f₂ = 0'
        : `电动运行：n < n₀，0 < s < 1`,
  );
  setText(
    'state-description',
    n === 0
      ? '转子不动，磁场扫过绕组最快；E₂ₛ = E₂₀，X₂ₛ = X₂₀。'
      : n === N0
        ? '磁场与绕组相对静止，E₂ₛ = 0；无感应转子电流，不能产生持续电磁转矩。'
        : '两者同向旋转；提高 n → 相对转速减小 → f₂、E₂ₛ、X₂ₛ 同比例减小。',
  );
  document
    .querySelectorAll('[data-speed]')
    .forEach((button) =>
      button.setAttribute(
        'aria-pressed',
        String(Number(button.dataset.speed) === n),
      ),
    );
  render();
}

function animate(time) {
  if (previous !== undefined) {
    const seconds = Math.min((time - previous) / 1000, 0.05);
    const next = advanceAngles(field, rotor, seconds, values.n);
    field = next.field;
    rotor = next.rotor;
  }
  previous = time;
  render();
  frame = requestAnimationFrame(animate);
}

function syncMotion() {
  cancelAnimationFrame(frame);
  previous = undefined;
  motion.textContent = playing ? '暂停动画' : '继续动画';
  motion.setAttribute('aria-pressed', String(!playing));
  if (playing && !document.hidden) frame = requestAnimationFrame(animate);
}
speedInput.addEventListener('input', update);
document.querySelectorAll('[data-speed]').forEach((button) =>
  button.addEventListener('click', () => {
    speedInput.value = button.dataset.speed;
    update();
  }),
);
motion.addEventListener('click', () => {
  playing = !playing;
  syncMotion();
});
reducedMotion.addEventListener('change', () => {
  playing = !reducedMotion.matches;
  syncMotion();
});
document.addEventListener('visibilitychange', syncMotion);

// Controls retain native keyboard/touch behavior; other gestures navigate slides.
document.addEventListener('keydown', (event) => {
  if (event.target.closest('input, button')) return;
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
    touchStart = event.target.closest('input, button')
      ? undefined
      : event.changedTouches[0];
  },
  { passive: true },
);
document.addEventListener(
  'touchend',
  (event) => {
    const start = touchStart;
    touchStart = undefined;
    if (!start || window.parent === window) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (
      Math.abs(dx) > 60 &&
      Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5
    ) {
      window.parent.document.body.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: dx < 0 ? 'ArrowRight' : 'ArrowLeft',
          bubbles: true,
        }),
      );
    }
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
update();
syncMotion();
