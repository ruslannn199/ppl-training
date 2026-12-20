"use strict";

Object.assign(exerciseDiagrams, {
  inclinebar(d, end) { benchPress(d, end, "bar"); },
  flatdb(d, end) { benchPress(d, end, "flat"); },
  inclinedb(d, end) { benchPress(d, end, "incline"); },

  lateralstanding(d, end) {
    const right = end ? [135, 57] : [106, 90];
    const left = end ? [35, 57] : [64, 90];
    d.person({
      hip: [85, 82], shoulder: [85, 49], head: [85, 31], face: 0,
      legs: [[[96, 101], [102, 120], [113, 125]], [[74, 101], [69, 120], [58, 125]]],
      arms: end ? [[[112, 52], right], [[61, 52], left]] : [[[99, 69], right], [[72, 70], left]]
    });
    d.dumbbell(...left);
    d.dumbbell(...right);
    if (end) {
      d.arrow([[131, 80], [139, 68]]);
      d.arrow([[39, 80], [31, 68]]);
    }
  },

  reversefly(d, end) {
    const left = end ? [37, 63] : [75, 58];
    const right = end ? [133, 63] : [95, 58];
    d.rail([[27, 122], [27, 31], [142, 31], [142, 122]]);
    d.rail([[66, 122], [85, 122], [85, 96]]);
    d.pad([[65, 98], [104, 98]]);
    d.pad([[85, 71], [85, 88]]);
    d.rail([[39, 31], [left[0], left[1]]]);
    d.rail([[130, 31], [right[0], right[1]]]);
    d.person({
      hip: [85, 93], shoulder: [85, 60], head: [85, 44], face: 0,
      legs: [[[97, 104], [104, 120], [114, 125]], [[73, 104], [67, 120], [57, 125]]],
      arms: end ? [[[112, 62], right], [[61, 62], left]] : [[[105, 68], right], [[65, 68], left]]
    });
    if (end) {
      d.arrow([[65, 78], [47, 76]]);
      d.arrow([[106, 78], [124, 76]]);
    }
  },

  reversecrunch(d, end) {
    d.pad([[26, 124], [147, 124]]);
    d.person({
      hip: end ? [93, 102] : [96, 114], shoulder: [56, 114], head: [40, 111],
      face: 1, headAngle: -1.35,
      legs: end ? [[[77, 78], [100, 79], [107, 73]], [[74, 80], [97, 83], [104, 77]]] :
        [[[97, 83], [124, 87], [131, 83]], [[94, 85], [121, 91], [128, 87]]],
      arms: [[[73, 117], [90, 119]], [[70, 114], [86, 116]]]
    });
    if (end) d.arrow([[116, 111], [108, 99], [97, 94]]);
  },

  bulgarian(d, end) {
    d.rail([[38, 124], [38, 96], [61, 96], [61, 124]]);
    d.pad([[31, 94], [67, 94]]);
    const hip = end ? [90, 92] : [88, 70];
    const shoulder = end ? [99, 60] : [91, 39];
    const hand = end ? [99, 102] : [92, 83];
    d.person({
      hip, shoulder, head: end ? [104, 44] : [94, 24],
      legs: end ? [[[119, 90], [123, 120], [138, 125]], [[77, 114], [54, 91], [46, 93]]] :
        [[[113, 94], [123, 120], [138, 125]], [[73, 88], [54, 91], [46, 93]]],
      arms: [[[hand[0], hand[1] - 18], hand], [[hand[0] - 5, hand[1] - 18], [hand[0] - 5, hand[1] - 2]]]
    });
    d.dumbbell(...hand);
    if (end) d.arrow([[147, 64], [147, 87]]);
  },

  cablerow(d, end) {
    const hand = end ? [75, 78] : [105, 76];
    d.rail([[140, 124], [140, 41]]);
    d.rail([[39, 124], [51, 124], [51, 107], [128, 107], [128, 124]]);
    d.pad([[43, 107], [74, 107]]);
    d.pad([[126, 112], [137, 96]]);
    d.roller(140, 83);
    d.cable([140, 83], hand);
    d.person({
      hip: [62, 98], shoulder: [63, 66], head: [64, 50],
      legs: [[[93, 94], [123, 103], [131, 100]], [[88, 96], [118, 105], [128, 102]]],
      arms: end ? [[[51, 80], hand], [[48, 77], [72, 76]]] :
        [[[83, 73], hand], [[81, 70], [102, 73]]]
    });
    if (end) d.arrow([[107, 57], [82, 57]]);
  },

  hammer(d, end) {
    const hand = end ? [102, 57] : [88, 94];
    d.person({
      hip: [83, 81], shoulder: [84, 49], head: [86, 32],
      legs: [[[89, 101], [93, 120], [106, 125]], [[74, 101], [72, 119], [83, 123]]],
      arms: [[[85, 73], hand], [[81, 73], [hand[0] - 6, hand[1] - 3]]]
    });
    d.dumbbell(...hand);
    if (end) d.arrow([[114, 86], [117, 70], [111, 58]]);
  },

  pushdown(d, end) {
    const hand = end ? [95, 92] : [108, 66];
    d.rail([[137, 124], [137, 18], [107, 18]]);
    d.roller(107, 18);
    d.cable([107, 18], hand);
    d.person({
      hip: [79, 80], shoulder: [84, 50], head: [90, 34],
      legs: [[[88, 100], [92, 120], [104, 125]], [[73, 100], [67, 120], [79, 124]]],
      arms: [[[85, 70], hand], [[81, 70], [hand[0] - 4, hand[1] - 2]]]
    });
    if (end) d.arrow([[116, 70], [110, 82], [103, 91]]);
  },

  standingcalves(d, end) {
    const shift = end ? -9 : 0;
    d.pad([[87, 118], [124, 118]]);
    d.rail([[124, 125], [124, 63], [102, 63]]);
    d.person({
      hip: [80, 77 + shift], shoulder: [81, 46 + shift], head: [84, 29 + shift],
      legs: [[[82, 99 + shift], [83, 119 + shift], [100, 115]], [[76, 97 + shift], [77, 118 + shift], [94, 113]]],
      arms: [[[92, 67 + shift], [108, 62]], [[89, 65 + shift], [103, 60]]]
    });
    if (end) d.arrow([[64, 118], [64, 102]]);
  },

  hangingknees(d, end) {
    d.rail([[38, 125], [38, 12], [132, 12], [132, 125]]);
    d.person({
      hip: end ? [84, 81] : [86, 81], shoulder: [84, 46], head: [85, 32],
      legs: end ? [[[108, 64], [116, 92], [126, 96]], [[104, 65], [110, 91], [120, 94]]] :
        [[[89, 99], [88, 119], [98, 124]], [[82, 97], [81, 117], [91, 122]]],
      arms: [[[94, 28], [90, 12]], [[76, 28], [79, 12]]]
    });
    if (end) d.arrow([[125, 104], [126, 84], [116, 67]]);
  }
});

function benchPress(d, end, variation) {
  const incline = variation !== "flat";
  const barbell = variation === "bar";
  const shoulder = incline ? [99, 63] : [99, 85];
  const hip = incline ? [66, 91] : [65, 88];
  const head = incline ? [111, 50] : [116, 85];
  const low = incline ? [90, 53] : [91, 70];
  const high = incline ? [102, 23] : [100, 37];
  const wrist = end ? high : low;
  const nearElbow = end ? [100, (shoulder[1] + high[1]) / 2] : [87, incline ? 77 : 96];
  const farElbow = end ? [94, nearElbow[1] - 1] : [84, nearElbow[1] - 3];

  d.rail([[59, 124], [59, 99], [113, 99], [113, 124]]);
  d.pad(incline ? [[50, 100], [68, 100], [119, 53]] : [[52, 97], [126, 97]]);
  if (barbell) d.rail([[128, 124], [128, 36], [120, 36]]);
  d.person({
    hip, shoulder, head, headAngle: -1.48,
    legs: [[[50, 93], [44, 119], [30, 124]], [[57, 95], [53, 119], [40, 122]]],
    arms: [[nearElbow, wrist], [farElbow, [wrist[0] - 6, wrist[1] - 3]]]
  });
  if (barbell) d.bar(wrist[0], wrist[1], 8, 24);
  else {
    d.dumbbell(wrist[0] - 9, wrist[1] - 5);
    d.dumbbell(...wrist);
  }
  if (end) d.arrow([[137, low[1] + 8], [137, high[1] + 5]]);
}

Object.assign(muscleRegions, {
  upperChest: {
    name: "Большие грудные, акцент на верхние (ключичные) пучки",
    front: "M64 52 Q56 50 46 52 Q40 57 39 61 Q52 60 64 59 Z"
  },
  hipFlexors: {
    name: "Сгибатели бедра, включая подвздошно-поясничную",
    front: "M56 104 Q59 108 64 115 L63 124 Q58 120 54 116 Z"
  }
});

for (const exercise of Object.values(catalog)) {
  if (exercise.muscles) muscleMaps[exercise.id] = exercise.muscles;
}

function posePair(exercise) {
  const poses = document.createElement("div");
  poses.className = "poses";
  const labels = exercise.phases ?? ["Исходное положение", "Конечное положение"];
  for (const [index, label] of labels.entries()) {
    const pose = document.createElement("figure");
    const canvas = document.createElement("canvas");
    canvas.width = 510;
    canvas.height = 408;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", exercise.name + " · " + label);
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    pose.append(canvas, caption);
    poses.append(pose);
    drawDiagram(canvas, exercise.id, index === 1);
  }
  return poses;
}
