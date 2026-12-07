"use strict";

const template = document.querySelector("#exercise-template");
const dialog = document.querySelector("#technique");
const dayContainer = document.querySelector("#day-exercises");
const extraContainer = document.querySelector("#extra-exercises");
const dayLinks = [...document.querySelectorAll("[data-day]")];
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const backToTop = document.querySelector("#back-to-top");
let selectedDay;
let previousTrigger;

function posesFor(exercise) {
  const poses = document.createElement("span");
  poses.className = "poses";
  const labels = exercise.phases ?? ["Исходное положение", "Конечное положение"];

  labels.forEach((label, index) => {
    const pose = document.createElement("span");
    pose.className = "pose";
    const canvas = document.createElement("canvas");
    canvas.width = 510;
    canvas.height = 408;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `${exercise.name} · ${label}`);
    const caption = document.createElement("span");
    caption.className = "pose-caption";
    caption.textContent = label;
    caption.setAttribute("aria-hidden", "true");
    pose.append(canvas, caption);
    poses.append(pose);
    drawDiagram(canvas, exercise.id, index === 1);
  });

  return poses;
}

function openTechnique(exercise, trigger) {
  previousTrigger = trigger;
  document.querySelector("#technique-tag").textContent = exercise.tag;
  document.querySelector("#technique-title").textContent = exercise.name;
  document.querySelector("#technique-meta").textContent = exercise.sets;
  document.querySelector("#technique-art").replaceChildren(posesFor(exercise));

  const steps = exercise.steps.map(step => {
    const item = document.createElement("li");
    item.textContent = step;
    return item;
  });
  document.querySelector("#technique-steps").replaceChildren(...steps);
  showMuscles(exercise.id);
  dialog.showModal();
  dialog.scrollTop = 0;
}

function exerciseCard(exercise) {
  const card = template.content.cloneNode(true);
  const image = card.querySelector(".exercise-image");
  image.setAttribute("aria-label", `Техника и мышцы · ${exercise.name}`);
  image.append(posesFor(exercise));
  image.addEventListener("click", () => openTechnique(exercise, image));
  card.querySelector(".exercise-tag").textContent = exercise.tag;
  card.querySelector(".exercise-sets").textContent = exercise.sets;
  const title = card.querySelector(".exercise-title");
  const heading = exercise.group ? document.createElement("h3") : document.createElement("h4");
  heading.className = title.className;
  heading.textContent = exercise.name;
  title.replaceWith(heading);
  card.querySelector(".exercise-cue").textContent = exercise.steps[1];
  return card;
}

function showDay(day) {
  if (selectedDay === day) return;
  selectedDay = day;
  const { title, exercises } = days[day];

  for (const link of dayLinks) {
    if (link.dataset.day === day) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }

  document.querySelector("#day-title").textContent = title;
  const count = exercises.length;
  document.querySelector("#exercise-count").textContent = `${count} ${count === 4 ? "упражнения" : "упражнений"}`;
  dayContainer.replaceChildren(...exercises.map(exerciseCard));
}

function showDayFromHash(fallback) {
  const day = location.hash.slice(1);
  if (Object.hasOwn(days, day)) showDay(day);
  else if (fallback) showDay(fallback);
}

function showExtras(filter) {
  for (const button of filterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }
  const visible = filter === "all" ? extras : extras.filter(exercise => exercise.group === filter);
  extraContainer.replaceChildren(...visible.map(exerciseCard));
}

for (const link of dayLinks) {
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState({ day: link.dataset.day }, "", link.hash);
    showDay(link.dataset.day);
  });
}
window.addEventListener("popstate", event => showDayFromHash(event.state?.day ?? "pull"));
window.addEventListener("hashchange", () => showDayFromHash());

for (const button of filterButtons) {
  button.addEventListener("click", () => showExtras(button.dataset.filter));
}
dialog.querySelector(".close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => previousTrigger?.focus({ preventScroll: true }));
dialog.querySelector(".muscle-jump").addEventListener("click", () => {
  const heading = dialog.querySelector("#muscles-heading");
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start" });
});

const topbar = document.querySelector(".topbar");
const topbarObserver = new IntersectionObserver(([entry]) => {
  backToTop.hidden = entry.isIntersecting;
});
topbarObserver.observe(topbar);
backToTop.addEventListener("click", () => {
  topbar.querySelector(".brand").focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
});

drawHero(document.querySelector("#hero-diagram"));
showDayFromHash("pull");
showExtras("all");
