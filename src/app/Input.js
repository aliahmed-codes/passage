import Motion from "./Motion";

export default class Input {
  constructor(element, actions) {
    this.actions = actions;
    this.pointer = { x: 0, y: 0 };
    this.press = null;
    this.holding = false;

    window.addEventListener("wheel", (event) => this.wheel(event), { passive: true });
    window.addEventListener("keydown", (event) => this.key(event));
    window.addEventListener("pointermove", (event) => this.move(event));
    element.addEventListener("pointerdown", (event) => this.down(event));
    window.addEventListener("pointerup", () => this.up());
    window.addEventListener("pointercancel", () => this.release());
    window.addEventListener("blur", () => this.release());
  }

  track(event) {
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = 1 - (event.clientY / window.innerHeight) * 2;
  }

  wheel(event) {
    const unit = event.deltaMode === 1 ? 40 : 1;
    this.actions.travel(Motion.clamp(event.deltaY * unit, -160, 160) * 0.016);
  }

  key(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") this.actions.travel(4);
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") this.actions.travel(-4);
    if (event.key === "Escape") this.actions.close();
    if (/^[1-4]$/.test(event.key)) this.actions.jump(Number(event.key) - 1);
  }

  down(event) {
    if (event.button !== 0) return;
    this.track(event);
    this.press = { x: event.clientX, y: event.clientY, last: event.clientY, moved: false, time: performance.now() };
  }

  move(event) {
    this.track(event);
    if (!this.press) return;
    if (Math.hypot(event.clientX - this.press.x, event.clientY - this.press.y) > 8) this.press.moved = true;
    if (this.press.moved) this.actions.travel((this.press.last - event.clientY) * 0.045);
    this.press.last = event.clientY;
  }

  up() {
    if (this.press && !this.press.moved && !this.holding) this.actions.tap();
    this.release();
  }

  release() {
    this.press = null;
    this.holding = false;
  }

  update() {
    this.holding = Boolean(this.press && !this.press.moved && performance.now() - this.press.time > 240);
  }
}
