import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/ibm-plex-mono/500.css";
import { WebGLRenderer, Scene, PerspectiveCamera } from "three";
import Gallery from "./Gallery";
import Input from "./Input";
import Hud from "./Hud";
import Motion from "./Motion";
import { CHAPTER, CHAPTERS } from "./config";

class App {
  constructor() {
    this.canvas = document.getElementById("stage");

    try {
      this.renderer = new WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    } catch {
      document.documentElement.classList.add("no-gl");
      return;
    }

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(58, 1, 0.1, 120);
    this.gallery = new Gallery(this.scene);
    this.travel = { value: 0, velocity: 0 };
    this.target = 7;
    this.look = { x: 0, y: 0 };
    this.idle = 0;
    this.last = 0;

    const actions = {
      travel: (amount) => this.move(amount),
      jump: (chapter) => this.jump(chapter),
      close: () => this.focus(null),
      tap: () => this.tap(),
    };

    this.hud = new Hud(actions);
    this.input = new Input(this.canvas, actions);
    window.addEventListener("resize", () => this.resize());
    this.resize();
    this.start();
  }

  async start() {
    await this.gallery.load((value) => this.hud.progress(value));
    this.hud.ready();
    requestAnimationFrame((time) => this.frame(time));
  }

  resize() {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  move(amount) {
    if (this.gallery.focused) this.focus(null);
    this.target += amount;
    this.idle = 0;
  }

  jump(chapter) {
    const loop = CHAPTER * CHAPTERS.length;
    const goal = chapter * CHAPTER + CHAPTER * 0.2;
    const offset = Motion.mod(goal - this.target + loop / 2, loop) - loop / 2;
    this.move(offset);
  }

  tap() {
    if (this.gallery.focused) return this.focus(null);
    this.focus(this.gallery.pick(this.input.pointer, this.camera));
  }

  focus(card) {
    this.gallery.focused = card;
    this.hud.focus(card);
    this.idle = 0;
  }

  frame(time) {
    const seconds = time / 1000;
    const dt = Math.min(seconds - this.last, 1 / 20) || 1 / 60;
    this.last = seconds;
    this.idle += dt;

    this.input.update();
    if (this.input.holding && !this.gallery.focused) this.move(dt * 26);
    else if (this.idle > 2.5 && !this.gallery.focused) this.target += dt * 0.6;

    Motion.spring(this.travel, this.target, dt, 0.42);

    const { pointer } = this.input;
    this.look.x = Motion.damp(this.look.x, pointer.x, dt, 3);
    this.look.y = Motion.damp(this.look.y, pointer.y, dt, 3);
    const { tilt } = this.gallery;
    this.camera.position.set(this.look.x * 0.55, this.look.y * 0.35 + tilt * 0.6, 0);
    this.camera.lookAt(this.look.x * 0.15, this.look.y * 0.1 - tilt * 2.6, -10);

    const base = this.camera.aspect < 0.8 ? 74 : 58;
    this.camera.fov = Motion.damp(this.camera.fov, base + Math.min(Math.abs(this.travel.velocity) * 0.55, 18), dt, 5);
    this.camera.updateProjectionMatrix();

    this.gallery.hovered = this.gallery.focused || this.input.press ? null : this.gallery.pick(pointer, this.camera);
    this.canvas.style.cursor = this.gallery.hovered ? "pointer" : "";
    this.gallery.update({ travel: this.travel.value, velocity: this.travel.velocity, time: seconds, dt, camera: this.camera });

    const chapter = Math.floor(this.travel.value / CHAPTER);
    this.hud.update(Motion.mod(chapter, CHAPTERS.length), this.travel.value / CHAPTER - chapter);

    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame((next) => this.frame(next));
  }
}

new App();
