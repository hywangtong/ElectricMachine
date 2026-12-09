import {
  MMF_CENTER,
  MMF_SCALE,
  MMF_AIR_GAP_RADIUS,
  mmfState,
  mmfCircuit,
  mmfPoint,
  ratedMotor,
} from './induction-mmf-balance-model.mjs';

// Draw the field paths and both phasor diagrams at the same electrical angle.
(() => {
  const root = document.querySelector('.mmf-lesson');
  const vectors = document.querySelector('#mmf-vectors');
  const toggle = document.querySelector('#motion-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const loadSlider = document.querySelector('#mmf-load');
  const loadValue = document.querySelector('#mmf-load-value');
  const speedReadout = document.querySelector('#mmf-operating-speed');
  const fieldLayer = document.querySelector('#mmf-fields');
  const caption = document.querySelector('#flux-name');
  const geometryNote = document.querySelector('#geometry-note');
  const lagReadout = document.querySelector('#mmf-lag-readout');
  const ratedPoint = document.querySelector('#mmf-rated-point');
  const labels = document.querySelector('#mmf-labels');
  let phase = 0;
  let load = loadSlider.valueAsNumber / 100;
  let state = mmfState(load);
  let animatedFields = [];
  let vectorLabels = [];
  const colors = {
    stator: 'var(--mmf-stator)',
    rotor: 'var(--mmf-rotor)',
    resultant: 'var(--mmf-resultant)',
  };
  const symbols = { stator: 'F₁', rotor: 'F₂', resultant: 'F₀' };
  const callouts = {
    stator: {
      x: 65,
      y: 81,
      start: 228,
      elbow: 245,
      anchor: 0,
      text: 'F₁ · 定子磁动势',
    },
    rotor: {
      x: 65,
      y: 407,
      start: 228,
      elbow: 245,
      anchor: 0,
      text: 'F₂ · 转子磁动势',
    },
    resultant: {
      x: 700,
      y: 116,
      start: 692,
      elbow: 673,
      anchor: 22,
      text: 'F₀ · 合成磁动势',
    },
  };
  const [centerX, centerY] = MMF_CENTER;
  const centerPosition = `${centerX} ${centerY}`;
  const rotate = (x, y, radians) => [
    x * Math.cos(radians) - y * Math.sin(radians),
    x * Math.sin(radians) + y * Math.cos(radians),
  ];
  const machine = document.querySelector('#mmf-machine');
  const axes = document.querySelector('#mmf-axes');
  const polar = (radius, degrees) => mmfPoint(radius / MMF_SCALE, degrees);
  // Keep the stator fixed. The witness dot and rotor bars share the rotor angle.
  const statorBars = Array.from({ length: 24 }, (_, i) => {
    const [x, y] = polar(168, i * 15);
    return `<rect x="${x - 5}" y="${y - 8}" width="10" height="16" rx="2" fill="#c38b58" stroke="#956e47" transform="rotate(${i * 15} ${x} ${y})"/>`;
  }).join('');
  const rotorBars = Array.from({ length: 24 }, (_, i) => {
    const [x, y] = polar(126, i * 15 + 7.5);
    return `<rect x="${x - 3}" y="${y - 6}" width="6" height="12" rx="2" fill="#c89667" stroke="#956e47" transform="rotate(${i * 15 + 7.5} ${x} ${y})"/>`;
  }).join('');
  machine.innerHTML = `<circle cx="460" cy="242" r="202" fill="url(#steel)" stroke="#6c8980"/><circle cx="460" cy="242" r="152.5" fill="#fcfcf5" stroke="#6c8980"/>${statorBars}<g id="mmf-rotor"><circle cx="460" cy="242" r="140" fill="url(#rotor)" stroke="#6c8980"/>${rotorBars}<circle cx="460" cy="242" r="60" fill="#fcfcf5" stroke="#6c8980"/><circle cx="460" cy="166" r="7" fill="#f0bc55" stroke="#80561d" stroke-width="2"/></g>`;
  const rotor = machine.querySelector('#mmf-rotor');
  function circuit(points) {
    const lengths = [0];
    for (let i = 1; i < points.length; i++)
      lengths.push(
        lengths[i - 1] +
          Math.hypot(
            points[i][0] - points[i - 1][0],
            points[i][1] - points[i - 1][1],
          ),
      );
    return {
      path:
        points
          .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`)
          .join(' ') + 'Z',
      sample: (fraction) => {
        const target = (((fraction % 1) + 1) % 1) * lengths.at(-1);
        let i = 1;
        while (i < lengths.length - 1 && lengths[i] < target) i++;
        const a = points[i - 1],
          b = points[i];
        const u =
          (target - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
        return {
          x: a[0] + (b[0] - a[0]) * u,
          y: a[1] + (b[1] - a[1]) * u,
        };
      },
    };
  }
  let angle = 0;
  let rotorAngle = 0;
  const fieldDegreesPerSecond = 72;
  let previous = null;
  let frame = 0;
  const paused = () => toggle.getAttribute('aria-pressed') === 'true';
  const motionEnabled = () => !document.hidden && !paused() && !reduced.matches;

  function renderLoops() {
    const fieldPaths = state.fields.map((field) => {
      const points = mmfCircuit(window.inductionMainFlux[0], field);
      return {
        ...field,
        ...circuit(points),
        anchor: points[callouts[field.name].anchor],
      };
    });
    fieldLayer.innerHTML = fieldPaths
      .map((field) => {
        const markers = [0, 180]
          .map((poleOffset) => {
            const [x, y] = mmfPoint(
              MMF_AIR_GAP_RADIUS,
              field.axis + poleOffset,
            );
            // Flux leaves the rotor at the directed pole, and re-enters it at
            // the opposite pole. Both arrowheads share the phasor direction.
            return `<path data-pole="${poleOffset === 0 ? 'outward' : 'inward'}" d="M-6 -5 L0 2 L6 -5" transform="translate(${x},${y}) rotate(${field.axis + 180})" stroke-width="3.2"/>`;
          })
          .join('');
        const dash =
          !load && field.name === 'resultant' ? ' stroke-dasharray="12 9"' : '';
        const opacity = field.name === 'rotor' ? 0.35 + 0.65 * load : 1;
        return `<g data-mmf="${field.name}" opacity="${opacity}" fill="none" stroke="${colors[field.name]}"><path class="field-line" d="${field.path}" stroke-width="3.5"${dash}/>${markers}<circle r="3.5" fill="${colors[field.name]}" stroke="#fff" stroke-width=".7"/></g>`;
      })
      .join('');

    labels.innerHTML = fieldPaths
      .map(({ name }) => {
        const { x, y, text } = callouts[name];
        const color = colors[name];
        return `<g data-leader="${name}" fill="${color}"><polyline fill="none" stroke="${color}" stroke-width="1.25" stroke-opacity=".55"/><circle r="3.5" stroke="#fffefa" stroke-width="1.5"/><text x="${x}" y="${y + 6}">${text}</text></g>`;
      })
      .join('');
    animatedFields = fieldPaths.map(({ name, anchor, sample }) => {
      const leader = labels.querySelector(`[data-leader="${name}"]`);
      const { start, elbow, y } = callouts[name];
      return {
        anchor,
        sample,
        leaderStart: `${start},${y} ${elbow},${y}`,
        line: leader.querySelector('polyline'),
        endpoint: leader.querySelector('circle'),
        marker: fieldLayer.querySelector(`[data-mmf="${name}"] circle`),
      };
    });
  }

  function renderVectors(
    container,
    scale,
    marker,
    labelGap,
    labelSize,
    lagRadius,
  ) {
    const points = Object.fromEntries(
      state.fields.map(({ name }) => {
        const [x, y] = state[name];
        return [name, [x * scale, y * scale]];
      }),
    );
    const arrow = (name, label, dashed = false) => {
      const [x, y] = points[name];
      const length = Math.hypot(x, y);
      const offset = 1 + labelGap / length;
      const labelSeparation =
        Math.max(0, (40 - state.statorAxis) / 40) * labelSize * 1.1;
      const shift =
        state.lag === null || name === 'rotor'
          ? 0
          : name === 'stator'
            ? labelSeparation
            : -labelSeparation;
      const labelX = x * offset - (y / length) * shift;
      const labelY = y * offset + (x / length) * shift;
      const color = colors[name];
      const dash = dashed ? ' stroke-dasharray="5 4"' : '';
      const width = Math.min(2.8, length / 3);
      return `<g data-vector="${name}"><path d="M0 0 L${x} ${y}" fill="none" stroke="${color}" stroke-width="${width}" marker-end="url(#${marker})"${dash}/>${label ? `<text class="mmf-vector-label" x="${labelX}" y="${labelY}" fill="${color}" font-size="${labelSize}" font-weight="650" text-anchor="middle" dominant-baseline="central">${label}</text>` : ''}</g>`;
    };
    const [gx, gy] = points.resultant;
    let construction = '';
    if (load) {
      const [sx, sy] = points.stator;
      const [rx, ry] = points.rotor;
      construction = `<path data-vector-sum d="M${sx},${sy} L${gx},${gy} L${rx},${ry}" fill="none" stroke="#697f73" stroke-dasharray="4 4" stroke-width="1.2"/>`;
    }
    container.innerHTML =
      lagArc(points, lagRadius, labelSize) +
      construction +
      arrow('stator', load ? symbols.stator : '') +
      (load ? arrow('rotor', symbols.rotor) : '') +
      arrow('resultant', load ? symbols.resultant : 'F₁ = F₀', !load);
  }

  function lagArc(points, radius, labelSize) {
    if (state.lag === null) return '';
    const [ax, ay] = rotate(0, -radius, (state.statorAxis * Math.PI) / 180);
    const [bx, by] = rotate(0, -radius, (state.rotorAxis * Math.PI) / 180);
    const [tx, ty] = rotate(
      0,
      -radius - labelSize,
      ((state.statorAxis - state.lag / 2) * Math.PI) / 180,
    );
    const curve = `A${radius} ${radius} 0 0 0 ${bx},${by}`;
    // Extend short vectors to the arc without changing their drawn magnitude.
    const guide = (name, x, y) => {
      const [tipX, tipY] = points[name];
      if (Math.hypot(tipX, tipY) >= radius) return '';
      return `<path class="mmf-lag-guide" d="M${tipX},${tipY} L${x},${y}" stroke="${colors[name]}"/>`;
    };
    return `<g data-lag="${state.lag}"><path class="mmf-lag-sector" d="M0,0 L${ax},${ay} ${curve} Z"/><path class="mmf-lag-arc" d="M${ax},${ay} ${curve}"/>${guide('stator', ax, ay)}${guide('rotor', bx, by)}<text class="mmf-vector-label mmf-lag-label" x="${tx}" y="${ty}" font-size="${labelSize}" text-anchor="middle" dominant-baseline="central">δ</text></g>`;
  }

  function renderOperatingPoint() {
    updateOperatingPoint();
    renderLoops();
    renderVectors(axes, 23.4, 'mmf-axis-arrow', 9, 14, 31);
    renderVectors(vectors, 40.95, 'mmf-arrow', 9, 16, 51);
    vectorLabels = [
      ...axes.querySelectorAll('text'),
      ...vectors.querySelectorAll('text'),
    ].map((label) => ({
      label,
      pivot: `${label.getAttribute('x')} ${label.getAttribute('y')}`,
    }));
    draw();
  }

  function draw() {
    rotor.setAttribute('transform', `rotate(${rotorAngle} ${centerPosition})`);
    fieldLayer.setAttribute('transform', `rotate(${angle} ${centerPosition})`);
    axes.setAttribute(
      'transform',
      `translate(${centerPosition}) rotate(${angle})`,
    );
    vectors.setAttribute('transform', `rotate(${angle})`);
    for (const { label, pivot } of vectorLabels) {
      label.setAttribute('transform', `rotate(${-angle} ${pivot})`);
    }

    const radians = (angle * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    for (const {
      anchor,
      sample,
      leaderStart,
      line,
      endpoint,
      marker,
    } of animatedFields) {
      const dot = sample(phase);
      marker.setAttribute('cx', String(dot.x));
      marker.setAttribute('cy', String(dot.y));
      // Follow one point on the yoke. A nearest-point search can jump between
      // opposite ends of the yoke as the circuit rotates past the text.
      const dx = anchor[0] - centerX;
      const dy = anchor[1] - centerY;
      const x = centerX + dx * cos - dy * sin;
      const y = centerY + dx * sin + dy * cos;
      line.setAttribute('points', `${leaderStart} ${x},${y}`);
      endpoint.setAttribute('cx', String(x));
      endpoint.setAttribute('cy', String(y));
    }
  }

  function tick(now) {
    frame = 0;
    if (!motionEnabled()) return;
    // Keep the animation on the same time scale when a frame is delayed.
    const elapsed = previous === null ? 0 : (now - previous) / 1000;
    previous = now;
    const fieldStep = elapsed * fieldDegreesPerSecond;
    angle = (angle + fieldStep) % 360;
    rotorAngle =
      (rotorAngle + fieldStep * (state.speed / state.synchronousSpeed)) % 360;
    phase = (phase + elapsed * 0.22) % 1;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (frame) cancelAnimationFrame(frame);
    previous = null;
    frame = motionEnabled() ? requestAnimationFrame(tick) : 0;
  }

  function updateOperatingPoint() {
    root.dataset.load = load ? 'loaded' : 'no-load';
    lagReadout.textContent =
      state.lag === null
        ? '理想空载 · 夹角无定义'
        : `定、转子夹角 δ = ${state.lag.toFixed(1)}°`;
    loadValue.textContent = `${loadSlider.value}%`;
    speedReadout.textContent = `s = ${(100 * state.slip).toFixed(2)}% · n = ${state.speed.toFixed(0)} r/min`;
    caption.textContent =
      state.lag === null
        ? `理想空载 · 转子与磁场同速（${state.synchronousSpeed} r/min） · F₂ = 0`
        : `转子 ${state.speed.toFixed(0)} r/min · 旋转磁场 ${state.synchronousSpeed} r/min · 定、转子夹角 ${state.lag.toFixed(1)}°`;
    const rotorMmf = Math.hypot(...state.rotor);
    geometryNote.textContent = `金色标记随转子转动 · 转子频率 f₂ = ${state.rotorFrequency.toFixed(2)} Hz · |F₂| = ${rotorMmf.toFixed(2)} 倍额定 |F₀|`;
    ratedPoint.textContent = `两极双笼电机 · ${ratedMotor.power} kW · ${ratedMotor.frequency} Hz · 负载按额定转矩的百分比计`;
  }
  loadSlider.addEventListener('input', () => {
    load = loadSlider.valueAsNumber / 100;
    state = mmfState(load);
    renderOperatingPoint();
  });
  // Give the native slider its keyboard and touch gestures inside the course.
  loadSlider.addEventListener('keydown', (event) => {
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
    )
      event.stopPropagation();
  });
  for (const eventName of ['touchstart', 'touchend']) {
    loadSlider.addEventListener(eventName, (event) => event.stopPropagation(), {
      passive: true,
    });
  }
  toggle.addEventListener('click', () => {
    const nextPaused = !paused();
    toggle.setAttribute('aria-pressed', String(nextPaused));
    toggle.textContent = nextPaused ? '继续动画' : '暂停动画';
    syncMotion();
  });
  toggle.addEventListener('keydown', (event) => {
    if (event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    toggle.click();
  });
  document.addEventListener('visibilitychange', syncMotion);
  reduced.addEventListener('change', syncMotion);
  renderOperatingPoint();
  syncMotion();
})();
