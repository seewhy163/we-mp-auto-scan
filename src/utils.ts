export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const randomInt = (min: number, max: number) => {
  const ceilMin = Math.ceil(min);
  const floorMax = Math.floor(max);
  return Math.floor(Math.random() * (floorMax - ceilMin + 1)) + ceilMin;
};

export const randomDelayMs = (minSeconds = 3, maxSeconds = 6) => randomInt(minSeconds * 1000, maxSeconds * 1000);
