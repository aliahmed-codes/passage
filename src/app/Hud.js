import { CHAPTERS } from "./config";

export default class Hud {
  constructor(actions) {
    this.root = document.documentElement;
    this.title = document.querySelector("[data-title]");
    this.line = document.querySelector("[data-line]");
    this.number = document.querySelector("[data-number]");
    this.credit = document.querySelector("[data-credit]");
    this.frame = document.querySelector("[data-frame]");
    this.percent = document.querySelector("[data-percent]");
    this.chapter = -1;
    this.steps = CHAPTERS.map((chapter, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "rail__step";
      button.innerHTML = `<span>${chapter.name}</span><i></i>`;
      button.addEventListener("click", () => actions.jump(i));
      document.querySelector("[data-rail]").append(button);
      return button;
    });
    document.querySelector("[data-close]").addEventListener("click", () => actions.close());
  }

  progress(value) {
    this.percent.textContent = Math.round(value * 100);
  }

  ready() {
    this.root.classList.add("is-ready");
  }

  update(chapter, part) {
    this.steps.forEach((step, i) => step.style.setProperty("--fill", i === chapter ? part : 0));
    const shown = part > 0.83 ? (chapter + 1) % CHAPTERS.length : chapter;
    if (shown === this.chapter) return;
    this.chapter = shown;
    this.number.textContent = `0${shown + 1}`;
    this.title.textContent = CHAPTERS[shown].name;
    this.line.textContent = CHAPTERS[shown].line;
    this.title.classList.remove("is-in");
    void this.title.offsetWidth;
    this.title.classList.add("is-in");
    this.steps.forEach((step, i) => step.classList.toggle("is-on", i === shown));
  }

  focus(card) {
    this.root.classList.toggle("is-focused", Boolean(card));
    if (!card) return;
    this.frame.textContent = `Frame ${card.photo.id}`;
    this.credit.textContent = card.photo.by;
  }
}
