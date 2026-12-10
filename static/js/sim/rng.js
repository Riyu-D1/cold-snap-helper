export function hashSeed(input) {
  const text = String(input);
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function createRng(seed) {
  let state = hashSeed(seed) || 0x6d2b79f5;
  return function rng() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function valueFromKey(seed, streamName, key) {
  return createRng(`${seed}::${streamName}::${key}`)();
}

export function rngStream(seed, streamName) {
  const values = new Map();
  let sequence = 0;
  return {
    next() {
      const value = valueFromKey(seed, streamName, `seq:${sequence}`);
      sequence += 1;
      return value;
    },
    value(key) {
      const cacheKey = String(key);
      if (!values.has(cacheKey)) {
        values.set(cacheKey, valueFromKey(seed, streamName, cacheKey));
      }
      return values.get(cacheKey);
    },
  };
}

export function stableValue(seed, streamName, key) {
  return valueFromKey(seed, streamName, key);
}
