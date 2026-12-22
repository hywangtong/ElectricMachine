const find = (id) => document.getElementById(id);
const slider = find('voltage');
const play = find('play');
const buttons = document.querySelectorAll('[aria-pressed]');
let fan = false;
let frame;

// Normalize speed by synchronous speed and torque by rated-voltage peak torque.
const peakSlip = 0.34;
function torque(n, u) {
  const r = (1 - n) / peakSlip;
  return (u * u * 2 * r) / (1 + r * r);
}
const load = (n) => (fan ? 0.95 * n * n : 0.4);
const x = (t) => 65 + 560 * t;
const y = (n) => 358 - 300 * n;
function plot(id, fn) {
  find(id).setAttribute(
    'd',
    Array.from({ length: 201 }, (_, i) => {
      const n = i / 200;
      return (i ? 'L' : 'M') + x(fn(n)) + ' ' + y(n);
    }).join(''),
  );
}
function point(id, u) {
  // Both loads stay below peak torque at nM even at the slider minimum.
  let low = 1 - peakSlip,
    high = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (low + high) / 2;
    if (torque(mid, u) > load(mid)) low = mid;
    else high = mid;
  }
  find(id).setAttribute('cx', x(load(low)));
  find(id).setAttribute('cy', y(low));
  return (low * 100).toFixed(1) + '%';
}
function render() {
  const u = slider.valueAsNumber / 100;
  document.querySelector('output').value = slider.value + '%';
  plot('current', (n) => torque(n, u));
  find('speed').textContent = point('before', 1) + ' → ' + point('after', u);
}
function selectLoad(index) {
  fan = index === 1;
  buttons.forEach((button, i) =>
    button.setAttribute('aria-pressed', i === index),
  );
  find('law').textContent = fan ? '负载转矩 ∝ n²' : '负载转矩恒定';
  find('note').textContent = fan
    ? '降速时，风机所需转矩随之减小。'
    : '降速时，负载所需转矩不变。';
  plot('load', load);
  render();
}
function stop() {
  cancelAnimationFrame(frame);
  frame = null;
  play.textContent = '演示降压';
}
play.onclick = () => {
  if (frame) return stop();
  play.textContent = '停止演示';
  const start = performance.now();
  function step(now) {
    const progress = Math.min(1, Math.max(0, (now - start) / 4500));
    slider.value = 100 - 35 * progress;
    render();
    if (progress < 1) frame = requestAnimationFrame(step);
    else stop();
  }
  frame = requestAnimationFrame(step);
};
slider.oninput = () => {
  stop();
  render();
};
slider.ontouchstart = (event) => event.stopPropagation();
slider.ontouchend = (event) => event.stopPropagation();
slider.onkeydown = (event) => {
  if (
    ['Home', 'End', 'PageUp', 'PageDown'].includes(event.key) ||
    event.key.startsWith('Arrow')
  )
    event.stopPropagation();
};
document.querySelectorAll('button').forEach(
  (button) =>
    (button.onkeydown = (event) => {
      if (event.key === ' ') event.stopPropagation();
    }),
);
buttons.forEach((button, i) => (button.onclick = () => selectLoad(i)));
plot('rated', (n) => torque(n, 1));
selectLoad(0);
