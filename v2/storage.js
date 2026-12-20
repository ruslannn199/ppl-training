"use strict";

const storageKey = "ppl-training:v2:state";
const schema = 1;
let storageFailed = false;

function emptyState() {
  return {
    schema, mode: "full", selected: {}, presets: {}, volume: {}, abs: {},
    active: null, history: [], measurements: [], timer: null
  };
}

function readState() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) return checkedBackup(JSON.parse(raw));
  } catch {
    storageFailed = true;
  }
  return emptyState();
}

function saveState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
  const warning = document.querySelector("#storage-warning");
  if (warning) warning.hidden = !storageFailed;
}

function numberFrom(raw) {
  const cleaned = String(raw ?? "").trim().replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(cleaned)) return null;
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}

function repsFrom(raw) {
  const number = numberFrom(raw);
  return Number.isInteger(number) && number > 0 && number <= 999 ? number : null;
}

function optionsFor(id) { return loadOptions[catalog[id].load]; }

function validBasis(id, key) { return optionsFor(id).some(([option]) => option === key); }

function defaultBasis(id) { return optionsFor(id)[0][0]; }

function localDay(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function mondayFor(day) {
  const date = new Date(day + "T12:00:00");
  date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  return localDay(date);
}

function validDay(day) {
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)
    && localDay(new Date(day + "T12:00:00")) === day;
}

function validTime(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 8640000000000000;
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readNumberField(value) {
  const field = typeof value === "string" ? value.trim() : "";
  return field.length <= 12 && /^\d*(?:[.,]\d*)?$/.test(field) ? field : "";
}

function cleanSeries(item) {
  if (!isRecord(item) || !Object.hasOwn(catalog, item.id) || !Array.isArray(item.sets)) return null;
  if (!Number.isInteger(item.low) || !Number.isInteger(item.high) || item.low < 1 || item.high < item.low || item.high > 100) return null;
  function cleanSet(set) {
    if (!isRecord(set)) return [];
    const weight = readNumberField(set.weight);
    const reps = readNumberField(set.reps);
    const right = readNumberField(set.right);
    const basis = validBasis(item.id, set.basis) ? set.basis : defaultBasis(item.id);
    const done = set.done === true && repsFrom(reps) !== null
      && (!catalog[item.id].unilateral || repsFrom(right) !== null)
      && (catalog[item.id].load === "added" && weight === "" || numberFrom(weight) !== null);
    return [{ weight, reps, right, basis, done }];
  }
  const cleanSets = item.sets.flatMap(cleanSet);
  if (!cleanSets.length) return null;
  return {
    id: item.id, low: item.low, high: item.high, sets: cleanSets, optional: item.optional === true,
    basis: validBasis(item.id, item.basis) ? item.basis : defaultBasis(item.id),
    ready: item.ready === true,
    warmups: Array.isArray(item.warmups) ? item.warmups.flatMap(cleanSet) : []
  };
}

function cleanSession(session, finished) {
  if (!isRecord(session) || typeof session.id !== "string" || !/^[a-zA-Z0-9-]{8,100}$/.test(session.id)
    || !Object.hasOwn(programs, session.mode) || !Array.isArray(session.series) || !validTime(session.start)) return null;
  const day = programs[session.mode].schedule.find(candidate => candidate.id === session.day && candidate.items.length);
  if (!day || (finished && (!validTime(session.end) || session.end < session.start))) return null;
  const series = session.series.map(cleanSeries).filter(Boolean);
  if (!series.length || (finished && !series.some(item => [...item.sets, ...item.warmups].some(set => set.done)))) return null;
  if (new Set(series.map(item => item.id)).size !== series.length) return null;
  const result = { id: session.id, mode: session.mode, day: day.id, start: session.start, series };
  if (finished) result.end = session.end;
  return result;
}

function cleanMeasurement(entry) {
  if (!isRecord(entry) || !validDay(entry.date)) return null;
  const result = { date: entry.date };
  for (const id of Object.keys(metrics)) {
    if (id !== "average" && typeof entry[id] === "number" && Number.isFinite(entry[id]) && entry[id] > 0) result[id] = entry[id];
  }
  return Object.keys(result).length > 1 ? result : null;
}

function checkedBackup(raw) {
  if (!isRecord(raw) || raw.schema !== schema || !Array.isArray(raw.history) || !Array.isArray(raw.measurements)) {
    throw new Error("Выбери JSON, экспортированный из второй версии сайта.");
  }
  const result = emptyState();
  if (Object.hasOwn(programs, raw.mode)) result.mode = raw.mode;
  for (const mode of Object.keys(programs)) {
    const day = programs[mode].schedule.find(candidate => candidate.id === raw.selected?.[mode]);
    if (day) result.selected[mode] = day.id;
    if (raw.abs?.[mode] === 8) result.abs[mode] = 8;
    for (const scheduled of programs[mode].schedule) {
      for (const [id] of scheduled.items) {
        const key = scheduled.id + "/" + id;
        if (catalog[id].priority && raw.volume?.[key] === 1) result.volume[key] = 1;
      }
    }
  }
  for (const id of Object.keys(catalog)) {
    const preset = raw.presets?.[id];
    if (isRecord(preset) && validBasis(id, preset.basis) && typeof preset.weight === "number"
      && Number.isFinite(preset.weight) && preset.weight >= 0) {
      result.presets[id] = { weight: preset.weight, basis: preset.basis };
    }
  }
  result.history = raw.history.map(item => cleanSession(item, true)).filter(Boolean);
  result.measurements = raw.measurements.map(cleanMeasurement).filter(Boolean);
  result.active = cleanSession(raw.active, false);
  if (result.history.some(session => session.id === result.active?.id)) result.active = null;
  if (result.active && validTime(raw.timer?.until) && Object.hasOwn(catalog, raw.timer?.exercise)) {
    result.timer = { until: raw.timer.until, exercise: raw.timer.exercise };
  }
  return result;
}

function mergeById(imported, existing, key) {
  return [...new Map([...imported, ...existing].map(item => [item[key], item])).values()];
}

function importBackup(raw) {
  const imported = checkedBackup(raw);
  if (imported.history.length !== raw.history.length || imported.measurements.length !== raw.measurements.length || (raw.active && !imported.active)) {
    throw new Error("В файле есть повреждённые записи. Проверь резервную копию.");
  }
  state.history = mergeById(imported.history, state.history, "id");
  state.measurements = mergeById(imported.measurements, state.measurements, "date");
  state.presets = { ...imported.presets, ...state.presets };
  if (!state.active && !state.history.some(session => session.id === imported.active?.id)) {
    state.active = imported.active;
    state.timer = imported.timer;
  }
  if (state.active && state.history.some(session => session.id === state.active.id)) {
    state.active = null;
    state.timer = null;
  }
  saveState();
  return imported.history.length;
}

function exportBackup() {
  const backup = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(backup);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ppl-training-v2-${localDay()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
