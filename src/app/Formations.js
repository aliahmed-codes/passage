import { Matrix4, Quaternion, Euler, Vector3 } from "three";
import Motion from "./Motion";
import { STEP, PASS, CARD } from "./config";

export default class Formations {
  constructor() {
    this.fit = 1;
    this.time = 0;
    this.euler = new Euler();
    this.matrix = new Matrix4();
    this.right = new Vector3();
    this.up = new Vector3();
    this.normal = new Vector3();
    this.list = [this.corridor, this.drift, this.tunnel, this.floor];
  }

  static pose() {
    return { position: new Vector3(), quaternion: new Quaternion(), scale: 1, blur: 0, light: 1 };
  }

  apply(chapter, card, depth, pose) {
    pose.scale = 1;
    pose.blur = 0;
    pose.light = 1;
    this.list[chapter].call(this, card, depth, pose);
  }

  slot(card, depth, size) {
    return PASS - depth + (card.index % size) * STEP;
  }

  corridor(card, depth, pose) {
    const side = card.index % 2 ? 1 : -1;
    const row = Math.floor(card.index / 2) % 2 ? 1 : -1;
    pose.position.set(side * 3.5 * this.fit, row * 1.14, this.slot(card, depth, 4));
    pose.quaternion.setFromEuler(this.euler.set(0, -side * 1.14, 0));
  }

  drift(card, depth, pose) {
    const [a, b, c] = card.random;
    let x = (a - 0.5) * 15;
    let y = (b - 0.5) * 9;
    const reach = Math.hypot(x / 1.4, y) || 0.01;
    if (reach < 2.4) {
      x *= 2.4 / reach;
      y *= 2.4 / reach;
    }
    const z = PASS - depth;
    const sway = Math.sin(this.time * 0.35 + c * 6.28);
    pose.position.set(x * this.fit, y + sway * 0.16, z);
    pose.quaternion.setFromEuler(this.euler.set(sway * 0.05, -x * 0.035, (c - 0.5) * 0.18));
    pose.scale = 0.55 + c * 0.65;
    pose.blur = Motion.clamp((Math.abs(z + 9) - 3) / 16);
  }

  tunnel(card, depth, pose) {
    const ring = Math.floor(card.index / 6);
    const angle = ((card.index % 6) / 6) * Math.PI * 2 + ring * 0.42 + this.time * 0.07;
    const radius = 3.5;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    pose.position.set(cos * radius * Math.max(this.fit, 0.7), sin * radius, this.slot(card, depth, 6));
    this.normal.set(-cos, -sin, 0.6).normalize();
    this.up.set(0, 0, -1).addScaledVector(this.normal, this.normal.z).normalize();
    this.right.crossVectors(this.up, this.normal);
    pose.quaternion.setFromRotationMatrix(this.matrix.makeBasis(this.right, this.up, this.normal));
  }

  floor(card, depth, pose) {
    const column = (card.index % 4) - 1.5;
    const row = Math.floor(card.index / 4) % 2 ? 0.62 : -0.62;
    const z = this.slot(card, depth, 4);
    const rise = Motion.smooth(-22, -10, z - Math.abs(column) * 1.4);
    const tilt = Motion.lerp(1.52, 0.08, rise);
    const half = CARD.height / 2;
    pose.position.set((column * 3 + row) * this.fit, -3.5 + Math.cos(tilt) * half, z - Math.sin(tilt) * half);
    pose.quaternion.setFromEuler(this.euler.set(-tilt, 0, 0));
    pose.light = 0.45 + rise * 0.55;
  }
}
