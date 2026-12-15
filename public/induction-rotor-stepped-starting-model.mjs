export const loadTorque = 0.44;
export const switchingTorque = 0.62;
export const startingTorque = 0.97;

// Invert the simplified induction-motor characteristic on its stable branch.
function slipRatioAtTorque(torque) {
  return torque / (1 + Math.sqrt(1 - torque ** 2));
}

const upperSlipRatio = slipRatioAtTorque(startingTorque);
const lowerSlipRatio = slipRatioAtTorque(switchingTorque);
const resistanceRatio = lowerSlipRatio / upperSlipRatio;

export const stages = [
  { start: 0, switchAt: 0, accelerateAt: 500 },
  { start: 3650, switchAt: 4500, accelerateAt: 5250 },
  { start: 7550, switchAt: 8400, accelerateAt: 9150 },
].map((stage, index) => {
  // Critical slip is proportional to total rotor resistance at fixed supply.
  const criticalSlip = resistanceRatio ** index / upperSlipRatio;
  return {
    ...stage,
    criticalSlip,
    startSpeed: 1 - criticalSlip * upperSlipRatio,
    endSpeed:
      1 -
      criticalSlip *
        (index === 2 ? slipRatioAtTorque(loadTorque) : lowerSlipRatio),
  };
});

export const duration = 12100;

export function torqueAtSpeed(speed, criticalSlip) {
  const slipRatio = (1 - speed) / criticalSlip;
  return (2 * slipRatio) / (1 + slipRatio ** 2);
}

export function startingState(elapsed) {
  const curve = stages.findLastIndex(({ switchAt }) => elapsed >= switchAt);
  const stage = stages[curve];
  const next = stages[curve + 1];
  const end = next?.start ?? duration;
  const progress = Math.min(
    1,
    Math.max(0, (elapsed - stage.accelerateAt) / (end - stage.accelerateAt)),
  );
  // Slow the work point as torque falls. Switches use the same speed on both curves.
  const speed =
    stage.startSpeed +
    (stage.endSpeed - stage.startSpeed) * (1 - (1 - progress) ** 2);
  return {
    curve,
    speed,
    torque: torqueAtSpeed(speed, stage.criticalSlip),
    event:
      elapsed >= duration
        ? 'steady'
        : next && elapsed >= next.start
          ? 'threshold'
          : elapsed < stage.accelerateAt
            ? 'switch'
            : 'accelerate',
  };
}
