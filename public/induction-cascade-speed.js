const get = (id) => document.getElementById(id);
const set = (id, attrs) => {
  for (const [key, value] of Object.entries(attrs))
    get(id).setAttribute(key, value);
};

// 忽略定子压降，以固有最大转矩、同步转速为基准。r = R₂/X₂，a = ±Ead/E₂。
const r = 0.4;
const torque = (s, a) => (2 * r * (s + a)) / (r * r + s * s);
const rated = 0.68;
const initial = (r * rated) / (1 + Math.sqrt(1 - rated * rated));
let fan = false;
const slider = get('amplitude');
let frame;
const load = (s) => (fan ? rated * ((1 - s) / (1 - initial)) ** 2 : rated);
const xy = (s, t) => [272 + 345 * t, 85 + 230 * s];
function curve(id, start, fn) {
  set(id, {
    d: Array.from({ length: 301 }, (_, i) => {
      const s = start + ((1 - start) * i) / 300;
      return (i ? 'L' : 'M') + xy(s, fn(s));
    }).join(' '),
  });
}
function mark(id, s, t, fill) {
  const [cx, cy] = xy(s, t);
  set(id, { cx, cy, fill });
}
curve('natural', 0, (s) => torque(s, 0));
mark('start', initial, rated, 'white');

function update(animate = false) {
  cancelAnimationFrame(frame);
  const percent = slider.valueAsNumber;
  const a = percent / 100;
  const up = a > 0;
  const color = !a ? '#526764' : up ? '#008372' : '#c45228';
  const value = (up ? '+' : '') + percent.toFixed(1) + '%';
  get('value').textContent = value;
  get('value').style.color = color;
  slider.style.accentColor = color;
  slider.setAttribute(
    'aria-valuetext',
    !a ? '未接入' : (up ? '同相 ' : '反相 ') + value,
  );
  get('play').disabled = !a;
  curve('current', -a, (s) => torque(s, a));
  set('current', { stroke: color, visibility: a ? 'visible' : 'hidden' });
  get('current-label').style.color = color;
  set('constant', { 'aria-pressed': !fan });
  set('fan', { 'aria-pressed': fan });
  get('law').textContent = fan ? 'Tʟ ∝ n²' : 'Tʟ = 常量';
  curve('load', -0.17, load);
  // 只取最大转矩之前的稳定交点。
  let lo = -a,
    hi = Math.hypot(r, a) - a;
  for (let i = 0; i < 45; i++) {
    const mid = (lo + hi) / 2;
    if (torque(mid, a) > load(mid)) hi = mid;
    else lo = mid;
  }
  const end = (lo + hi) / 2;
  const start = performance.now();
  function draw(now) {
    const ms =
      !animate || !a || matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 4000
        : now - start;
    const before = !a || ms < 450;
    const progress = Math.max(0, Math.min(1, (ms - 1250) / 2500));
    const s = end + (initial - end) * (1 - progress) ** 3;
    const t = before ? rated : torque(s, a);
    mark('point', s, t, before ? '#526764' : color);
    set('trail', {
      stroke: color,
      d:
        before || progress === 1
          ? ''
          : 'M' + xy(initial, rated) + 'L' + xy(initial, torque(initial, a)),
    });
    set('sources', { stroke: before ? '#526764' : color });
    set('source', { fill: before ? '#526764' : color });
    get('source').textContent = before
      ? '未接入'
      : up
        ? '同相接入'
        : '反相接入';
    get('stage').textContent = before
      ? '原稳态'
      : progress === 1
        ? '新稳态 · T = Tʟ'
        : progress === 0
          ? '接入瞬间'
          : up
            ? '加速 · T > Tʟ'
            : '减速 · T < Tʟ';
    get('speed').textContent = 'n / n₀ = ' + (1 - s).toFixed(3);
    get('torque').textContent = 'T / Tₘ = ' + t.toFixed(3);
    get('note').textContent = !a
      ? '附加电动势为零，机械特性与固有特性重合。向左拖动降速，向右拖动升速。'
      : before
        ? '空心点表示原稳态，实心点表示电机当前工作点。'
        : progress === 0
          ? '虚线表示转速不变时的转矩突变，随后转速开始变化。'
          : fan
            ? '通风机负载的转矩与转速平方成正比，' +
              (up ? '升速后负载转矩增大。' : '降速后负载转矩减小。')
            : '恒转矩负载的两稳态点在同一条竖线上，转速改变，稳态转矩相同。';
    if (progress < 1) frame = requestAnimationFrame(draw);
  }
  draw(start);
}
slider.oninput = () => update();
for (const name of ['keydown', 'touchstart', 'touchend']) {
  slider.addEventListener(name, (event) => {
    if (
      name !== 'keydown' ||
      event.key.startsWith('Arrow') ||
      ['Home', 'End', 'PageUp', 'PageDown'].includes(event.key)
    ) {
      event.stopPropagation();
    }
  });
}
for (const button of document.querySelectorAll('button')) {
  button.onkeydown = (e) => {
    if (e.key === ' ') e.stopPropagation();
  };
  button.onclick = () => {
    if (button.id === 'fan' || button.id === 'constant')
      fan = button.id === 'fan';
    update(true);
  };
}
update(true);
