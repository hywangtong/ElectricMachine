const steps = document.querySelectorAll('.torque-step');
const count = document.querySelector('#step-count');
const previous = document.querySelector('#previous-step');
const next = document.querySelector('#next-step');
let active = 0;

function selectStep(index) {
  active = index;
  steps.forEach((step, position) => {
    const current = position === active;
    step.classList.toggle('is-current', current);
    if (current) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
    step.querySelector('.step-math').hidden = position > active;
  });
  count.textContent = `第 ${active + 1} 步 / 共 ${steps.length} 步`;
  previous.disabled = active === 0;
  next.textContent = active === steps.length - 1 ? '从头演示 ↺' : '下一步 →';
}

previous.addEventListener('click', () => {
  selectStep(active - 1);
  if (previous.disabled) next.focus();
});
next.addEventListener('click', () => selectStep((active + 1) % steps.length));

for (const button of [previous, next]) {
  button.addEventListener('keydown', (event) => {
    // Let Space activate the focused button before the shared slide navigation.
    if (event.key === ' ') event.stopPropagation();
  });
}
