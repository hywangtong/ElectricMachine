import {
  DURATION,
  PHASES,
  STAGE_STARTS,
  TURN,
  demoFrame,
  radialField,
  sumField,
  windingSides,
} from './induction-rotating-field-model.mjs';

const plotCanvas = document.querySelector('#field-plot');
const statorCanvas = document.querySelector('#field-stator');
const plot = plotCanvas.getContext('2d');
const stator = statorCanvas.getContext('2d');
const steps = [...document.querySelectorAll('.field-stages button')];
const play = document.querySelector('#field-play');
const restart = document.querySelector('#field-restart');
const progress = document.querySelector('#field-progress');
const time = document.querySelector('#field-time');
const plotTitle = document.querySelector('#plot-title');
const stageDetail = document.querySelector('#stage-detail');
const equation = document.querySelector('#field-equation');
const excitationMode = document.querySelector('#excitation-mode');

const fieldColor = '#14705f';
const axisColor = '#526d63';
const phasePlotColors = ['#a38b8f', '#a0957f', '#8497a1'];
const cx = 344;
const cy = 187;
const airGap = 93;
const phaseVectorScale = 44;

function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx, x, y, radius, color, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TURN);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function label(ctx, text, x, y, color = axisColor, align = 'center') {
  ctx.font = '600 15px Segoe UI, Microsoft YaHei, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function point(angle, radius) {
  return [cx + radius * Math.cos(angle), cy - radius * Math.sin(angle)];
}

function arrow(ctx, x1, y1, x2, y2, color, width = 2.2, maxHead = 8) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = Math.min(maxHead, Math.hypot(x2 - x1, y2 - y1) * 0.45);
  const headAngle = 0.46;
  const headBase = head * Math.cos(headAngle);
  line(
    ctx,
    x1,
    y1,
    x2 - headBase * Math.cos(angle),
    y2 - headBase * Math.sin(angle),
    color,
    width,
  );
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - head * Math.cos(angle - headAngle),
    y2 - head * Math.sin(angle - headAngle),
  );
  ctx.lineTo(
    x2 - head * Math.cos(angle + headAngle),
    y2 - head * Math.sin(angle + headAngle),
  );
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawExcitation(phase, alternating) {
  const { name, color } = PHASES[phase];
  const left = 58;
  const right = 148;
  const top = 155;
  const bottom = 218;
  const mid = (top + bottom) / 2;
  line(stator, left, top, right, top, color, 2);
  line(stator, right, top, right, mid - 16, color, 2);
  line(stator, right, mid + 16, right, bottom, color, 2);
  line(stator, left, bottom, right, bottom, color, 2);
  line(stator, left, top, left, mid - 13, color, 2);
  line(stator, left, mid + 13, left, bottom, color, 2);

  stator.beginPath();
  for (let turn = 0; turn < 4; turn++) {
    stator.arc(right, mid - 12 + turn * 8, 4, -Math.PI / 2, Math.PI / 2);
  }
  stator.strokeStyle = color;
  stator.lineWidth = 2;
  stator.stroke();

  if (alternating) {
    circle(stator, left, mid, 13, color, '#eff4ee');
    label(stator, '∿', left, mid, color);
  } else {
    line(stator, left, mid - 13, left, mid - 4, color, 2);
    line(stator, left, mid + 4, left, mid + 13, color, 2);
    line(stator, left - 11, mid - 4, left + 11, mid - 4, color, 2);
    line(stator, left - 6, mid + 4, left + 6, mid + 4, color, 2);
  }
  label(stator, `${name} 相励磁`, (left + right) / 2, bottom + 20, color);
}

function drawPlot(frame) {
  const { stage, phase, probe, timeAngle, currents, rotating, clearPlot } =
    frame;
  const pulsating = stage === 2;
  const x = (angle) => 52 + (angle / TURN) * 522;
  const y = (value) => 119 - value * (rotating ? 56 : 76);
  plot.clearRect(0, 0, plotCanvas.width, plotCanvas.height);
  label(plot, 'B / Bₘ', 52, 13);
  const amplitude = rotating ? 1.5 : 1;
  for (const value of [-amplitude, 0, amplitude]) {
    line(
      plot,
      x(0),
      y(value),
      x(TURN),
      y(value),
      value ? '#dce5dc' : '#9aada4',
    );
    label(
      plot,
      value > 0 ? `+${value}` : `${value}`,
      41,
      y(value),
      axisColor,
      'right',
    );
  }
  for (let degrees = 0; degrees <= 360; degrees += 60) {
    const at = x((degrees / 360) * TURN);
    line(plot, at, 28, at, 210, '#dce5dc');
    label(plot, `${degrees}°`, at, 227);
  }
  label(plot, 'θ', 609, 227);

  if (clearPlot) return;

  function curve(valueAt, color, end = TURN, width = 2.8) {
    plot.beginPath();
    plot.moveTo(x(0), y(valueAt(0)));
    const segments = 120;
    for (let i = 1; i <= segments; i++) {
      const angle = (i / segments) * end;
      plot.lineTo(x(angle), y(valueAt(angle)));
    }
    plot.strokeStyle = color;
    plot.lineWidth = width;
    plot.stroke();
  }

  if (rotating) {
    PHASES.forEach(({ angle, name }, index) => {
      const color = phasePlotColors[index];
      curve((at) => radialField(at, angle, currents[index]), color, TURN, 1.8);
      label(plot, name, 547 + index * 25, 13, color);
    });
    curve((angle) => sumField(angle, currents), fieldColor, TURN, 4);
    const peak = timeAngle % TURN;
    line(plot, x(peak), y(0), x(peak), y(1.5), fieldColor);
    circle(plot, x(peak), y(1.5), 5, null, fieldColor);
    return;
  }

  PHASES.forEach(({ angle, color, name }, index) => {
    if ((stage === 0 || stage === 1) && index > phase) return;
    if (pulsating && index !== phase) return;
    const current = stage < 2 ? 1 : currents[index];
    const valueAt = (at) => radialField(at, angle, current);
    const selected = index === phase;
    plot.globalAlpha = stage === 0 || selected ? 1 : 0.52;
    curve(valueAt, color, stage === 0 ? probe : TURN, selected ? 3.4 : 2.4);
    if (pulsating || stage === 0) {
      const cursor = pulsating ? angle : probe;
      circle(plot, x(cursor), y(valueAt(cursor)), 5, null, color);
    }
    plot.globalAlpha = 1;
    if (stage > 0) label(plot, name, 547 + index * 25, 13, color);
  });

  if (pulsating || stage === 0) {
    const cursor = x(pulsating ? PHASES[phase].angle : probe);
    plot.setLineDash([4, 4]);
    line(plot, cursor, 28, cursor, 210, axisColor);
    plot.setLineDash([]);
  }
}

function drawStator(frame) {
  const { stage, phase, probe, timeAngle, currents, rotating } = frame;
  stator.clearRect(0, 0, statorCanvas.width, statorCanvas.height);
  circle(stator, cx, cy, 152, '#8fa79b', '#d9e5dc');
  circle(stator, cx, cy, 124, '#8fa79b', '#f8faf4');
  circle(stator, cx, cy, airGap, '#b6c7bb');

  PHASES.forEach(({ angle, color, name }, index) => {
    if ((stage === 0 || stage === 1) && index > phase) return;
    stator.globalAlpha = index === phase || stage === 3 ? 1 : 0.62;
    stator.setLineDash([5, 5]);
    line(stator, ...point(angle, -120), ...point(angle, 120), color, 1);
    stator.setLineDash([]);
    label(stator, `${name} 轴`, ...point(angle, 172), color);

    for (const side of windingSides(angle, currents[index])) {
      const [x, y] = point(side.angle, 138);
      circle(stator, x, y, 10, color, '#fffefa');
      if (side.current > 0.015) circle(stator, x, y, 3.6, null, color);
      if (side.current < -0.015) {
        line(stator, x - 4, y - 4, x + 4, y + 4, color, 2.3);
        line(stator, x + 4, y - 4, x - 4, y + 4, color, 2.3);
      }
    }
    stator.globalAlpha = 1;
  });

  function drawRadial(valueAt, color, limit = TURN) {
    for (let index = 0; index < 48; index++) {
      const angle = (index / 48) * TURN;
      if (angle > limit) break;
      const distance = valueAt(angle) * 20;
      if (Math.abs(distance) < 1.2) continue;
      arrow(
        stator,
        ...point(angle, airGap),
        ...point(angle, airGap + distance),
        color,
      );
    }
  }

  if (rotating) {
    drawRadial((angle) => sumField(angle, currents), fieldColor);
    label(stator, '磁场峰值方向', 525, 317, fieldColor, 'left');
    label(stator, '幅值 1.5 Bₘ', 525, 339, fieldColor, 'left');
  } else {
    PHASES.forEach(({ angle, color }, index) => {
      if (index !== phase) return;
      drawRadial(
        (at) => radialField(at, angle, currents[index]),
        color,
        stage === 0 ? probe : TURN,
      );
    });
  }

  if (stage === 3) {
    const phaseTips = PHASES.map(({ angle }, index) =>
      point(angle, currents[index] * phaseVectorScale),
    );

    if (rotating) {
      const resultantLength = 1.5 * phaseVectorScale;
      const resultantTip = point(timeAngle, resultantLength);
      const [a, b, c] = phaseTips;
      const ab = [a[0] + b[0] - cx, a[1] + b[1] - cy];
      const intermediateColor = '#665779';

      stator.setLineDash([5, 5]);
      circle(stator, cx, cy, resultantLength, '#71a59a');
      stator.setLineDash([4, 3]);
      line(stator, ...a, ...ab, PHASES[1].color, 1.7);
      line(stator, ...b, ...ab, PHASES[0].color, 1.7);
      line(stator, cx, cy, ...ab, intermediateColor, 1.7);
      line(stator, ...ab, ...resultantTip, PHASES[2].color, 1.7);
      line(stator, ...c, ...resultantTip, intermediateColor, 1.7);
      stator.setLineDash([]);
      arrow(stator, cx, cy, ...resultantTip, fieldColor, 6, 22);
    }

    PHASES.forEach(({ color }, index) => {
      if (Math.abs(currents[index] * phaseVectorScale) < 0.5) return;
      arrow(stator, cx, cy, ...phaseTips[index], color, 3.2);
    });
  }

  if (stage === 0) {
    const color = PHASES[0].color;
    line(stator, cx, cy, ...point(probe, airGap), color, 2);
    circle(stator, ...point(probe, airGap), 4, null, color);
    label(
      stator,
      `θ = ${Math.round((probe * 360) / TURN)}°`,
      525,
      335,
      color,
      'left',
    );
  }
  if (stage < 3) drawExcitation(phase, stage === 2);
  if (stage === 2) {
    const { name, color } = PHASES[phase];
    const phaseAngle = Math.round(((timeAngle % TURN) * 360) / TURN);
    label(stator, `ωt = ${phaseAngle}°`, 525, 317, color, 'left');
    label(
      stator,
      `i${name} / Iₘ = ${currents[phase].toFixed(2)}`,
      525,
      339,
      color,
      'left',
    );
  }
}

const titles = [
  '沿气隙圆周测量磁密',
  '对比三个绕组的空间波形',
  '各相气隙磁密的空间分布',
  '合成磁密波绕气隙旋转',
];
const details = [
  '给 A 相通入恒定电流。探针沿定子内圆扫过一周，逐点绘出径向磁密的空间余弦分布。',
  '依次给 A、B、C 相通入同样的恒定电流。绕组轴线移过 120° 电角度，磁密峰值也沿圆周移过 120°。',
  '依次观察 A、B、C 相的瞬时磁密。圆点标出该相正轴，曲线的零点位置固定，电流反向时整条曲线上下翻转。',
  '灰线是三相分量，绿线是合成波。合成波峰值恒为单相峰值的 1.5 倍，峰值位置 θ = ωt，每个电周期转过一周。',
];

function describe(frame) {
  const { stage, phase } = frame;
  const { name, color } = PHASES[phase];
  const offset = phase ? ` − ${phase * 120}°` : '';
  const spatial = `B<sub>${name}</sub> = B<sub>m</sub> cos(θ${offset})`;
  const alternating = `${spatial} cos(ωt${offset})`;
  const modes = [
    'A 相直流',
    `${name} 相直流`,
    `${name} 相交流分量`,
    '三相交流',
  ];
  const formulas = [
    `<span>${spatial}</span><small>θ 从 A 相正轴起，逆时针为正。</small>`,
    `<span>${spatial}</span><small>A、B、C 正轴分别位于 0°、120°、240°。</small>`,
    `<span>${alternating}</span><small>横轴 θ 是空间角，时间余弦决定整条曲线的幅值和正负。</small>`,
    '<span>B<sub>Σ</sub> = 3/2 B<sub>m</sub> cos(θ − ωt)</span><small>第一组虚线合成 A + B，再加上 C，得到绿色合成矢量。</small>',
  ];

  plotTitle.textContent = titles[stage];
  stageDetail.textContent = details[stage];
  plotCanvas.setAttribute(
    'aria-label',
    stage === 3 ? '三相脉振磁密分量及其旋转合成波' : plotTitle.textContent,
  );
  statorCanvas.setAttribute(
    'aria-label',
    stage === 3
      ? '定子槽内电流方向、气隙径向磁密及中心的红黄蓝三相磁场矢量、平行四边形辅助虚线和绿色合成磁场矢量'
      : '定子槽内的电流方向与气隙径向磁密',
  );
  excitationMode.textContent = modes[stage];
  equation.style.setProperty(
    '--equation-accent',
    stage === 3 ? fieldColor : color,
  );
  equation.innerHTML = formulas[stage];
  steps.forEach((button, index) =>
    button.setAttribute('aria-pressed', String(stage === index)),
  );
}

let seconds = 0;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let animationId;
let previousTime;
let previousDescription;

function render() {
  const frame = demoFrame(seconds);
  const description = `${frame.stage}/${frame.phase}`;
  if (description !== previousDescription) {
    describe(frame);
    previousDescription = description;
  }
  drawPlot(frame);
  drawStator(frame);
  progress.value = String(seconds);
  const stamp = `0:${String(Math.floor(seconds)).padStart(2, '0')} / 0:${DURATION}`;
  if (time.textContent !== stamp) time.textContent = stamp;
}

function animate(now) {
  if (previousTime !== undefined)
    seconds = Math.min(seconds + (now - previousTime) / 1000, DURATION);
  previousTime = now;
  render();
  if (seconds === DURATION) {
    setPlaying(false);
    return;
  }
  animationId = requestAnimationFrame(animate);
}

function setPlaying(value) {
  cancelAnimationFrame(animationId);
  previousTime = undefined;
  playing = value;
  play.textContent = playing ? '暂停' : seconds === DURATION ? '重播' : '播放';
  if (playing) animationId = requestAnimationFrame(animate);
}

play.addEventListener('click', () => {
  if (seconds === DURATION) seconds = 0;
  setPlaying(!playing);
  render();
});
restart.addEventListener('click', () => {
  seconds = 0;
  setPlaying(true);
  render();
});
progress.addEventListener('input', () => {
  seconds = Number(progress.value);
  setPlaying(false);
  render();
});
steps.forEach((step, index) => {
  step.addEventListener('click', () => {
    seconds = STAGE_STARTS[index];
    setPlaying(playing);
    render();
  });
});

// Keep the native slider keys and button activation inside this embed.
progress.addEventListener('keydown', (event) => {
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
for (const control of document.querySelectorAll('button, input, a')) {
  control.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
  control.addEventListener('touchstart', (event) => event.stopPropagation());
  control.addEventListener('touchend', (event) => event.stopPropagation());
}

progress.max = String(DURATION);
render();
setPlaying(playing);
