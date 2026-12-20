"use strict";

const displayNumber = new Intl.NumberFormat("ru", { maximumFractionDigits: 3 });
const shortDate = new Intl.DateTimeFormat("ru", { day: "numeric", month: "short" });
const longDate = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", year: "numeric" });

function dateLabel(date, format = shortDate) {
  return format.format(typeof date === "string" ? new Date(date + "T12:00:00") : new Date(date));
}

function numericText(value) { return displayNumber.format(value); }

function exerciseOptions(select, ids = Object.keys(catalog)) {
  const prior = select.value;
  select.replaceChildren(...ids.map(id => new Option(catalog[id].name, id)));
  if (ids.includes(prior)) select.value = prior;
}

function basisOptions(select, id, basis) {
  select.replaceChildren(...optionsFor(id).map(([key, label]) => new Option(label, key)));
  select.value = validBasis(id, basis) ? basis : defaultBasis(id);
}

function showStatus(node, message, error = false) {
  node.textContent = message;
  node.classList.toggle("status-error", error);
}

function fillPreset(id, input, select) {
  const preset = state.presets[id];
  input.value = preset ? String(preset.weight).replace(".", ",") : "";
  basisOptions(select, id, preset?.basis);
}

function setPreset(id, input, select, status) {
  if (!input.value.trim()) {
    delete state.presets[id];
    saveState();
    showStatus(status, "Начальный вес очищен.");
    return true;
  }
  const weight = numberFrom(input.value);
  if (weight === null) {
    showStatus(status, "Введи число, например 5,5 или 5.5.", true);
    return false;
  }
  state.presets[id] = { weight, basis: select.value };
  saveState();
  showStatus(status, "Рабочий вес сохранён.");
  return true;
}

function setDescription(id, set, showBasis = false) {
  const count = catalog[id].unilateral ? `Л ${set.reps} / П ${set.right}` : `${set.reps} повт.`;
  const weight = numberFrom(set.weight);
  if (weight === null) return count;
  const basis = showBasis && optionsFor(id).length > 1 ? ` (${basisLabels[set.basis].toLowerCase()})` : "";
  return `${numericText(weight)} кг${basis} × ${count}`;
}

function sortedHistory() {
  return [...state.history].sort((a, b) => b.end - a.end);
}

function previousResult(id) {
  for (const session of sortedHistory()) {
    const item = session.series.find(series => series.id === id && series.sets.some(set => set.done));
    if (item) return { date: session.end, sets: item.sets.filter(set => set.done) };
  }
  return null;
}

function showHistory() {
  const mode = $("#history-mode").value;
  const sessions = sortedHistory().filter(session => !mode || session.mode === mode);
  const target = $("#history-list");
  target.replaceChildren();
  if (!sessions.length) target.append(make("p", "Здесь появятся завершённые тренировки.", "muted"));
  for (const session of sessions) {
    const day = programs[session.mode].schedule.find(candidate => candidate.id === session.day);
    const entry = make("details", "", "history-entry");
    const workSets = session.series.filter(item => !item.optional).flatMap(item => item.sets);
    const done = workSets.filter(set => set.done).length;
    entry.append(make("summary", `${dateLabel(session.end, longDate)} · ${day.name} · ${done}/${workSets.length}`));
    const list = make("ul");
    for (const item of session.series) {
      const completed = item.sets.filter(set => set.done);
      const warmups = item.warmups.filter(set => set.done);
      if (!completed.length && !warmups.length) continue;
      const line = make("li");
      line.append(make("strong", catalog[item.id].name + (item.optional ? " (доп.)" : "")));
      if (completed.length) line.append(make("p", completed.map(set => setDescription(item.id, set, true)).join(" · ")));
      if (warmups.length) line.append(make("p", "Разминка — " + warmups.map(set => setDescription(item.id, set, true)).join(" · "), "muted"));
      list.append(line);
    }
    entry.append(list);
    target.append(entry);
  }
}

function showWeightTrend() {
  const id = $("#trend-exercise").value;
  const basis = $("#trend-basis").value;
  if (!id) return;
  const series = new Map();
  for (const session of state.history) {
    const item = session.series.find(candidate => candidate.id === id);
    const values = item?.sets.flatMap(set => {
      const weight = numberFrom(set.weight);
      return set.done && set.basis === basis && weight !== null ? [weight] : [];
    }) ?? [];
    if (!values.length) continue;
    const day = localDay(new Date(session.end));
    series.set(day, Math.max(series.get(day) ?? 0, ...values));
  }
  drawTrend($("#weight-chart"), [...series], "кг", "Максимальный рабочий вес за день", "Нет подходов с этим способом записи веса.");
}

function measurementSeries(id) {
  if (id !== "average") {
    return state.measurements.filter(entry => entry[id] !== undefined).map(entry => [entry.date, entry[id]]);
  }
  const totals = new Map();
  for (const entry of state.measurements) {
    if (entry.weight === undefined) continue;
    const monday = mondayFor(entry.date);
    const [sum, count] = totals.get(monday) ?? [0, 0];
    totals.set(monday, [sum + entry.weight, count + 1]);
  }
  return [...totals].map(([monday, [sum, count]]) => [monday, sum / count]);
}

function showMeasurements() {
  const average = measurementSeries("average");
  const thisWeek = average.find(([date]) => date === mondayFor(localDay()));
  $("#week-average").textContent = thisWeek
    ? `Средний вес за текущую неделю — ${numericText(thisWeek[1])} кг`
    : "Средний вес за текущую неделю появится после записи веса.";
  const id = $("#measure-indicator").value;
  const [label, unit] = metrics[id];
  drawTrend($("#measure-chart"), measurementSeries(id), unit, label, "Пока нет замеров для этого показателя.");
  const list = $("#measure-list");
  list.replaceChildren();
  if (!state.measurements.length) list.append(make("p", "Здесь появятся сохранённые замеры.", "muted"));
  for (const entry of [...state.measurements].sort((a, b) => b.date.localeCompare(a.date))) {
    const button = make("button", "", "measure-entry");
    button.type = "button";
    const values = Object.keys(metrics).filter(key => key in entry)
      .map(key => metrics[key][0] + " " + numericText(entry[key]) + " " + metrics[key][1]);
    button.append(make("strong", dateLabel(entry.date, longDate)), make("p", values.join(" · "), "muted"));
    button.addEventListener("click", () => {
      $("#measure-date").value = entry.date;
      fillMeasurement(entry.date);
      $("#measure-date").focus();
    });
    list.append(button);
  }
}

function fillMeasurement(date) {
  const entry = state.measurements.find(item => item.date === date);
  for (const input of document.querySelectorAll("#measure-fields input")) {
    input.value = entry?.[input.name] === undefined ? "" : String(entry[input.name]).replace(".", ",");
  }
  showStatus($("#measure-status"), "");
}

function drawTrend(target, points, unit, label, emptyMessage) {
  target.replaceChildren();
  if (!points.length) {
    target.append(make("p", emptyMessage, "muted"));
    return;
  }
  points.sort((a, b) => a[0].localeCompare(b[0]));
  const figure = make("figure", "", "chart");
  const canvas = make("canvas");
  const ctx = canvas.getContext("2d");
  const width = Math.max(270, Math.min(780, target.clientWidth - 18));
  const height = 166;
  canvas.width = width * 2;
  canvas.height = height * 2;
  ctx.scale(2, 2);
  const plot = { left: 44, right: width - 18, top: 13, bottom: height - 31 };
  const weights = points.map(([, value]) => value);
  const lowest = Math.min(...weights);
  const highest = Math.max(...weights);
  const padding = Math.max((highest - lowest) * .15, .2);
  const lower = Math.max(0, lowest - padding);
  const upper = highest + padding;
  const timeFor = point => new Date(point[0] + "T12:00:00Z").getTime();
  const firstTime = timeFor(points[0]);
  const span = timeFor(points.at(-1)) - firstTime;
  const x = point => span ? plot.left + (timeFor(point) - firstTime) / span * (plot.right - plot.left) : (plot.left + plot.right) / 2;
  const y = value => plot.bottom - (value - lower) / (upper - lower) * (plot.bottom - plot.top);

  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = "#526055";
  for (let i = 0; i <= 3; i++) {
    const value = lower + (upper - lower) * i / 3;
    ctx.strokeStyle = "#d8e1d3";
    ctx.beginPath();
    ctx.moveTo(plot.left, y(value)); ctx.lineTo(plot.right, y(value)); ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(numericText(Math.round(value * 10) / 10), plot.left - 4, y(value) + 3);
  }
  ctx.textAlign = "left";
  ctx.fillText(dateLabel(points[0][0]), plot.left, height - 10);
  if (span) {
    ctx.textAlign = "right";
    ctx.fillText(dateLabel(points.at(-1)[0]), plot.right, height - 10);
  }
  ctx.strokeStyle = "#386946";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index) ctx.lineTo(x(point), y(point[1]));
    else ctx.moveTo(x(point), y(point[1]));
  });
  ctx.stroke();
  ctx.fillStyle = "#386946";
  for (const point of points) {
    ctx.beginPath();
    ctx.arc(x(point), y(point[1]), 3.2, 0, 2 * Math.PI);
    ctx.fill();
  }
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `График «${label}», ${unit}`);
  const summary = points.length > 1
    ? `${numericText(points[0][1])} → ${numericText(points.at(-1)[1])} ${unit}`
    : numericText(points[0][1]) + " " + unit;
  figure.append(canvas, make("figcaption", `${label} · ${summary}`));
  const values = make("details", "", "chart-values");
  values.append(make("summary", "Значения графика"));
  const list = make("ul");
  for (const [date, value] of [...points].reverse()) list.append(make("li", `${dateLabel(date, longDate)} · ${numericText(value)} ${unit}`));
  values.append(list);
  target.append(figure, values);
}

function initializeJournal() {
  const presetExercise = $("#preset-exercise");
  const presetWeight = $("#preset-weight");
  const presetBasis = $("#preset-basis");
  const trendExercise = $("#trend-exercise");
  const trendBasis = $("#trend-basis");
  const presetStatus = $("#preset-status");
  exerciseOptions(presetExercise);
  exerciseOptions(trendExercise);
  const refreshPreset = () => {
    fillPreset(presetExercise.value, presetWeight, presetBasis);
    showStatus(presetStatus, "");
  };
  const refreshTrend = () => {
    const id = trendExercise.value;
    const recent = previousResult(id)?.sets.find(set => numberFrom(set.weight) !== null);
    basisOptions(trendBasis, id, recent?.basis ?? state.presets[id]?.basis);
    showWeightTrend();
  };
  refreshPreset();
  refreshTrend();
  presetExercise.addEventListener("change", refreshPreset);
  $("#preset-form").addEventListener("submit", event => {
    event.preventDefault();
    if (setPreset(presetExercise.value, presetWeight, presetBasis, presetStatus)) renderPlan();
  });
  trendExercise.addEventListener("change", refreshTrend);
  trendBasis.addEventListener("change", showWeightTrend);
  $("#history-mode").addEventListener("change", showHistory);
  $("#export").addEventListener("click", exportBackup);
  $("#import").addEventListener("click", () => $("#import-file").click());
  $("#import-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const count = importBackup(JSON.parse(await file.text()));
      refreshPreset();
      refreshTrend();
      renderPlan();
      showHistory();
      showMeasurements();
      showStatus($("#backup-status"), `Импорт завершён. Тренировок в файле — ${count}.`);
    } catch (error) {
      showStatus($("#backup-status"), error instanceof SyntaxError ? "Файл не удалось прочитать как JSON." : error.message, true);
    } finally {
      event.target.value = "";
    }
  });

  $("#measure-indicator").replaceChildren(...Object.entries(metrics).map(([key, [label]]) => new Option(label, key)));
  for (const [key, [label, unit]] of Object.entries(metrics)) {
    if (key === "average") continue;
    const field = make("label", `${label}, ${unit}`);
    const input = make("input");
    input.name = key;
    input.inputMode = "decimal";
    input.maxLength = 12;
    field.append(input);
    $("#measure-fields").append(field);
  }
  const date = $("#measure-date");
  date.value = localDay();
  fillMeasurement(date.value);
  date.addEventListener("change", () => fillMeasurement(date.value));
  $("#measure-indicator").addEventListener("change", showMeasurements);
  $("#measure-form").addEventListener("submit", event => {
    event.preventDefault();
    const status = $("#measure-status");
    const entry = { date: date.value };
    for (const input of document.querySelectorAll("#measure-fields input")) {
      if (!input.value.trim()) continue;
      const value = numberFrom(input.value);
      if (value === null || value <= 0) {
        showStatus(status, "Введи положительное число для заполненных полей.", true);
        input.focus();
        return;
      }
      entry[input.name] = value;
    }
    if (!cleanMeasurement(entry)) {
      showStatus(status, "Укажи дату и хотя бы один показатель.", true);
      return;
    }
    state.measurements = mergeById(state.measurements.filter(item => item.date !== entry.date), [entry], "date");
    saveState();
    showMeasurements();
    showStatus(status, "Замеры сохранены.");
  });
}
