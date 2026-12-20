"use strict";

const $ = selector => document.querySelector(selector);
let state = readState();
let view = "plan";
let detailItem = null;
const detail = $("#detail");
const finishDialog = $("#finish-dialog");

function make(tag, text = "", className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function control(text, className, action) {
  const button = make("button", text, className);
  button.type = "button";
  button.addEventListener("click", action);
  return button;
}

function announce(text) { $("#announcements").textContent = text; }

function selectedDay() {
  const { schedule } = programs[state.mode];
  return schedule.find(day => day.id === state.selected[state.mode]) ?? schedule[0];
}

function activeDaySelected(day = selectedDay()) {
  return state.active?.mode === state.mode && state.active.day === day.id;
}

function planFor(day, mode = state.mode) {
  return day.items.map(([id, count, low, high]) => {
    const plusAbs = id === "cablecrunch" && state.abs[mode] === 8 ? 1 : 0;
    return { id, count: count + (state.volume[day.id + "/" + id] ?? 0) + plusAbs, low, high };
  });
}

function dose(item) {
  const exercise = catalog[item.id];
  const count = item.count ?? item.sets.length;
  return `${count} × ${item.low}–${item.high}${exercise.unilateral ? " / сторона" : ""}`;
}

function restSeconds(exercise) { return exercise.compound ? 150 : 90; }

function restRange(exercise) { return exercise.compound ? "2–3 мин" : "60–120 сек"; }

function reserveRange(exercise) { return exercise.compound ? "2–3" : "1–3"; }

function renderPlan() {
  const program = programs[state.mode];
  const day = selectedDay();
  const dayPlan = planFor(day);
  const items = program.schedule.flatMap(candidate => planFor(candidate));
  const sum = rows => rows.reduce((total, item) => total + item.count, 0);
  $("#weekly-total").textContent = sum(items);
  $("#weekly-abs").textContent = sum(items.filter(item => catalog[item.id].abs));
  $("#day-weekday").textContent = day.day;
  $("#day-heading").textContent = day.name;
  const volume = sum(dayPlan);
  $("#day-volume").textContent = volume ? `${volume} рабочих подходов` : "";
  for (const button of document.querySelectorAll("[data-mode]")) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === state.mode));
  }

  const nav = $("#day-nav");
  nav.style.setProperty("--days", program.schedule.length);
  nav.dataset.mode = state.mode;
  nav.replaceChildren(...program.schedule.map(option => {
    const button = control("", "", () => {
      state.selected[state.mode] = option.id;
      saveState();
      renderPlan();
      nav.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    });
    button.append(make("strong", option.short), make("span", option.name));
    button.setAttribute("aria-label", `${option.day} · ${option.name}`);
    button.setAttribute("aria-pressed", String(day.id === option.id));
    return button;
  }));

  const current = activeDaySelected(day);
  const start = $("#start");
  start.hidden = !volume || current;
  start.textContent = state.active ? "Вернуться к текущей тренировке" : "Начать тренировку";
  const note = $("#day-note");
  note.hidden = !!volume;
  note.textContent = volume ? "" : "Следующий тренировочный день — понедельник.";
  const list = $("#exercise-list");
  list.classList.toggle("active-list", current);
  if (current) $("#day-volume").textContent = `${state.active.series.filter(item => !item.optional).reduce((total, item) => total + item.sets.length, 0)} рабочих подходов`;
  list.replaceChildren(...(current ? state.active.series : dayPlan).map(item => exerciseCard(item, current)));
  renderVolume(day);
  updateSessionBar();
}

function renderVolume(day) {
  $("#abs-volume").checked = state.abs[state.mode] === 8;
  const target = $("#priority-volume");
  target.replaceChildren();
  const eligible = day.items.filter(([id]) => catalog[id].priority);
  if (!eligible.length) return;
  target.append(make("h3", `Приоритеты · ${day.name}`));
  for (const [id] of eligible) {
    const key = day.id + "/" + id;
    const label = make("label", "", "inline-field");
    const input = make("input");
    input.type = "checkbox";
    input.checked = state.volume[key] === 1;
    label.append(input, make("span", `+1 подход · ${catalog[id].name}`));
    input.addEventListener("change", () => {
      if (input.checked) state.volume[key] = 1;
      else delete state.volume[key];
      saveState();
      renderPlan();
      const position = eligible.findIndex(item => item[0] === id);
      target.querySelectorAll("input")[position].focus({ preventScroll: true });
    });
    target.append(label);
  }
  if (activeDaySelected(day)) target.append(make("p", "Изменения относятся к следующей тренировке.", "muted"));
}

function exerciseCard(item, inSession = false) {
  const exercise = catalog[item.id];
  const article = make("article", "", "exercise");
  article.dataset.exercise = item.id;
  const button = control("", "exercise-head", () => openDetail(item));
  button.setAttribute("aria-haspopup", "dialog");
  const title = make("span");
  title.append(make("strong", exercise.name), make("small", exercise.tag));
  const summary = make("span", "", "exercise-dose");
  summary.append(make("span", dose(item)));
  const preset = state.presets[item.id];
  if (item.optional) summary.append(make("span", "Дополнительно"));
  else if (!inSession) summary.append(make("span", preset ? numericText(preset.weight) + " кг" : "Вес · —"));
  button.append(title, summary);
  article.append(button);
  if (inSession) {
    const log = make("div", "", "exercise-log");
    renderLog(log, item);
    article.append(log);
  }
  return article;
}

function renderExtras() {
  const target = $("#extra-list");
  for (const [name, items] of optionalExercises) {
    const rows = make("div", "", "exercise-list");
    for (const [id, count, low, high] of items) {
      rows.append(exerciseCard({ id, count, low, high, optional: true }));
    }
    target.append(make("h3", name), rows);
  }
}

function openDetail(item) {
  detailItem = item;
  const exercise = catalog[item.id];
  $("#detail-heading").textContent = exercise.name;
  $("#detail-tag").textContent = exercise.tag;
  $("#detail-meta").textContent = `${dose(item)} · Отдых ${restRange(exercise)} · ${reserveRange(exercise)} повтора в запасе`;
  $("#detail-poses").replaceChildren(posePair(exercise));
  $("#detail-steps").replaceChildren(...exercise.steps.map(step => make("li", step)));
  const notes = [
    ["Дыхание", exercise.breath], ["Распространённые ошибки", exercise.mistake],
    ["Замена", exercise.swap]
  ];
  if (exercise.progression) notes.splice(2, 0, ["Как усложнить", exercise.progression]);
  $("#detail-notes").replaceChildren(...notes.flatMap(([label, value]) => [make("dt", label), make("dd", value)]));
  showMuscles(item.id);
  fillPreset(item.id, $("#detail-weight"), $("#detail-basis"));
  showStatus($("#detail-status"), "");
  const add = $("#add-extra");
  add.hidden = !item.optional || !state.active || state.active.series.some(series => series.id === item.id);
  detail.showModal();
  detail.scrollTop = 0;
}

function newSet(id, basis, withWeight = true) {
  const preset = state.presets[id];
  const weight = withWeight && preset?.basis === basis ? String(preset.weight) : "";
  return { weight, reps: "", right: "", basis, done: false };
}

function newSeries(item) {
  const basis = state.presets[item.id]?.basis ?? defaultBasis(item.id);
  return {
    id: item.id, low: item.low, high: item.high, optional: !!item.optional,
    basis, ready: false, warmups: [],
    sets: Array.from({ length: item.count }, () => newSet(item.id, basis))
  };
}

function beginSession() {
  if (state.active) {
    resumeSession();
    return;
  }
  const day = selectedDay();
  if (!day.items.length) return;
  state.active = {
    id: crypto.randomUUID(), mode: state.mode, day: day.id, start: Date.now(),
    series: planFor(day).map(newSeries)
  };
  state.timer = null;
  saveState();
  renderPlan();
  announce("Тренировка начата.");
  $("#exercise-list .exercise-head").focus({ preventScroll: true });
}

function resumeSession() {
  state.mode = state.active.mode;
  state.selected[state.mode] = state.active.day;
  saveState();
  if (location.hash !== "#plan") location.hash = "#plan";
  else {
    renderView();
    $("#exercise-list").scrollIntoView({ block: "start" });
  }
}

function parseWeight(exercise, raw) {
  if (exercise.load === "added" && !raw.trim()) return 0;
  return numberFrom(raw);
}

function renderLog(target, item) {
  const exercise = catalog[item.id];
  const previous = previousResult(item.id);
  const feedback = make("p", "", "log-note");
  feedback.setAttribute("role", "status");
  target.replaceChildren();
  if (previous) target.append(make("p", `Прошлый раз · ${dateLabel(previous.date)} · ${previous.sets.map(set => setDescription(item.id, set, true)).join(" · ")}`, "log-previous"));
  else target.append(make("p", "Прошлый раз · —", "log-previous"));

  if (optionsFor(item.id).length > 1) {
    const holder = make("div", "", "log-basis");
    const label = make("label", "Как записан вес");
    const select = make("select");
    basisOptions(select, item.id, item.basis);
    label.append(select);
    holder.append(label);
    target.append(holder);
    select.addEventListener("change", () => {
      item.basis = select.value;
      for (const set of [...item.sets, ...item.warmups]) {
        if (set.done) continue;
        set.basis = item.basis;
        set.weight = "";
      }
      saveState();
      renderLog(target, item);
      target.querySelector("select").focus({ preventScroll: true });
    });
  }

  const progression = make("div");
  function updateProgression() {
    progression.replaceChildren();
    const first = item.sets[0];
    const hit = item.sets.every(set => set.done && set.basis === first.basis
      && parseWeight(exercise, set.weight) === parseWeight(exercise, first.weight)
      && repsFrom(set.reps) >= item.high && (!exercise.unilateral || repsFrom(set.right) >= item.high));
    if (!hit) return;
    const confirmation = make("label", "", "inline-field");
    const checkbox = make("input");
    checkbox.type = "checkbox";
    checkbox.checked = item.ready;
    confirmation.append(checkbox, make("span", `Техника в порядке, в запасе ${reserveRange(exercise)} повтора`));
    const suggestion = make("p", exercise.load === "added" && exercise.progression
      ? exercise.progression : "На следующей тренировке попробуй минимальный доступный шаг веса.", "log-note");
    suggestion.hidden = !item.ready;
    checkbox.addEventListener("change", () => {
      item.ready = checkbox.checked;
      suggestion.hidden = !item.ready;
      saveState();
    });
    progression.append(confirmation, suggestion);
  }

  function logRow(set, index, warmup) {
    const row = make("div", "", `log-row${exercise.unilateral ? " unilateral" : ""}`);
    row.dataset.done = String(set.done);
    const number = warmup ? "Р" + (index + 1) : String(index + 1);
    row.append(make("span", number));
    const inputs = [];
    function field(key, label, mode, placeholder) {
      const holder = make("label", label);
      const input = make("input");
      input.inputMode = mode;
      input.maxLength = key === "weight" ? 12 : 3;
      input.value = set[key];
      input.placeholder = placeholder;
      input.disabled = set.done;
      input.setAttribute("aria-label", `${label} · ${exercise.name} · ${warmup ? "разминка" : "подход"} ${index + 1}`);
      input.addEventListener("input", () => {
        set[key] = input.value;
        saveState();
      });
      holder.append(input);
      row.append(holder);
      inputs.push(input);
    }
    field("weight", exercise.load === "added" ? "Доп. кг" : "Вес, кг", "decimal", exercise.load === "added" ? "0" : "—");
    field("reps", exercise.unilateral ? "Левая" : "Повторы", "numeric", "—");
    if (exercise.unilateral) field("right", "Правая", "numeric", "—");
    const mark = control("✓", "log-done", () => {
      showStatus(feedback, "");
      if (!set.done) {
        const weight = parseWeight(exercise, set.weight);
        const reps = repsFrom(set.reps);
        const right = exercise.unilateral ? repsFrom(set.right) : 0;
        if (weight === null || reps === null || right === null) {
          showStatus(feedback, "Укажи вес и число повторений. Для упражнения без дополнительного веса подойдёт 0.", true);
          inputs[weight === null ? 0 : reps === null ? 1 : 2].focus();
          return;
        }
        set.weight = String(weight);
        set.reps = String(reps);
        set.right = right ? String(right) : "";
        inputs[0].value = set.weight.replace(".", ",");
        inputs[1].value = set.reps;
        if (inputs[2]) inputs[2].value = set.right;
      } else {
        item.ready = false;
      }
      set.done = !set.done;
      mark.setAttribute("aria-pressed", String(set.done));
      row.dataset.done = String(set.done);
      for (const input of inputs) input.disabled = set.done;
      saveState();
      updateSessionBar();
      updateProgression();
    });
    mark.setAttribute("aria-label", `Отметить ${warmup ? "разминку" : "подход"} ${index + 1} · ${exercise.name}`);
    mark.setAttribute("aria-pressed", String(set.done));
    row.append(mark);
    if (set.done && optionsFor(item.id).length > 1 && set.basis !== item.basis) {
      inputs[0].title = basisLabels[set.basis];
      inputs[0].closest("label").firstChild.textContent = set.basis === "bar-plates" ? "Диски, кг"
        : set.basis === "bar-total" ? "С грифом" : set.basis === "dumbbell-one" ? "1 гантель" : "Пара, кг";
    }
    return row;
  }

  if (item.warmups.length) {
    target.append(make("p", "Разминка", "warm-note"));
    target.append(...item.warmups.map((set, index) => logRow(set, index, true)));
    target.append(make("p", "Рабочие подходы", "warm-note"));
  }
  target.append(...item.sets.map((set, index) => logRow(set, index, false)), feedback, progression);
  updateProgression();
  const actions = make("div", "", "log-actions");
  const warmup = control("+ Разминка", "ghost", () => {
    item.warmups.push(newSet(item.id, item.basis, false));
    saveState();
    renderLog(target, item);
    target.querySelector(".log-actions button").focus({ preventScroll: true });
  });
  const seconds = restSeconds(exercise);
  const timer = control("Отдых " + clockLabel(seconds), "secondary", () => {
    state.timer = { until: Date.now() + seconds * 1000, exercise: item.id };
    saveState();
    updateClock();
    announce("Таймер отдыха запущен.");
  });
  actions.append(warmup, timer);
  target.append(actions);
}

function clockLabel(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function updateClock() {
  const clock = $("#rest-clock");
  clock.hidden = !state.timer || !state.active;
  if (clock.hidden) return;
  const seconds = Math.max(0, Math.ceil((state.timer.until - Date.now()) / 1000));
  const label = seconds ? clockLabel(seconds) : "Готово";
  if ($("#clock-value").textContent !== label) {
    $("#clock-value").textContent = label;
    if (!seconds) announce("Время отдыха закончилось.");
  }
}

function sessionProgress() {
  const series = state.active.series;
  const work = series.filter(item => !item.optional).flatMap(item => item.sets);
  const optional = series.filter(item => item.optional).flatMap(item => item.sets);
  return {
    total: work.length, done: work.filter(set => set.done).length,
    extra: optional.filter(set => set.done).length,
    warmup: series.flatMap(item => item.warmups).filter(set => set.done).length
  };
}

function updateSessionBar() {
  const bar = $("#session-bar");
  bar.hidden = !state.active;
  if (!state.active) return;
  const { total, done, extra } = sessionProgress();
  $("#session-count").textContent = `${done}/${total} рабочих${extra ? " · доп. " + extra : ""}`;
  $("#session-progress").max = total;
  $("#session-progress").value = done;
  $("#session-action").textContent = view === "plan" && activeDaySelected() ? "Завершить" : "К тренировке";
  updateClock();
}

function askFinish() {
  const { done, total, extra, warmup } = sessionProgress();
  const hasResults = done + extra + warmup > 0;
  $("#finish-note").textContent = hasResults
    ? `Выполнено ${done} из ${total} рабочих подходов. Отмеченные подходы появятся в дневнике.`
    : "Подходы пока не отмечены. Если завершить сейчас, черновик будет удалён.";
  $("#finish-confirm").textContent = hasResults ? "Сохранить" : "Удалить черновик";
  finishDialog.returnValue = "";
  finishDialog.showModal();
}

function finishSession() {
  if (finishDialog.returnValue !== "save" || !state.active) return;
  const { done, extra, warmup } = sessionProgress();
  if (done + extra + warmup) {
    state.history.push({ ...state.active, end: Date.now() });
  }
  state.active = null;
  state.timer = null;
  saveState();
  renderPlan();
  if (done + extra + warmup) {
    location.hash = "#diary";
    announce("Тренировка сохранена в дневнике.");
  }
}

function renderView() {
  const requested = location.hash.slice(1);
  view = ["plan", "diary", "measurements"].includes(requested) ? requested : "plan";
  for (const page of document.querySelectorAll(".view")) page.hidden = page.id !== view;
  for (const link of document.querySelectorAll("[data-view]")) {
    if (link.dataset.view === view) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (view === "plan") renderPlan();
  if (view === "diary") {
    showHistory();
    showWeightTrend();
    const id = $("#preset-exercise").value;
    fillPreset(id, $("#preset-weight"), $("#preset-basis"));
  }
  if (view === "measurements") showMeasurements();
  updateSessionBar();
}

for (const button of document.querySelectorAll("[data-mode]")) {
  button.addEventListener("click", () => {
    state.mode = button.dataset.mode;
    saveState();
    renderPlan();
  });
}

$("#start").addEventListener("click", beginSession);
$("#abs-volume").addEventListener("change", event => {
  state.abs[state.mode] = event.target.checked ? 8 : 6;
  saveState();
  renderPlan();
});
$("#detail-weight-form").addEventListener("submit", event => {
  event.preventDefault();
  if (setPreset(detailItem.id, $("#detail-weight"), $("#detail-basis"), $("#detail-status"))) {
    for (const card of document.querySelectorAll("#exercise-list .exercise")) {
      if (card.dataset.exercise !== detailItem.id || activeDaySelected()) continue;
      const weight = state.presets[detailItem.id]?.weight;
      card.querySelector(".exercise-dose span:last-child").textContent = weight === undefined ? "Вес · —" : numericText(weight) + " кг";
    }
  }
});
$("#add-extra").addEventListener("click", () => {
  if (!state.active || state.active.series.some(item => item.id === detailItem.id)) return;
  state.active.series.push(newSeries(detailItem));
  saveState();
  detail.close();
  resumeSession();
  announce("Дополнительное упражнение добавлено к тренировке.");
});
$("#stop-clock").addEventListener("click", () => {
  state.timer = null;
  saveState();
  updateClock();
});
$("#session-action").addEventListener("click", () => {
  if (view === "plan" && activeDaySelected()) askFinish();
  else resumeSession();
});
finishDialog.addEventListener("close", finishSession);
detail.addEventListener("click", event => { if (event.target === detail) detail.close(); });
window.addEventListener("hashchange", () => {
  renderView();
  window.scrollTo(0, 0);
});
window.addEventListener("storage", event => {
  if (event.key !== storageKey) return;
  state = readState();
  renderView();
});

$("#storage-warning").hidden = !storageFailed;
drawHero($("#hero-diagram"));
renderExtras();
initializeJournal();
renderView();
setInterval(updateClock, 250);

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
