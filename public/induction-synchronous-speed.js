import {
  PHASES,
  TURN,
  phaseCurrent,
  sumField,
  windingSides,
} from './induction-rotating-field-model.mjs';

const frequencyInput = document.getElementById('frequency');
const frequencyValue = document.getElementById('frequency-value');
const play = document.getElementById('sync-play');
const magnetButton = document.getElementById('sync-magnet');
const magnetNote = document.getElementById('sync-magnet-note');
const stator = document.getElementById('sync-stator').getContext('2d');
const plot = document.getElementById('sync-currents').getContext('2d');
const period = document.getElementById('sync-period');
const factor = document.getElementById('sync-factor');
const speed = document.getElementById('sync-speed');
const conversion = document.getElementById('sync-conversion');
const slowdown = 100;
const fieldColor = '#a6233d';
const guide = '#a4b9ad';
const center = [stator.canvas.width / 2, stator.canvas.height / 2];
const loopOffset = 30;
const returnRadius = 138;
const returnAngle = (70 * Math.PI) / 180;
const returnX = returnRadius * Math.cos(returnAngle);
const returnY = returnRadius * Math.sin(returnAngle);
const fieldLoop = new Path2D();
fieldLoop.moveTo(loopOffset, -114);
fieldLoop.lineTo(loopOffset, 114);
fieldLoop.quadraticCurveTo(loopOffset, returnRadius, returnX, returnY);
fieldLoop.arc(0, 0, returnRadius, returnAngle, -returnAngle, true);
fieldLoop.quadraticCurveTo(loopOffset, -returnRadius, loopOffset, -114);
fieldLoop.closePath();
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

function line(ctx, [startX, startY], [endX, endY], color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx, [x, y], radius, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TURN);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function statorPoint(direction, radius) {
  return [
    center[0] + radius * Math.cos(direction),
    center[1] - radius * Math.sin(direction),
  ];
}

function drawField(direction) {
  stator.save();
  stator.translate(...center);
  // The straight sections cross the bore from N to S.
  stator.rotate(-Math.PI / 2 - direction);
  stator.strokeStyle = fieldColor;
  stator.fillStyle = fieldColor;
  stator.lineWidth = 2.8;
  for (const side of [-1, 1]) {
    stator.save();
    stator.scale(side, 1);
    stator.setLineDash([9, 7]);
    stator.stroke(fieldLoop);
    stator.beginPath();
    stator.moveTo(loopOffset, 8);
    stator.lineTo(loopOffset - 7, -7);
    stator.lineTo(loopOffset, -2);
    stator.lineTo(loopOffset + 7, -7);
    stator.closePath();
    stator.fill();
    stator.restore();
  }
  stator.restore();

  stator.font = '700 29px Cambria, "Times New Roman", serif';
  stator.textAlign = 'center';
  stator.textBaseline = 'middle';
  stator.fillStyle = '#243784';
  stator.fillText('N', ...statorPoint(direction + Math.PI, 77));
  stator.fillText('S', ...statorPoint(direction, 77));
}

function drawMagnet(direction) {
  stator.save();
  stator.translate(...center);
  stator.rotate(-direction);
  stator.beginPath();
  stator.roundRect(-53, -18, 106, 36, 7);
  stator.save();
  stator.clip();
  stator.fillStyle = '#296384';
  stator.fillRect(-53, -18, 53, 36);
  stator.fillStyle = '#b53945';
  stator.fillRect(0, -18, 53, 36);
  stator.restore();
  stator.lineWidth = 1.5;
  stator.strokeStyle = '#384f57';
  stator.stroke();
  stator.restore();

  stator.font = '700 22px Cambria, "Times New Roman", serif';
  stator.fillStyle = '#fffefa';
  stator.fillText('S', ...statorPoint(direction + Math.PI, 27));
  stator.fillText('N', ...statorPoint(direction, 27));
}

function drawStator(currents) {
  stator.clearRect(0, 0, stator.canvas.width, stator.canvas.height);
  circle(stator, center, 148, '#dbe7dc', guide);
  circle(stator, center, 112, '#f9fbf5', guide);

  stator.save();
  stator.globalAlpha = 0.58;
  stator.setLineDash([4, 6]);
  for (const phase of PHASES) {
    line(
      stator,
      statorPoint(phase.angle + Math.PI, 148),
      statorPoint(phase.angle, 148),
      phase.color,
      1.5,
    );
  }
  stator.restore();

  const fieldX = sumField(0, currents);
  const fieldY = sumField(Math.PI / 2, currents);
  const direction = Math.atan2(fieldY, fieldX);
  drawField(direction);
  if (magnetLag !== null) drawMagnet(direction - magnetLag);

  stator.font = '600 16px "Segoe UI", "Microsoft YaHei", sans-serif';
  stator.textAlign = 'center';
  stator.textBaseline = 'middle';
  for (const [index, phase] of PHASES.entries()) {
    for (const side of windingSides(phase.angle, currents[index])) {
      const point = statorPoint(side.angle, 130);
      const [x, y] = point;
      circle(stator, point, 11, '#fffefa', phase.color);
      if (side.current > 0.015) circle(stator, point, 3.7, phase.color);
      if (side.current < -0.015) {
        line(stator, [x - 4, y - 4], [x + 4, y + 4], phase.color, 2);
        line(stator, [x - 4, y + 4], [x + 4, y - 4], phase.color, 2);
      }
    }
    stator.fillStyle = phase.color;
    stator.fillText(`${phase.name} 相轴`, ...statorPoint(phase.angle, 176));
  }
}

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
  drawStator(currents);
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
