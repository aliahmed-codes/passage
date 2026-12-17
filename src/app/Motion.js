export default class Motion {
  static clamp(value, min = 0, max = 1) {
    return Math.min(max, Math.max(min, value));
  }

  static lerp(from, to, t) {
    return from + (to - from) * t;
  }

  static mod(value, length) {
    return ((value % length) + length) % length;
  }

  static smooth(edge0, edge1, value) {
    const t = Motion.clamp((value - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  static damp(current, target, dt, rate) {
    return current + (target - current) * (1 - Math.exp(-rate * dt));
  }

  static spring(state, target, dt, time) {
    const omega = 2 / time;
    const x = omega * dt;
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = state.value - target;
    const temp = (state.velocity + omega * change) * dt;
    state.velocity = (state.velocity - omega * temp) * decay;
    state.value = target + (change + temp) * decay;
  }
}
