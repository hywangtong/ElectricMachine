// One axial sector, reprojected continuously from a cross-section to an oblique
// view. Slot contours come from an illustrative linear finite-volume solution;
// end fields are Biot-Savart streamlines of one complete coil in free space.
const lesson = document.querySelector('.flux-lesson');
const machine = document.querySelector('#machine');
const fields = document.querySelector('#fields');
const backFields = document.querySelector('#fields-back');
const winding = document.querySelector('#end-winding');
const scene = document.querySelector('#scene');
const annotations = document.querySelector('#annotations');
const buttons = [...document.querySelectorAll('.flux-menu button')];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const descriptions = {
  main: [
    '主磁通 Φₘ',
    '定子铁芯 → 气隙 → 转子铁芯 → 气隙 → 定子铁芯',
    '同时交链两侧绕组，是定、转子之间能量传递的媒介。',
  ],
  slot: [
    '槽漏磁通 Φσ · 槽内',
    '横穿槽内 → 两侧齿身 → 槽底周围铁芯 → 闭合',
    '放大一个半闭口槽：场线交链槽内不同部分的电流；⊙ 表示此刻电流出纸面，箭头遵循右手定则。',
  ],
  end: [
    '端部漏磁通 Φσ · 铁芯之外',
    '绕组伸出铁芯的端部 → 周围空气 → 局部闭合',
    '从端部外侧斜看一组绕组；场线绕端部导体闭合，后半圈在导体后方，前半圈在导体前方。',
  ],
  tip: [
    '齿顶漏磁通 Φσ · 槽口',
    '齿顶 → 槽口边缘的弯曲场 → 相邻齿顶 → 铁芯返回',
    '场线在窄槽口附近鼓出、弯曲；高亮回路没有进入转子。槽口与气隙尺寸会改变边缘场。',
  ],
};
let mode = 'main';
let angle = 0;
let paused = false;
let frame = 0;
let previous = 0;
let phase = 0;
let zoom = 1;
let cameraX = 460;
let cameraY = 235;
let geometryDirty = true;
const views = {
  main: { zoom: 1, x: 460, y: 235, angle: 0 },
  slot: { zoom: 3.4, x: 422, y: 157, angle: 0 },
  tip: { zoom: 6.8, x: 424, y: 179, angle: 0 },
  end: { zoom: 1.5, x: 555, y: 235, angle: 1.05 },
};
const rad = (a) => (a * Math.PI) / 180;
const polar = (r, a, z = 0) => [r * Math.sin(rad(a)), -r * Math.cos(rad(a)), z];
const arc = (r, a, b, z = 0, steps = 30) =>
  Array.from({ length: steps + 1 }, (_, i) =>
    polar(r, a + ((b - a) * i) / steps, z),
  );
const project = ([x, y, z]) => {
  const pitch = angle * 0.5;
  const depth = -x * Math.sin(angle) + z * Math.cos(angle);
  return [
    460 + x * Math.cos(angle) + z * Math.sin(angle),
    408 + y * Math.cos(pitch) + depth * Math.sin(pitch),
  ];
};
// Unwrapped local slot coordinates mapped back to the cylindrical stator.
const localSlot = (x, y, a = -9) =>
  polar(231 - y, a + ((x / 251) * 180) / Math.PI, 3);
const coilPoint = (t) => {
  const a = -27 + 54 * t;
  return [
    252 * Math.sin(rad(a)),
    -252 * Math.cos(rad(a)),
    205 * Math.sin(Math.PI * t),
  ];
};
function path(points, closed = true) {
  return (
    points
      .map(
        (p, i) =>
          `${i ? 'L' : 'M'}${project(p)
            .map((n) => n.toFixed(2))
            .join(',')}`,
      )
      .join(' ') + (closed ? 'Z' : '')
  );
}
const band = (outer, inner, a, b, z = 0) => [
  ...arc(outer, a, b, z),
  ...arc(inner, b, a, z),
];
const svgPath = (points, fill, stroke = '#6c8980', width = 0.8) =>
  `<path d="${path(points)}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const slotAngles = [-63, -45, -27, -9, 9, 27, 45, 63];
function drawMachine() {
  let html = '';
  // Axial shells and lamination seams sit behind the front cut face.
  for (const [outer, inner, fill] of [
    [306, 231, '#c0cfc9'],
    [212, 91, '#9fb5ad'],
  ]) {
    html += svgPath(band(outer, inner, -78, 78, -185), fill);
    for (const r of [outer, inner]) {
      for (let a = -78; a < 78; a += 6) {
        html += svgPath(
          [...arc(r, a, a + 6, -185, 2), ...arc(r, a + 6, a, 0, 2)],
          r === outer ? '#b2c4bc' : '#819e92',
        );
      }
    }
    for (let z = -175; z < 0; z += 14) {
      html += `<path d="${path(arc(outer, -78, 78, z), false)}" fill="none" stroke="#6b8d7b" stroke-opacity=".28" stroke-width=".7"/>`;
    }
    for (const a of [-78, 78])
      html += svgPath(
        [
          polar(inner, a),
          polar(outer, a),
          polar(outer, a, -185),
          polar(inner, a, -185),
        ],
        '#93aa9e',
      );
  }
  // Selected coil's two active sides run in the slots, parallel to the axis.
  for (const a of [-27, 27]) {
    html += `<path d="${path([polar(252, a, -185), polar(252, a)], false)}" stroke="#a65f2e" stroke-width="12" stroke-linecap="round"/>`;
  }
  html += svgPath(band(306, 231, -78, 78), 'url(#steel)');
  html += svgPath(band(212, 91, -78, 78), 'url(#rotor)');
  for (const a of slotAngles) {
    const boundary = [
      [-18, -45],
      [18, -45],
      [18, -9],
      [7, -9],
      [7, 0],
      [-7, 0],
      [-7, -9],
      [-18, -9],
    ];
    html += svgPath(
      boundary.map(([x, y]) => localSlot(x, y, a)),
      '#fcfcf5',
    );
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const x = -12 + col * 8;
        const y = -39 + row * 6;
        html += svgPath(
          [
            [x, y],
            [x + 7, y],
            [x + 7, y + 5],
            [x, y + 5],
          ].map(([u, v]) => localSlot(u, v, a)),
          '#c38b58',
          '#9a663b',
          0.55,
        );
        if (mode === 'slot' || mode === 'tip') {
          const [cx, cy] = project(localSlot(x + 3.5, y + 2.5, a));
          html += `<circle cx="${cx}" cy="${cy}" r=".65" fill="#6c4227" stroke="none"/>`;
        }
      }
    }
    // Closed semi-enclosed rotor slots with metal bridges at the outside.
    html += svgPath(band(204, 178, a - 3.2, a + 3.2), '#718f82');
    html += svgPath(band(201, 182, a - 2, a + 2, 1), '#c89667', '#956e47');
  }
  // End winding: two slot exits joined outside the front face in axial space.
  // Collapses onto the cut face in the orthographic cross-section view.
  const coil = Array.from({ length: 97 }, (_, i) => coilPoint(i / 96));
  const opacity = Math.sin(angle) / Math.sin(1.05);
  // Winding has its own layer: back flux -> solid copper -> front flux.
  winding.innerHTML = `<g opacity="${opacity}"><path d="${path(coil, false)}" fill="none" stroke="#8d5129" stroke-width="16" stroke-linecap="round"/><path d="${path(coil, false)}" fill="none" stroke="#dfaa74" stroke-width="10" stroke-linecap="round"/>${arrows(coil, '#694323', 3, 8)}</g>`;
  machine.innerHTML = html;
}
function fieldLoops() {
  const loops = [];
  // Rounded yoke paths bend into the outermost teeth and cross the gap twice.
  for (const points of window.inductionMainFlux) {
    loops.push({ type: 'main', points });
  }
  for (const type of ['slot', 'tip']) {
    for (const points of window.inductionLeakageField[type]) {
      loops.push({ type, points: points.map(([x, y]) => localSlot(x, y)) });
    }
  }
  // Numerically traced streamlines of the complete coil's free-space field,
  // selected in its symmetry plane to reveal complete, nonintersecting loops.
  for (const points of window.inductionLeakageField.end) {
    loops.push({ type: 'end', points });
  }
  return loops;
}
const loops = fieldLoops();
// Sample by projected arclength, so direction markers work on both long steel
// return legs and short fringing branches, without jumping over sharp bends.
function screenSample(points, fraction) {
  const projected = points.map(project);
  const lengths = [0];
  for (let i = 1; i < projected.length; i++)
    lengths.push(
      lengths[i - 1] +
        Math.hypot(
          projected[i][0] - projected[i - 1][0],
          projected[i][1] - projected[i - 1][1],
        ),
    );
  const goal = fraction * lengths.at(-1);
  let i = 1;
  while (i < lengths.length - 1 && lengths[i] < goal) i++;
  const a = projected[i - 1],
    b = projected[i],
    u = (goal - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
  return {
    x: a[0] + (b[0] - a[0]) * u,
    y: a[1] + (b[1] - a[1]) * u,
    angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
  };
}
function arrows(points, color, count = 3, size = 6) {
  return Array.from({ length: count }, (_, i) => {
    const p = screenSample(points, (i + 0.45) / count),
      s = size / zoom;
    return `<path data-arrow d="M${-s * 0.6},${-s * 0.45} L${s * 0.5},0 L${-s * 0.6},${s * 0.45}" transform="translate(${p.x},${p.y}) rotate(${p.angle})" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round"/>`;
  }).join('');
}
function drawFields() {
  let front = '',
    back = '';
  loops.forEach(({ type, points }, index) => {
    const active = type === mode;
    if (mode === 'end' ? !active : type === 'end') return;
    const color = active ? '#137d5e' : '#6a8b7b';
    const opacity = active ? 1 : 0.1;
    const draw = (line, closed, near = true) => {
      const p = screenSample(line, (phase + index * 0.071) % 1);
      return `<g data-flux="${type}" opacity="${opacity}"><path class="field-line" d="${path(line, closed)}" stroke="${color}" stroke-width="${active ? 1.5 : 0.8}"/>${arrows(line, color, type === 'end' ? 1 : active ? 3 : 2, active ? 7 : 5)}${active && near ? `<circle cx="${p.x}" cy="${p.y}" r="${2.6 / zoom}" fill="#e9f4ba" stroke="#137d5e" stroke-width="1"/>` : ''}</g>`;
    };
    if (type === 'end') {
      // Classify each short segment by camera depth relative to its conductor
      // centre. Back segments are actually occluded by the copper, not painted
      // through it. Both halves remain visible outside the conductor outline.
      const center = points
        .slice(0, -1)
        .reduce(
          (acc, p) => acc.map((v, k) => v + p[k] / (points.length - 1)),
          [0, 0, 0],
        );
      const depth = (p) =>
        (-p[0] * Math.sin(angle) + p[2] * Math.cos(angle)) *
          Math.cos(angle * 0.5) -
        p[1] * Math.sin(angle * 0.5);
      let segment = [points[0]],
        near = depth(points[0]) >= depth(center);
      for (let i = 1; i < points.length; i++) {
        const nextNear = depth(points[i]) >= depth(center);
        segment.push(points[i]);
        if (nextNear !== near || i === points.length - 1) {
          if (near) front += draw(segment, false);
          else back += draw(segment, false, false);
          segment = [points[i]];
          near = nextNear;
        }
      }
    } else front += draw(points, true);
  });
  fields.innerHTML = front;
  backFields.innerHTML = back;
}
function tick(now) {
  const dt = Math.min((now - (previous || now)) / 1000, 0.05);
  previous = now;
  const target = views[mode];
  const oldAngle = angle;
  const oldZoom = zoom;
  const ease = (value) =>
    Math.abs(value) < 0.0001 ? 1 : 1 - Math.exp(-dt * 6);
  const follow = (value, goal) =>
    still.matches || paused || Math.abs(goal - value) < 0.0001
      ? goal
      : value + (goal - value) * ease(goal - value);
  angle = follow(angle, target.angle);
  zoom = follow(zoom, target.zoom);
  cameraX = follow(cameraX, target.x);
  cameraY = follow(cameraY, target.y);
  if (!paused && !still.matches) phase += dt * 0.22;
  if (
    oldAngle !== angle ||
    oldZoom !== zoom ||
    geometryDirty ||
    !machine.firstChild
  )
    drawMachine();
  geometryDirty = false;
  scene.setAttribute(
    'transform',
    `translate(${460 - zoom * cameraX},${235 - zoom * cameraY}) scale(${zoom})`,
  );
  scene.dataset.zoom = zoom.toFixed(3);
  drawFields();
  const local = mode === 'slot' || mode === 'tip';
  const focusBox = `<rect x="${cameraX - 460 / zoom}" y="${cameraY - 235 / zoom}" width="${920 / zoom}" height="${470 / zoom}" fill="none" stroke="#15785c" stroke-width="1.5"/>`;
  const inset =
    mode === 'tip'
      ? `<svg x="735" y="15" width="165" height="165" viewBox="350 85 145 150"><rect x="350" y="85" width="145" height="150" fill="#fbfcf7"/>${machine.innerHTML}${fields.innerHTML}${focusBox}</svg><text x="774" y="200" font-size="12" fill="#6e8479">完整返回回路</text>`
      : `<svg x="766" y="15" width="130" height="83" viewBox="130 50 660 420"><rect x="130" y="50" width="660" height="420" fill="#fbfcf7" stroke="#a7bdb0" stroke-width="1"/>${machine.innerHTML}${focusBox}</svg><text x="790" y="117" font-size="12" fill="#6e8479">放大位置</text>`;
  annotations.innerHTML =
    (local || mode === 'end'
      ? '<rect x="15" y="9" width="355" height="55" rx="6" fill="#fcfdf9" fill-opacity=".94"/>'
      : '') +
    (local
      ? `<text x="25" y="30" font-size="16" fill="#476c5b">${mode === 'slot' ? '槽内不同高度的漏磁路径' : '槽口边缘近景 · 上部回路见右图'}</text><text x="25" y="53" font-size="13" fill="#6e8479">⊙ 电流出纸面 · 箭头为此刻磁场方向</text>${inset}`
      : mode === 'end'
        ? '<text x="25" y="30" font-size="16" fill="#476c5b">端部近景 · 铁芯局部剖切</text><text x="25" y="53" font-size="13" fill="#6e8479">铜色箭头：电流 I　绿色箭头：漏磁通 B</text>'
        : '');
  frame = 0;
  if (
    !document.hidden &&
    ((!paused && !still.matches) ||
      angle !== target.angle ||
      zoom !== target.zoom ||
      cameraX !== target.x ||
      cameraY !== target.y)
  )
    frame = requestAnimationFrame(tick);
}
function run() {
  if (!frame) {
    previous = 0;
    // Render a still frame immediately, including under reduced-motion mode.
    // The tick schedules subsequent frames only when motion is needed.
    tick(performance.now());
  }
}
function select(next) {
  mode = next;
  geometryDirty = true;
  lesson.dataset.mode = mode;
  buttons.forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode)),
  );
  const [name, route, effect] = descriptions[mode];
  document.querySelector('#flux-name').textContent = name;
  document.querySelector('#flux-path').textContent = route;
  document.querySelector('#flux-effect').textContent = effect;
  document.querySelector('#flux-desc').textContent =
    `${name}。${route}。${effect}`;
  document.querySelector('#view-label').textContent =
    mode === 'end'
      ? '三维斜视 · 端部磁路'
      : mode === 'main'
        ? '横截面 · 定子与转子局部'
        : '从整体平滑放大 · 定子半闭口槽';
  document.querySelector('#geometry-note').textContent =
    mode === 'end'
      ? '端部场线由整组线圈电流计算；未计铁芯和邻相绕组影响。'
      : mode === 'main'
        ? '气隙为两铁芯之间的窄缝；铜色截面为槽内导体。'
        : '场线取自线性局部磁场模型；不代表某台电机的定量计算。';
  run();
}
buttons.forEach((button) => {
  button.addEventListener('pointerenter', () => select(button.dataset.mode));
  button.addEventListener('focus', () => select(button.dataset.mode));
  button.addEventListener('click', () => select(button.dataset.mode));
  // Preserve native button activation while retaining the shared course keys.
  button.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      select(button.dataset.mode);
    }
  });
});
const motionToggle = document.querySelector('#motion-toggle');
motionToggle.addEventListener('click', () => {
  paused = !paused;
  motionToggle.setAttribute('aria-pressed', String(paused));
  motionToggle.textContent = paused ? '继续动画' : '暂停动画';
  run();
});
motionToggle.addEventListener('keydown', (event) => {
  if (event.key === ' ') {
    event.preventDefault();
    event.stopPropagation();
    motionToggle.click();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
  } else run();
});
still.addEventListener('change', run);
run();
