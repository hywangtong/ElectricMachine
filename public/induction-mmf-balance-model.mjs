export const MMF_CENTER = [460, 242];
export const MMF_SCALE = 0.66;
export const MMF_AIR_GAP_RADIUS = (212 + 231) / 2;

export function mmfPoint(radius, degrees) {
  const radians = (degrees * Math.PI) / 180;
  return [
    MMF_CENTER[0] + radius * MMF_SCALE * Math.sin(radians),
    MMF_CENTER[1] - radius * MMF_SCALE * Math.cos(radians),
  ];
}

// Torrent & Blanqué, Energies 14 (2021), 7130, Tables 1 and 3.
// Two-pole, 7.5 kW motor. The published rotor resistances are at 20 °C.
export const ratedMotor = {
  frequency: 50,
  polePairs: 1,
  speed: 2924,
  power: 7.5,
  statorResistance: 1.55,
  statorLeakageReactance: 3.24,
  magnetizingReactance: 92.1,
  rotorCages: [
    { resistance: 5.39, leakageReactance: 6.98 },
    { resistance: 2.12, leakageReactance: 12.69 },
  ],
};

const synchronousSpeed = (60 * ratedMotor.frequency) / ratedMotor.polePairs;
const ratedSlip = (synchronousSpeed - ratedMotor.speed) / synchronousSpeed;

function operatingPoint(slip) {
  let conductance = 0;
  let susceptanceMagnitude = 0;
  for (const { resistance, leakageReactance } of ratedMotor.rotorCages) {
    // Y₂ = s/(R′₂ + j s X′₂), including the exact zero-slip limit.
    const reactanceAtSlip = slip * leakageReactance;
    const denominator = resistance ** 2 + reactanceAtSlip ** 2;
    conductance += (slip * resistance) / denominator;
    susceptanceMagnitude += (slip * reactanceAtSlip) / denominator;
  }
  const totalSusceptance =
    susceptanceMagnitude + 1 / ratedMotor.magnetizingReactance;
  const r = ratedMotor.statorResistance;
  const x = ratedMotor.statorLeakageReactance;
  // Air-gap voltage with a unit terminal voltage and the iron-loss branch omitted.
  const airGapVoltage =
    1 /
    Math.hypot(
      1 + r * conductance + x * totalSusceptance,
      x * conductance - r * totalSusceptance,
    );
  // Common voltage and synchronous-speed factors cancel in the torque ratio.
  return {
    conductance,
    susceptanceMagnitude,
    airGapVoltage,
    torque: airGapVoltage ** 2 * conductance,
  };
}

const ratedPoint = operatingPoint(ratedSlip);

export function mmfState(loadFraction) {
  const load = Math.max(0, Math.min(1, loadFraction));
  const loaded = load > 0;
  let slip = load * ratedSlip;
  if (load > 0 && load < 1) {
    const targetTorque = ratedPoint.torque * load;
    let lower = 0;
    let upper = ratedSlip;
    for (let i = 0; i < 32; i++) {
      slip = (lower + upper) / 2;
      if (operatingPoint(slip).torque < targetTorque) lower = slip;
      else upper = slip;
    }
    slip = (lower + upper) / 2;
  }
  const point = operatingPoint(slip);
  // Fix the scale to rated F₀ so lengths remain comparable across the slider.
  const fieldScale = point.airGapVoltage / ratedPoint.airGapVoltage;
  const rotorScale = fieldScale * ratedMotor.magnetizingReactance;
  // With iron-loss current neglected, F₂/F₀ = −j Xm · Y₂, F₁ = F₀ − F₂.
  const rotor = loaded
    ? [-rotorScale * point.conductance, rotorScale * point.susceptanceMagnitude]
    : [0, 0];
  const resultant = [0, -fieldScale];
  const stator = resultant.map((value, index) => value - rotor[index]);
  const axis = ([x, y]) => (Math.atan2(x, -y) * 180) / Math.PI;
  const statorAxis = axis(stator);
  const rotorAxis = loaded ? axis(rotor) : null;
  const resultantAxis = axis(resultant);
  return {
    slip,
    speed: (1 - slip) * synchronousSpeed,
    synchronousSpeed,
    rotorFrequency: slip * ratedMotor.frequency,
    torqueRatio: point.torque / ratedPoint.torque,
    stator,
    rotor,
    resultant,
    statorAxis,
    rotorAxis,
    lag: loaded ? (statorAxis - rotorAxis + 360) % 360 : null,
    fields: loaded
      ? [
          {
            name: 'stator',
            axis: statorAxis,
            outer: 270 + 14 * load,
            inner: 120 + 50 * load,
          },
          {
            name: 'rotor',
            axis: rotorAxis,
            outer: 298,
            inner: 146,
          },
          {
            name: 'resultant',
            axis: resultantAxis,
            outer: 270,
            inner: 120,
          },
        ]
      : [
          {
            name: 'stator',
            axis: statorAxis,
            outer: 270,
            inner: 120,
          },
          {
            name: 'resultant',
            axis: resultantAxis,
            outer: 270,
            inner: 120,
          },
        ],
  };
}

export function mmfCircuit(base, field) {
  // Unwrap the textbook sector so its radial air-gap branches become
  // diametrically opposite poles. The outward branch defines the vector axis.
  const halfSector = Math.max(...base.map(([x, y]) => Math.atan2(x, -y)));
  return base.map(([x, y]) => {
    const radius = Math.hypot(x, y);
    const sectorAngle = Math.atan2(x, -y);
    const degrees = field.axis + 90 * (1 + sectorAngle / halfSector);
    // Leave the air-gap crossings at their original radii.
    const nextRadius =
      radius > 231
        ? 231 + ((radius - 231) * (field.outer - 231)) / (284 - 231)
        : radius < 212
          ? 212 - ((212 - radius) * (212 - field.inner)) / (212 - 164)
          : radius;
    return mmfPoint(nextRadius, degrees);
  });
}
