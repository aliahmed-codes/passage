import { Mesh, PlaneGeometry, ShaderMaterial, TextureLoader, Vector2, Vector3, Quaternion, Raycaster, DoubleSide } from "three";
import Formations from "./Formations";
import Motion from "./Motion";
import vertexShader from "./shaders/card.vert.glsl?raw";
import fragmentShader from "./shaders/card.frag.glsl?raw";
import { PHOTOS } from "./photos";
import { COUNT, STEP, LENGTH, PASS, CHAPTER, CHAPTERS, CARD } from "./config";

export default class Gallery {
  constructor(scene) {
    this.scene = scene;
    this.formations = new Formations();
    this.geometry = new PlaneGeometry(CARD.width, CARD.height, 16, 16);
    this.raycaster = new Raycaster();
    this.from = Formations.pose();
    this.to = Formations.pose();
    this.forward = new Vector3();
    this.spot = new Vector3();
    this.turn = new Quaternion();
    this.cards = [];
    this.focused = null;
    this.hovered = null;
    this.dim = 0;
    this.tilt = 0;
  }

  async load(onProgress) {
    const loader = new TextureLoader();
    let done = 0;
    this.textures = await Promise.all(
      PHOTOS.map(async (photo) => {
        const texture = await loader.loadAsync(`/photos/${photo.id}.jpg`);
        texture.anisotropy = 4;
        onProgress(++done / PHOTOS.length);
        return texture;
      })
    );
    this.build();
  }

  build() {
    for (let index = 0; index < COUNT; index++) {
      const photo = (index * 7) % PHOTOS.length;
      const texture = this.textures[photo];
      const aspect = texture.image.width / texture.image.height;
      const target = CARD.width / CARD.height;
      const cover = aspect > target ? new Vector2(target / aspect, 1) : new Vector2(1, aspect / target);
      const material = new ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: DoubleSide,
        uniforms: {
          uMap: { value: texture },
          uCover: { value: cover },
          uLight: { value: 1 },
          uBlur: { value: 0 },
          uBend: { value: 0 },
          uSmear: { value: 0 },
          uHover: { value: 0 },
          uTime: { value: 0 },
        },
      });
      const mesh = new Mesh(this.geometry, material);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.cards.push({
        index,
        mesh,
        photo: PHOTOS[photo],
        uniforms: material.uniforms,
        random: [Math.random(), Math.random(), Math.random()],
        delay: Math.random(),
        focus: 0,
        hover: 0,
      });
    }
  }

  pick(pointer, camera) {
    this.raycaster.setFromCamera(pointer, camera);
    const meshes = this.cards.filter((card) => card.mesh.visible && card.uniforms.uLight.value > 0.2).map((card) => card.mesh);
    const hit = this.raycaster.intersectObjects(meshes, false)[0];
    return hit ? this.cards.find((card) => card.mesh === hit.object) : null;
  }

  update({ travel, velocity, time, dt, camera }) {
    this.formations.time = time;
    this.formations.fit = Motion.clamp(camera.aspect / 1.45, 0.42, 1);

    const chapter = Math.floor(travel / CHAPTER);
    const part = travel / CHAPTER - chapter;
    const current = Motion.mod(chapter, CHAPTERS.length);
    const next = (current + 1) % CHAPTERS.length;
    const rush = Motion.clamp(velocity / 30, -1, 1);

    const mixing = Motion.smooth(0.62, 1, part);
    this.tilt = (current === 3 ? 1 - mixing : 0) + (next === 3 ? mixing : 0);

    this.dim = Motion.damp(this.dim, this.focused ? 1 : 0, dt, 6);
    camera.getWorldDirection(this.forward);

    for (const card of this.cards) {
      const depth = Motion.mod(card.index * STEP - travel, LENGTH);
      const mix = Motion.smooth(0, 1, ((part - 0.62) / 0.38) * 1.5 - card.delay * 0.5);
      const { mesh, uniforms } = card;

      this.formations.apply(current, card, depth, this.from);
      mesh.position.copy(this.from.position);
      mesh.quaternion.copy(this.from.quaternion);
      let scale = this.from.scale;
      let blur = this.from.blur;
      let light = this.from.light;

      if (mix > 0) {
        this.formations.apply(next, card, depth, this.to);
        mesh.position.lerp(this.to.position, mix);
        mesh.quaternion.slerp(this.to.quaternion, mix);
        scale = Motion.lerp(scale, this.to.scale, mix);
        blur = Motion.lerp(blur, this.to.blur, mix);
        light = Motion.lerp(light, this.to.light, mix);
      }

      const distance = PASS - mesh.position.z;
      light *= 1 - Motion.smooth(16, 44, distance);
      light *= Motion.smooth(0.4, 2.6, distance);

      card.focus = Motion.damp(card.focus, card === this.focused ? 1 : 0, dt, 7);
      card.hover = Motion.damp(card.hover, card === this.hovered ? 1 : 0, dt, 10);

      if (card.focus > 0.001) {
        const reach = camera.aspect < 0.8 ? 4.4 : 3.1;
        this.spot.copy(camera.position).addScaledVector(this.forward, reach);
        mesh.position.lerp(this.spot, card.focus);
        mesh.quaternion.slerp(this.turn.copy(camera.quaternion), card.focus);
        scale = Motion.lerp(scale, 1, card.focus);
        blur *= 1 - card.focus;
        light = Motion.lerp(light, 1, card.focus);
      }

      light *= 1 - this.dim * 0.84 * (1 - card.focus);
      mesh.scale.setScalar(scale);
      mesh.renderOrder = card.focus > 0.001 ? 1 : 0;
      mesh.material.depthTest = card.focus < 0.3;
      mesh.visible = light > 0.004;

      uniforms.uLight.value = light;
      uniforms.uBlur.value = blur;
      uniforms.uBend.value = rush * 0.22 * (1 - card.focus);
      uniforms.uSmear.value = Math.abs(rush) * 0.035 * (1 - card.focus);
      uniforms.uHover.value = card.hover * (1 - card.focus);
      uniforms.uTime.value = time;
    }
  }
}
