// Rounded main-flux paths following the supplied textbook sketch. The side
// branches pass through the OUTERMOST teeth, not through slot conductors.
// Drawing units and slot geometry match induction-flux.js; this is a path
// illustration, not a quantitative magnetic-field solution.
window.inductionMainFlux = (() => {
  const point = (r, a) => {
    const theta = (a * Math.PI) / 180;
    return [r * Math.sin(theta), -r * Math.cos(theta), 4];
  };
  const sample = (fn, steps) =>
    Array.from({ length: steps }, (_, i) => fn(i / steps));
  return Array.from({ length: 3 }, (_, i) => {
    const outer = 284 + i * 6;
    const inner = 164 - i * 8;
    const side = 70 + i * 2;
    const turn = 16;
    const shoulder = outer - 44;
    const rotorEntry = 212;
    const upper = side - turn;
    const outerTurnAngle = 8;
    const outerUpper = side - outerTurnAngle;
    // Polar fillets have circumferential tangents at the yokes and radial
    // tangents at the teeth. No chord cuts diagonally through an air slot.
    const outerTurn = (t, sign) =>
      point(
        outer - 44 * t * t,
        sign * (outerUpper + outerTurnAngle * (2 * t - t * t)),
      );
    const innerTurn = (t, sign) =>
      point(
        rotorEntry - (rotorEntry - inner) * (2 * t - t * t),
        sign * (side - turn * t * t),
      );
    const points = [
      ...sample((t) => point(outer, -outerUpper + 2 * outerUpper * t), 72),
      ...sample((t) => outerTurn(t, 1), 24),
      ...sample((t) => point(shoulder + (rotorEntry - shoulder) * t, side), 24),
      ...sample((t) => innerTurn(t, 1), 24),
      ...sample((t) => point(inner, upper - 2 * upper * t), 72),
      ...sample((t) => innerTurn(1 - t, -1), 24),
      ...sample(
        (t) => point(rotorEntry + (shoulder - rotorEntry) * t, -side),
        24,
      ),
      ...sample((t) => outerTurn(1 - t, -1), 24),
    ];
    points.push([...points[0]]);
    return points;
  });
})();
