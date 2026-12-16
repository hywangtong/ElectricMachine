export const duration = 12;
export const steadyAt = 9;
export const bypassAt = 7.5;

const supplyFrequency = 50;
const runningSlip = 0.025;
const accelerationShape = 2.15;
export const barLayers = 20;
export const steelLayers = 9;

function phasor(real, imaginary) {
  return {
    magnitude: Math.hypot(real, imaginary),
    angle: Math.atan2(imaginary, real),
  };
}

export function steelPlateState(slip) {
  // Equal tangential fields at both faces: B is even and its derivative J is odd.
  const halfThickness = 3.5 * Math.sqrt(slip);
  const samples = Array.from({ length: steelLayers }, (_, i) => {
    const z = (2 * i) / (steelLayers - 1) - 1;
    const u = halfThickness * z;
    const field = phasor(
      Math.cosh(u) * Math.cos(u),
      Math.sinh(u) * Math.sin(u),
    );
    const real = Math.sinh(u) * Math.cos(u);
    const imaginary = Math.cosh(u) * Math.sin(u);
    // Jz = dHx/dy for the downward vertical coordinate used in the SVG.
    const current = phasor(real - imaginary, real + imaginary);
    return { field, current };
  });
  const surface = samples[0];
  return samples.map(({ field, current }) => ({
    field: field.magnitude / surface.field.magnitude,
    fieldPhase: field.angle - surface.field.angle,
    current:
      surface.current.magnitude > 0
        ? current.magnitude / surface.current.magnitude
        : 0,
    currentPhase: current.angle - surface.field.angle,
  }));
}

export function rotorState(time) {
  const remaining = 1 - Math.min(time / steadyAt, 1);
  const slip = runningSlip + (1 - runningSlip) * remaining ** accelerationShape;
  // Integrate f₂ over the timeline so the slowed animation is reversible.
  const cycles =
    supplyFrequency *
    (runningSlip * time +
      ((1 - runningSlip) *
        steadyAt *
        (1 - remaining ** (accelerationShape + 1))) /
        (accelerationShape + 1));
  return {
    slip,
    frequency: slip * supplyFrequency,
    phase: (2 * Math.PI * cycles) / 32,
  };
}

export function woundRotorState(time, slip) {
  const bypassed = time >= bypassAt;
  // Illustrative square law at fixed flux. Keep a winding-resistance floor
  // until the contactor takes the entire external impedance out of circuit.
  const eddyContribution = bypassed ? 0 : 0.76 * slip ** 2;
  return {
    bypassed,
    eddyContribution,
    resistance: bypassed ? 0 : 0.24 + eddyContribution,
  };
}

export function deepBarState(slip) {
  // Rectangular-slot diffusion. Depth runs from the air gap to the slot bottom.
  const depthFactor = 3.3 * Math.sqrt(slip);
  const samples = Array.from({ length: barLayers }, (_, layer) => {
    const depth = 1 - layer / (barLayers - 1);
    const u = depthFactor * depth;
    const current = phasor(
      Math.cosh(u) * Math.cos(u),
      Math.sinh(u) * Math.sin(u),
    );
    const real = Math.sinh(u) * Math.cos(u);
    const imaginary = Math.cosh(u) * Math.sin(u);
    const field =
      u === 0
        ? { magnitude: depth, angle: 0 }
        : phasor(
            (real + imaginary) / depthFactor,
            (imaginary - real) / depthFactor,
          );
    return { current, field };
  });
  const surface = samples[0];
  const u = 2 * depthFactor;
  const resistance =
    u === 0
      ? 1
      : (depthFactor * (Math.sinh(u) + Math.sin(u))) /
        (Math.cosh(u) - Math.cos(u));
  return {
    density: samples.map(
      ({ current }) => current.magnitude / surface.current.magnitude,
    ),
    currentPhase: samples.map(
      ({ current }) => current.angle - surface.current.angle,
    ),
    slotField: samples.map(({ field }) => ({
      magnitude: field.magnitude / surface.field.magnitude,
      phase: field.angle - surface.current.angle,
    })),
    surfaceToBottom:
      surface.current.magnitude / samples.at(-1).current.magnitude,
    resistance,
  };
}

export function doubleCageState(slip) {
  // Illustrative parallel R+jX branches, omitting common series leakage.
  const outerR = 3.6;
  const innerR = 1;
  const outerX = slip * 1.3;
  const innerX = slip * 12;
  const outerZ = Math.hypot(outerR, outerX);
  const innerZ = Math.hypot(innerR, innerX);
  const realY = outerR / outerZ ** 2 + innerR / innerZ ** 2;
  const reactiveY = outerX / outerZ ** 2 + innerX / innerZ ** 2;
  const dcResistance = (outerR * innerR) / (outerR + innerR);
  return {
    outerShare: innerZ / (outerZ + innerZ),
    outerPhase: -Math.atan2(outerX, outerR),
    innerPhase: -Math.atan2(innerX, innerR),
    commonFieldPhase: -Math.atan2(reactiveY, realY),
    resistance: realY / (realY ** 2 + reactiveY ** 2) / dcResistance,
  };
}
