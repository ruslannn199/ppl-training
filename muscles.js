"use strict";

// The maps identify approximate muscle regions rather than individual fibers.
const muscleRegions = {
  lats: {
    name: "Широчайшие мышцы спины",
    back: "M45 68 Q48 76 56 81 L61 86 L63 103 Q56 106 48 109 L49 97 Q50 89 46 83 L40 70 Z"
  },
  midBack: {
    name: "Средняя часть трапециевидных и ромбовидные мышцы",
    back: "M64 52 Q55 54 46 60 L46 68 Q54 74 64 79 Z"
  },
  teresMajor: {
    name: "Большие круглые мышцы",
    back: "M41 63 Q44 67 51 71 L48 76 Q42 74 38 68 Z"
  },
  spinalErectors: {
    name: "Разгибатели позвоночника",
    back: "M62 81 Q62 92 63 109 L65 113 L65 82 Z"
  },
  frontDelts: {
    name: "Передние пучки дельтовидных",
    front: "M45 50 Q36 48 31 56 Q28 60 28 67 L37 68 Q40 57 45 50 Z"
  },
  sideDelts: {
    name: "Средние пучки дельтовидных",
    front: "M41 50 Q33 47 29 57 L27 66 L33 70 Q37 62 41 50 Z",
    back: "M42 50 Q34 47 29 56 L27 66 L34 70 Q36 62 42 50 Z"
  },
  rearDelts: {
    name: "Задние пучки дельтовидных",
    back: "M45 50 Q35 48 30 55 Q28 60 28 68 L37 70 Q41 61 45 50 Z"
  },
  chest: {
    name: "Большие грудные мышцы",
    front: "M64 52 Q56 50 46 52 Q40 57 39 66 Q52 74 64 68 Z"
  },
  biceps: {
    name: "Бицепсы",
    front: "M38 69 Q30 70 28 76 L25 88 Q26 93 30 95 Q36 93 38 84 Q41 75 38 69 Z"
  },
  armFlexors: {
    name: "Плечевые и плечелучевые мышцы",
    front: "M37 84 Q37 93 34 99 L30 107 L27 106 Q27 100 31 95 Q35 92 37 84 Z M25 94 Q27 96 25 102 L17 119 L15 119 Q17 106 25 94 Z"
  },
  triceps: {
    name: "Трёхглавые мышцы плеча (трицепсы)",
    back: "M36 69 Q29 67 27 75 L24 89 Q24 95 29 96 Q35 92 38 83 L41 72 Z"
  },
  wristFlexors: {
    name: "Лучевые и локтевые сгибатели кисти",
    front: "M29 97 Q34 96 34 101 Q29 112 20 123 L18 129 L14 127 Q16 120 18 115 Z"
  },
  wristExtensors: {
    name: "Длинные и короткие лучевые, а также локтевые разгибатели кисти",
    back: "M24 95 Q32 96 33 102 Q27 115 19 124 L17 129 L13 127 Q15 116 19 105 Z"
  },
  rectus: {
    name: "Прямая мышца живота",
    front: "M64 73 Q59 73 57 78 L58 94 Q59 105 64 112 Z"
  },
  obliques: {
    name: "Наружные и внутренние косые мышцы живота",
    front: "M43 72 Q49 77 55 77 L56 96 Q56 105 60 111 Q51 108 45 112 Q50 99 47 89 Z"
  },
  quads: {
    name: "Четырёхглавые мышцы бедра (квадрицепсы)",
    front: "M45 113 Q51 113 55 118 L64 132 Q61 150 56 161 Q49 165 47 157 L43 142 Q41 126 45 113 Z"
  },
  glutes: {
    name: "Большие ягодичные мышцы",
    back: "M65 108 Q57 104 48 109 Q43 113 42 121 Q44 132 55 132 Q62 129 65 124 Z"
  },
  hamstrings: {
    name: "Мышцы задней поверхности бедра (хамстринги)",
    back: "M43 128 Q49 136 62 131 L60 147 Q60 157 55 161 L52 159 Q48 152 45 147 Q42 136 43 128 Z"
  },
  gastrocnemius: {
    name: "Икроножные мышцы",
    back: "M53 164 Q47 170 49 181 Q51 186 55 186 Q60 187 61 181 Q64 172 59 164 Q56 166 53 164 Z"
  },
  soleus: {
    name: "Камбаловидные мышцы",
    back: "M49 176 Q47 185 51 195 L53 199 L54 194 Q52 188 52 183 Z M61 176 Q64 185 61 193 L58 200 L57 196 Q59 189 59 182 Z"
  },
  neckFlexors: {
    name: "Грудино-ключично-сосцевидные мышцы",
    front: "M58 31 Q61 35 62 42 L65 47 L61 50 Q58 43 55 39 Z"
  },
  neckExtensors: {
    name: "Ременные и полуостистые мышцы головы и шеи",
    back: "M58 29 Q62 30 64 34 L65 47 L61 50 Q56 46 54 42 L56 35 Z"
  }
};

const muscleMaps = {
  pulldown: { main: ["lats"], assist: ["teresMajor", "biceps", "armFlexors"] },
  supported: { main: ["lats", "midBack"], assist: ["rearDelts", "biceps"] },
  around: { main: ["lats"], assist: ["teresMajor", "biceps", "armFlexors"] },
  pendlay: {
    main: ["lats", "midBack"], assist: ["rearDelts", "biceps", "spinalErectors"],
    note: "Разгибатели позвоночника удерживают наклон корпуса."
  },
  curl: { main: ["biceps"], assist: ["armFlexors"] },
  squat: { main: ["quads", "glutes"] },
  morning: {
    main: ["hamstrings", "glutes"], assist: ["spinalErectors"],
    note: "Разгибатели позвоночника удерживают спину во время наклона."
  },
  extension: { main: ["quads"] },
  legcurl: { main: ["hamstrings"], assist: ["gastrocnemius"] },
  calves: { main: ["gastrocnemius"], assist: ["soleus"] },
  rdl: {
    main: ["hamstrings", "glutes"], assist: ["spinalErectors"],
    note: "Разгибатели позвоночника удерживают спину во время наклона."
  },
  bench: { main: ["chest"], assist: ["frontDelts", "triceps"] },
  fly: { main: ["chest"], assist: ["frontDelts"] },
  lateral: { main: ["sideDelts"] },
  triceps: { main: ["triceps"] },
  cablecrunch: { main: ["rectus"], assist: ["obliques"] },
  cablerotation: {
    main: ["obliques"],
    note: "При каждом повороте преимущественно работают наружная косая с одной стороны и внутренняя косая с другой."
  },
  pallof: { main: ["obliques"], mainLabel: "Удерживают корпус от поворота" },
  neckflexion: { main: ["neckFlexors"] },
  neckextension: { main: ["neckExtensors"] },
  wristcurl: { main: ["wristFlexors"] },
  wristextend: { main: ["wristExtensors"] }
};

const silhouette = new Path2D(
  "M66 5 C56 5 52 11 53 23 Q54 30 58 34 L57 41 Q52 46 45 47 C34 46 29 54 28 64 L24 84 Q21 95 18 105 L11 126 Q7 132 7 140 Q6 146 9 148 L14 145 L20 137 L20 130 Q28 119 35 108 Q37 104 39 96 L44 77 L46 88 Q48 102 44 112 Q39 124 41 140 L47 163 Q45 175 51 194 L51 205 Q44 211 47 216 Q53 219 61 214 L63 204 L63 193 Q62 179 65 166 Q66 155 63 148 L66 139 L69 148 Q66 155 67 166 Q70 179 69 193 L69 204 L71 214 Q79 219 85 216 Q88 211 81 205 L81 194 Q87 175 85 163 L91 140 Q93 124 88 112 Q84 102 86 88 L88 77 L93 96 Q95 104 97 108 Q104 119 112 130 L112 137 L118 145 L123 148 Q126 146 125 140 Q125 132 121 126 L114 105 Q111 95 108 84 L104 64 C103 54 98 46 87 47 Q80 46 75 41 L74 34 Q78 30 79 23 C80 11 76 5 66 5 Z"
);

const muscleContours = {
  front: "M53 21 Q57 23 60 21 M65 23 L64 27 M64 30 L68 30 M48 48 L63 51 M64 67 L64 71 M57 83 L64 84 M58 94 L64 95 M48 166 Q52 164 57 166 M51 171 Q54 174 58 172 M52 202 L57 204",
  back: "M54 23 Q58 11 66 12 M55 25 L58 31 M47 51 Q52 49 56 50 M66 52 L66 109 M65 125 L66 136 M50 160 L55 163 M51 204 L56 202"
};

function drawMuscleMap(canvas, view, map) {
  const ctx = canvas.getContext("2d");
  ctx.scale(canvas.width / 132, canvas.height / 224);
  const css = getComputedStyle(document.documentElement);
  const primary = css.getPropertyValue("--muscle-main").trim();
  const assist = css.getPropertyValue("--muscle-assist").trim();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = "#dce4d5";
  ctx.fill(silhouette);

  // The paths describe one side. Reflect them across the center of the figure.
  function mirrored(path, fill, border) {
    const shape = new Path2D(path);
    ctx.save();
    for (let side = 0; side < 2; side++) {
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(shape);
      }
      ctx.strokeStyle = border;
      ctx.stroke(shape);
      ctx.translate(132, 0);
      ctx.scale(-1, 1);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.clip(silhouette);
  ctx.lineWidth = .55;
  for (const [id, region] of Object.entries(muscleRegions)) {
    if (!region[view] || map.main.includes(id) || map.assist?.includes(id)) continue;
    mirrored(region[view], "#d2ddce", "#bdcab9");
  }

  ctx.lineWidth = .8;
  const activeColors = [[map.assist ?? [], assist, "#ac6c28"], [map.main, primary, "#913723"]];
  for (const [ids, fill, border] of activeColors) {
    for (const id of ids) {
      const path = muscleRegions[id][view];
      if (path) mirrored(path, fill, border);
    }
  }

  ctx.lineWidth = .55;
  mirrored(muscleContours[view], null, "#8ea18d");
  ctx.restore();
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = "#7c9080";
  ctx.stroke(silhouette);
}

function showMuscles(exerciseId) {
  const map = muscleMaps[exerciseId];
  const figures = document.createElement("div");
  figures.className = "muscle-figures";

  for (const [view, label] of [["front", "Спереди"], ["back", "Сзади"]]) {
    const figure = document.createElement("figure");
    const canvas = document.createElement("canvas");
    canvas.width = 396;
    canvas.height = 672;
    canvas.setAttribute("aria-hidden", "true");
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    figure.append(canvas, caption);
    figures.append(figure);
    drawMuscleMap(canvas, view, map);
  }

  const legend = document.querySelector("#muscle-legend");
  const groups = [[map.main, map.mainLabel ?? "Основная нагрузка", "main"]];
  if (map.assist?.length) groups.push([map.assist, "Помогают или стабилизируют", "assist"]);
  const keys = groups.map(([ids, label, role]) => {
    const key = document.createElement("div");
    key.className = `muscle-key ${role}`;
    const content = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = label;
    const names = document.createElement("p");
    names.textContent = ids.map(id => muscleRegions[id].name).join(" · ");
    content.append(title, names);
    key.append(content);
    return key;
  });
  legend.replaceChildren(...keys);
  if (map.note) {
    const note = document.createElement("p");
    note.className = "muscle-note";
    note.textContent = map.note;
    legend.append(note);
  }
  document.querySelector("#muscle-art").replaceChildren(figures);
}
