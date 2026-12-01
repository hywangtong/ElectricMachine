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

const frequencyInput = document.getElementById('frequency');
const frequencyValue = document.getElementById('frequency-value');
const play = document.getElementById('sync-play');
const magnetButton = document.getElementById('sync-magnet');
const magnetNote = document.getElementById('sync-magnet-note');
const drawStator = createTwoPoleStator(
  document.getElementById('sync-stator').getContext('2d'),
);
const plot = document.getElementById('sync-currents').getContext('2d');
const period = document.getElementById('sync-period');
const factor = document.getElementById('sync-factor');
const speed = document.getElementById('sync-speed');
const conversion = document.getElementById('sync-conversion');
const slowdown = 100;
const guide = '#a4b9ad';
const plotLeft = 15;
const plotRight = plot.canvas.width - 15;
const plotMiddle = plot.canvas.height / 2;
const formatPeriod = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 2,
});

let frequency = Number(frequencyInput.value);
let angle = 0;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let magnetLag = null;
let previousTime;
let animationId;

function plotY(current) {
  return plotMiddle - 61 * current;
}

const waves = PHASES.map(({ angle: axis }) => {
  const path = new Path2D();
  path.moveTo(plotLeft, plotY(phaseCurrent(0, axis)));
  for (let step = 1; step <= 160; step += 1) {
    const fraction = step / 160;
    path.lineTo(
      plotLeft + (plotRight - plotLeft) * fraction,
      plotY(phaseCurrent(TURN * fraction, axis)),
    );
  }
  return path;
});

function drawCurrents(currents) {
  plot.clearRect(0, 0, plot.canvas.width, plot.canvas.height);
  line(plot, [plotLeft, plotMiddle], [plotRight, plotMiddle], guide);
  const cursorX = frequency
    ? plotLeft + ((plotRight - plotLeft) * angle) / TURN
    : plotLeft;

  plot.setLineDash([4, 4]);
  line(plot, [cursorX, 5], [cursorX, plot.canvas.height - 5], guide);
  plot.setLineDash([]);
  PHASES.forEach(({ color }, index) => {
    if (frequency) {
      plot.strokeStyle = color;
      plot.lineWidth = 2.5;
      plot.stroke(waves[index]);
    } else {
      const y = plotY(currents[index]);
      line(plot, [plotLeft, y], [plotRight, y], color, 2.5);
    }
  });
  PHASES.forEach(({ color }, index) => {
    circle(plot, [cursorX, plotY(currents[index])], 5, color, '#fffefa');
  });
}

function render() {
  const currents = PHASES.map(({ angle: axis }) => phaseCurrent(angle, axis));
  drawStator(PHASES, currents, magnetLag);
  drawCurrents(currents);
}

function updateReadings() {
  const rpm = 60 * frequency;
  frequencyValue.value = `${frequency} Hz`;
  frequencyInput.setAttribute('aria-valuetext', frequencyValue.value);
  factor.textContent = frequency;
  speed.value = `${rpm} r/min`;
  period.textContent = frequency
    ? `一个电周期 T₁ = ${formatPeriod.format(1000 / frequency)} ms`
    : '0 Hz 时，电流保持当前值，磁场方向固定';
  conversion.textContent = `每秒转 ${frequency} 圈 × 每分钟 60 秒 = 每分钟转 ${rpm} 圈`;
}

function needsAnimation() {
  return frequency > 0 || (magnetLag ?? 0) > 0;
}

function animate(time) {
  if (previousTime !== undefined) {
    const seconds = (time - previousTime) / 1000;
    angle = (angle + (TURN * frequency * seconds) / slowdown) % TURN;
    if (magnetLag > 0) {
      // Illustrate alignment as the rotor catches up to the rotating field.
      magnetLag *= Math.exp(-6 * seconds);
      if (magnetLag < 0.01) magnetLag = 0;
    }
    render();
  }
  previousTime = time;
  if (needsAnimation()) animationId = requestAnimationFrame(animate);
}

function syncPlayback() {
  cancelAnimationFrame(animationId);
  previousTime = undefined;
  play.textContent = playing ? '暂停动画' : '播放动画';
  if (playing && needsAnimation()) animationId = requestAnimationFrame(animate);
}

frequencyInput.addEventListener('input', () => {
  const wasStopped = frequency === 0;
  frequency = Number(frequencyInput.value);
  updateReadings();
  render();
  if (wasStopped !== (frequency === 0)) syncPlayback();
});

play.addEventListener('click', () => {
  playing = !playing;
  syncPlayback();
});

magnetButton.addEventListener('click', () => {
  const insert = magnetLag === null;
  magnetLag = insert ? Math.PI / 2 : null;
  magnetButton.textContent = insert ? '移除磁铁' : '放入磁铁';
  magnetNote.hidden = !insert;
  render();
  if (frequency === 0) syncPlayback();
});

frequencyInput.addEventListener('keydown', (event) => {
  if (
    [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'PageUp',
      'PageDown',
    ].includes(event.key)
  ) {
    event.stopPropagation();
  }
});
for (const button of [play, magnetButton]) {
  button.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
}
for (const control of [frequencyInput, play, magnetButton]) {
  for (const type of ['touchstart', 'touchend']) {
    control.addEventListener(type, (event) => event.stopPropagation(), {
      passive: true,
    });
  }
}

updateReadings();
render();
syncPlayback();
