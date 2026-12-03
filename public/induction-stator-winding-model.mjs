export const poleCount = 4;

export const windingExamples = {
  short: {
    label: '分布式短距',
    slotCount: 24,
    coilPitch: 5,
    starts: { single: [1, 3], double: [1, 2] },
  },
  full: {
    label: '集中整距',
    slotCount: 12,
    coilPitch: 3,
    starts: { single: [1], double: [1] },
  },
};

export function coilSlots(example, layer) {
  return example.starts[layer].map((start) => [
    start,
    start + example.coilPitch,
  ]);
}
