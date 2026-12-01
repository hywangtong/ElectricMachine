import { WINDING_PHASES } from './induction-multipole-field-model.mjs';
import {
  PHASES,
  TURN,
  phaseCurrent,
} from './induction-rotating-field-model.mjs';
import {
  circle,
  createTwoPoleStator,
  line,
} from './induction-two-pole-stator.mjs';

const statorCanvas = document.querySelector('#sequence-stator');
const drawStator = createTwoPoleStator(statorCanvas.getContext('2d'));
const waves = document.querySelector('#sequence-waves').getContext('2d');
const direction = document.querySelector('#sequence-direction');
const order = document.querySelector('#sequence-order');
const orderLabels = order.querySelectorAll('span:not([aria-hidden])');
const swap = document.querySelector('#sequence-swap');
const play = document.querySelector('#sequence-play');
const currentLabels = ['i₁', 'i₂', 'i₃'];
const guide = '#a4b9ad';
const cycleMilliseconds = 4000;
let windings;
let angle = 0;
let reversed = false;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let previousTime;
let animationId;

const plotX = (fraction) => 45 + 709 * fraction;
const plotY = (value) => 80 - 43 * value;
const wavePaths = PHASES.map(({ angle: phaseAngle }) => {
  const path = new Path2D();
  path.moveTo(plotX(0), plotY(phaseCurrent(0, phaseAngle)));
  for (let step = 1; step <= 120; step++) {
    const fraction = step / 120;
    path.lineTo(
      plotX(fraction),
      plotY(phaseCurrent(fraction * TURN, phaseAngle)),
    );
  }
  return path;
});

function drawWaves(currents) {
  waves.clearRect(0, 0, waves.canvas.width, waves.canvas.height);
  waves.font = '600 16px "Segoe UI", "Microsoft YaHei", sans-serif';
  waves.fillStyle = '#4f6861';
  waves.textAlign = 'center';
  for (const [index, tick] of ['0', '6.7', '13.3', '20'].entries()) {
    const x = plotX(index / 3);
    line(waves, [x, 29], [x, 131], '#dce5dc');
    waves.fillText(tick, x, 156);
  }
  waves.fillText('ms', 782, 156);
  line(waves, [plotX(0), plotY(0)], [plotX(1), plotY(0)], guide);

  const cursor = plotX(angle / TURN);
  line(waves, [cursor, 29], [cursor, 133], '#536d66', 1.5);
  for (const [index, { color, label, phase }] of windings.entries()) {
    const peak = plotX(phase / 3);
    waves.strokeStyle = color;
    waves.lineWidth = 2.6;
    waves.stroke(wavePaths[phase]);
    waves.fillStyle = color;
    waves.fillText(label, peak, 21);
    circle(waves, [peak, plotY(1)], 5, '#fffefa', color);
    circle(waves, [cursor, plotY(currents[index])], 5.5, color, '#fffefa');
  }
}

function render() {
  const currents = windings.map(({ phase }) =>
    phaseCurrent(angle, PHASES[phase].angle),
  );
  drawStator(windings, currents);
  drawWaves(currents);
}

function animate(now) {
  if (previousTime !== undefined) {
    angle = (angle + ((now - previousTime) / cycleMilliseconds) * TURN) % TURN;
    render();
  }
  previousTime = now;
  animationId = requestAnimationFrame(animate);
}

function syncPlayback() {
  cancelAnimationFrame(animationId);
  previousTime = undefined;
  play.textContent = playing ? '暂停动画' : '播放动画';
  if (playing) animationId = requestAnimationFrame(animate);
}

function updateConnections() {
  const connection = reversed ? [1, 0, 2] : [0, 1, 2];
  windings = WINDING_PHASES.map((winding, index) => {
    const phase = connection[index];
    return {
      ...winding,
      phase,
      label: `${PHASES[phase].name} 相 · ${winding.name}`,
    };
  });
  swap.setAttribute('aria-pressed', String(reversed));
  direction.textContent = reversed ? '顺时针' : '逆时针';
  const connections = windings.map(({ label }) => label.replace(' · ', '接'));
  statorCanvas.setAttribute(
    'aria-label',
    `两极定子的供电接线为 ${connections.join('、')}。槽内点叉标出电流方向，虚线为磁通回路及 N、S 极。`,
  );
  orderLabels.forEach((label, index) => {
    const { name } = windings[connection.indexOf(index)];
    label.className = `phase-${name.toLowerCase()}`;
    label.textContent = `${name}(${currentLabels[index]})`;
  });
}

swap.addEventListener('click', () => {
  reversed = !reversed;
  updateConnections();
  render();
});

play.addEventListener('click', () => {
  playing = !playing;
  syncPlayback();
});

for (const button of [swap, play]) {
  button.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
  for (const type of ['touchstart', 'touchend']) {
    button.addEventListener(type, (event) => event.stopPropagation(), {
      passive: true,
    });
  }
}

updateConnections();
render();
syncPlayback();
