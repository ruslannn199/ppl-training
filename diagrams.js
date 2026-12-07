"use strict";

const diagramPalette = {
  outline: "#203729", skin: "#d8a47f", shade: "#a97459", shirt: "#6d9454",
  shorts: "#344b3b", shoe: "#e5e9d8", machine: "#879783", rail: "#536e58",
  plate: "#293d30", plateCenter: "#879d75", floor: "#cfd9c8", arrow: "#477632"
};

function painter(ctx, colors) {
  function line(points, color, width = 2) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function oval(x, y, rx, ry, fill, border = null, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (border) {
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = border;
      ctx.stroke();
    }
  }

  function polygon(points, color, border) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (border) {
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = border;
      ctx.stroke();
    }
  }

  function limb(from, to, startWidth, endWidth, fill) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [-dy / length, dx / length];
    polygon([
      [from[0] + nx * startWidth, from[1] + ny * startWidth],
      [to[0] + nx * endWidth, to[1] + ny * endWidth],
      [to[0] - nx * endWidth, to[1] - ny * endWidth],
      [from[0] - nx * startWidth, from[1] - ny * startWidth]
    ], fill, colors.outline);
  }

  function person({ hip, shoulder, head, legs = [], arms = [], face = 1, headAngle = 0 }) {
    function leg([knee, ankle, toe], far) {
      const pelvis = far ? [hip[0] - 4, hip[1] + 1] : hip;
      const skin = far ? colors.shade : colors.skin;
      limb(knee, ankle, 4.5, 2.8, skin);
      const hem = [pelvis[0] + .69 * (knee[0] - pelvis[0]), pelvis[1] + .69 * (knee[1] - pelvis[1])];
      limb(hem, knee, 5.1, 4.5, skin);
      limb(pelvis, hem, 8, 5.4, colors.shorts);
      if (toe) {
        const heelX = (toe[0] > ankle[0] ? ankle[0] - 3.5 : ankle[0] + 3.5);
        polygon([ankle, [heelX, ankle[1] + 4], [toe[0], toe[1]], [toe[0], toe[1] - 3]], colors.shoe, colors.outline);
      }
    }

    function arm([elbow, wrist], far) {
      const joint = far ? [shoulder[0] - 4, shoulder[1] + 1] : shoulder;
      const skin = far ? colors.shade : colors.skin;
      limb(joint, elbow, 4.7, 3.2, skin);
      oval(elbow[0], elbow[1], 3.1, 3.1, skin);
      limb(elbow, wrist, 3.3, 2.3, skin);
      oval(wrist[0], wrist[1], 3.2, 3.1, skin, colors.outline);
    }

    if (legs[1]) leg(legs[1], true);
    if (arms[1]) arm(arms[1], true);
    if (legs[0]) leg(legs[0], false);
    oval(hip[0], hip[1], 8.5, 7.3, colors.shorts, colors.outline);
    limb(head, shoulder, 3.8, 5, colors.skin);
    limb(hip, shoulder, 7.8, 10.1, colors.shirt);
    oval(shoulder[0], shoulder[1], 6.4, 6, colors.shirt);
    ctx.save();
    ctx.translate(...head);
    ctx.rotate(headAngle);
    ctx.translate(-head[0], -head[1]);
    oval(head[0], head[1], 7.5, 9.3, colors.skin, colors.outline, .15 * face);
    if (face) {
      polygon([[head[0] + 6 * face, head[1] - 2], [head[0] + 9 * face, head[1] + 1], [head[0] + 6 * face, head[1] + 3]], colors.skin);
      oval(head[0] + 4.3 * face, head[1] - 1.5, .82, .82, colors.outline);
    } else {
      oval(head[0] - 2.6, head[1] - 1.7, .8, .8, colors.outline);
      oval(head[0] + 2.6, head[1] - 1.7, .8, .8, colors.outline);
    }
    ctx.beginPath();
    ctx.ellipse(head[0] - face * .7, head[1] - 2, 7.5, 8, .17 * face, Math.PI, Math.PI * 2);
    ctx.fillStyle = colors.outline;
    ctx.fill();
    ctx.restore();
    if (arms[0]) arm(arms[0], false);
  }

  function rail(points) { line(points, colors.machine, 4); }
  function pad(points) { line(points, colors.rail, 7); }
  function cable(...points) { line(points, colors.rail, 1.4); }
  function roller(x, y) { oval(x, y, 4.8, 4.8, colors.rail, colors.outline); }
  function plate(x, y, size = 10) {
    oval(x + 2.5, y, size * .72, size, colors.rail, colors.outline);
    oval(x, y, size * .72, size, colors.plate, colors.outline);
    oval(x, y, Math.max(1.2, size * .24), Math.max(1.4, size * .28), colors.plateCenter, colors.outline);
  }
  function bar(x, y, size = 8, span = 19) {
    line([[x - span, y], [x + 5, y + 3]], colors.rail, 3.5);
    plate(x - span, y, size);
    plate(x + 4, y + 3, size);
  }
  function dumbbell(x, y) {
    line([[x - 5, y - 1], [x + 5, y + 1]], colors.rail, 3);
    plate(x - 5, y - 1, 3.7);
    plate(x + 5, y + 1, 3.7);
  }
  function arrow(points) {
    line(points, colors.arrow, 2.1);
    const [tip, tail] = [points.at(-1), points.at(-2)];
    const angle = Math.atan2(tip[1] - tail[1], tip[0] - tail[0]);
    const wings = [-.62, .62].map(offset => [
      tip[0] - 6 * Math.cos(angle + offset),
      tip[1] - 6 * Math.sin(angle + offset)
    ]);
    line([wings[0], tip, wings[1]], colors.arrow, 2.1);
  }

  line([[15, 127], [155, 127]], colors.floor, 1.2);
  return { line, oval, polygon, limb, person, rail, pad, cable, roller, bar, dumbbell, arrow };
}

const exerciseDiagrams = {
  pulldown(d, end) {
    d.rail([[119, 124], [119, 10], [87, 10]]);
    d.rail([[47, 125], [61, 125], [61, 101]]);
    d.pad([[50, 100], [83, 100]]);
    d.pad([[84, 87], [98, 87]]);
    d.cable([89, 11], [89, end ? 48 : 25]);
    d.person({
      hip: [69, 92], shoulder: [67, 63], head: [68, 49],
      legs: [[[97, 94], [98, 119], [109, 124]], [[90, 94], [91, 118], [102, 122]]],
      arms: end ? [[[67, 83], [88, 49]], [[74, 81], [97, 49]]] : [[[80, 46], [86, 26]], [[83, 45], [96, 25]]]
    });
    d.line([[78, end ? 48 : 25], [100, end ? 48 : 25]], diagramPalette.outline, 2.4);
    if (end) d.arrow([[107, 28], [107, 53]]);
  },

  supported(d, end) {
    d.rail([[57, 124], [72, 124], [77, 79], [107, 124], [125, 124]]);
    d.pad([[63, 90], [99, 50]]);
    d.person({
      hip: [62, 78], shoulder: [88, 51], head: [99, 39],
      legs: [[[51, 101], [39, 121], [49, 125]], [[45, 98], [31, 119], [42, 123]]],
      arms: end ? [[[65, 66], [87, 78]], [[61, 62], [83, 73]]] : [[[91, 75], [88, 98]], [[87, 73], [81, 93]]]
    });
    d.dumbbell(end ? 87 : 88, end ? 80 : 99);
    if (end) d.arrow([[106, 95], [104, 78], [96, 70]]);
  },

  around(d, end) {
    const hand = end ? [113, 62] : [66, 39];
    d.rail([[30, 125], [30, 18], [45, 18]]);
    d.roller(45, 18);
    d.cable([45, 18], hand);
    d.pad([[72, 125], [103, 125]]);
    d.person({
      hip: [102, 87], shoulder: [101, 58], head: [102, 42], face: 0,
      legs: [[[128, 89], [130, 120], [143, 125]], [[96, 120], [74, 120], [68, 124]]],
      arms: end ? [[[119, 81], hand], [[111, 73], [126, 87]]] : [[[84, 48], hand], [[111, 73], [126, 87]]]
    });
    if (end) d.arrow([[64, 54], [70, 70], [85, 82]]);
  },

  pendlay(d, end) {
    const hand = end ? [81, 70] : [109, 108];
    d.person({
      hip: [61, 58], shoulder: [104, 50], head: [119, 55],
      legs: [[[76, 86], [67, 120], [79, 125]], [[68, 88], [60, 120], [71, 123]]],
      arms: end ? [[[75, 58], hand], [[73, 52], [79, 65]]] : [[[109, 78], hand], [[102, 77], [103, 106]]]
    });
    d.bar(hand[0], hand[1], 13, 16);
    if (end) d.arrow([[112, 109], [101, 92], [92, 81]]);
  },

  squat(d, end) {
    const shoulder = end ? [86, 57] : [84, 43];
    d.person({
      hip: end ? [58, 91] : [82, 77], shoulder, head: end ? [98, 43] : [86, 28],
      legs: end ? [[[102, 96], [88, 120], [105, 124]], [[93, 94], [78, 118], [94, 122]]] :
        [[[85, 100], [82, 120], [96, 125]], [[75, 100], [73, 119], [85, 123]]],
      arms: end ? [[[98, 77], [80, 55]], [[85, 78], [63, 55]]] :
        [[[92, 67], [80, 42]], [[75, 66], [62, 42]]]
    });
    d.bar(shoulder[0] - 2, shoulder[1] - 4, 11, 25);
    if (end) d.arrow([[126, 48], [126, 82]]);
  },

  morning(d, end) {
    const shoulder = end ? [107, 62] : [84, 43];
    d.person({
      hip: end ? [65, 78] : [82, 77], shoulder, head: end ? [124, 62] : [86, 28],
      legs: [[[83, 99], [80, 120], [93, 125]], [[75, 98], [73, 119], [84, 123]]],
      arms: end ? [[[112, 83], [104, 58]], [[94, 79], [87, 58]]] :
        [[[92, 67], [80, 40]], [[75, 66], [62, 40]]]
    });
    d.bar(shoulder[0] - 4, shoulder[1] - 5, 5.5, 20);
    if (end) d.arrow([[119, 29], [136, 40], [142, 59]]);
  },

  curl(d, end) {
    const hand = end ? [83, 58] : [57, 96];
    d.rail([[31, 125], [31, 43]]);
    d.roller(31, 114);
    d.cable([31, 114], hand);
    d.person({
      hip: [80, 78], shoulder: [80, 48], head: [81, 32],
      legs: [[[87, 98], [91, 120], [103, 125]], [[73, 100], [69, 120], [82, 124]]],
      arms: [[[68, 72], hand], [[87, 69], [91, 87]]]
    });
    if (end) d.arrow([[56, 88], [59, 71], [69, 60]]);
  },

  extension(d, end) {
    const ankle = end ? [130, 88] : [103, 115];
    d.rail([[45, 125], [71, 125], [75, 99], [112, 125], [135, 125]]);
    d.pad([[53, 98], [101, 98]]);
    d.pad([[53, 97], [44, 64]]);
    d.rail([[101, 94], [ankle[0] + 4, ankle[1]]]);
    d.person({
      hip: [62, 91], shoulder: [52, 65], head: [54, 49],
      legs: [[[100, 91], ankle, end ? [144, 84] : [116, 121]], [[93, 94], [ankle[0] - 6, ankle[1] + 2], [ankle[0] + 4, ankle[1] + 6]]],
      arms: [[[69, 83], [84, 92]]]
    });
    d.roller(ankle[0] + 4, ankle[1]);
    if (end) d.arrow([[119, 115], [131, 109], [139, 98]]);
  },

  legcurl(d, end) {
    const ankle = end ? [82, 119] : [132, 87];
    d.rail([[45, 125], [68, 125], [72, 99], [111, 125], [133, 125]]);
    d.pad([[52, 98], [101, 98]]);
    d.pad([[52, 96], [44, 64]]);
    d.rail([[101, 94], [ankle[0], ankle[1] + 3]]);
    d.person({
      hip: [62, 91], shoulder: [52, 65], head: [54, 49],
      legs: [[[100, 91], ankle, end ? [97, 123] : [142, 82]], [[95, 94], [ankle[0] - 5, ankle[1] + 1], [ankle[0] + 4, ankle[1] + 5]]],
      arms: [[[66, 83], [86, 88]]]
    });
    d.pad([[82, 84], [99, 84]]);
    d.roller(ankle[0], ankle[1] + 4);
    if (end) d.arrow([[132, 98], [123, 111], [108, 116]]);
  },

  calves(d, end) {
    const toe = end ? [134, 83] : [129, 87];
    const ankle = end ? [119, 94] : [116, 87];
    d.rail([[28, 124], [143, 124], [148, 48]]);
    d.rail([[91, 118], [146, 77]]);
    d.pad([[44, 93], [66, 104], [85, 104]]);
    d.pad([[44, 93], [32, 63]]);
    d.pad([[toe[0] + 7, toe[1] + 14], [toe[0] - 3, toe[1] - 16]]);
    d.person({
      hip: [60, 96], shoulder: [43, 74], head: [40, 58],
      legs: [[[86, 84], ankle, toe], [[82, 88], [ankle[0] - 4, ankle[1] + 3], [toe[0] - 3, toe[1] + 2]]],
      arms: [[[59, 89], [73, 103]]]
    });
    if (end) d.arrow([[118, 69], [130, 62], [142, 57]]);
  },

  rdl(d, end) {
    const hand = end ? [92, 105] : [95, 82];
    d.person({
      hip: end ? [58, 69] : [81, 76], shoulder: end ? [100, 64] : [82, 45], head: end ? [114, 68] : [84, 29],
      legs: [[[83, 95], [82, 120], [99, 125]], [[75, 94], [73, 118], [88, 123]]],
      arms: end ? [[[97, 83], hand], [[92, 83], [86, 103]]] :
        [[[88, 63], hand], [[81, 62], [88, 82]]]
    });
    d.bar(hand[0], hand[1], 9, 15);
    if (end) d.arrow([[121, 82], [121, 107]]);
  },

  bench(d, end) {
    const hand = end ? [100, 41] : [105, 75];
    d.rail([[124, 125], [124, 38], [119, 38]]);
    d.rail([[76, 125], [76, 100], [113, 100], [113, 125]]);
    d.pad([[51, 99], [122, 99]]);
    d.person({
      hip: [60, 90], shoulder: [98, 88], head: [114, 88], face: -1,
      legs: [[[45, 96], [42, 120], [29, 125]], [[52, 94], [52, 118], [39, 123]]],
      arms: end ? [[[100, 65], hand], [[96, 64], [96, 42]]] :
        [[[100, 107], hand], [[111, 97], [110, 75]]]
    });
    d.bar(hand[0], hand[1], 9, 24);
    if (end) d.arrow([[139, 77], [139, 47]]);
  },

  fly(d, end) {
    const right = end ? [89, 68] : [139, 68];
    const left = end ? [81, 68] : [31, 68];
    d.rail([[18, 123], [18, 42]]);
    d.rail([[152, 123], [152, 42]]);
    d.roller(18, 62);
    d.roller(152, 62);
    d.cable([152, 62], right);
    d.cable([18, 62], left);
    d.rail([[71, 123], [98, 123], [98, 97]]);
    d.pad([[64, 97], [106, 97]]);
    d.person({
      hip: [85, 91], shoulder: [85, 64], head: [85, 46], face: 0,
      legs: [[[99, 102], [106, 120], [114, 125]], [[72, 102], [63, 120], [55, 125]]],
      arms: end ? [[[106, 72], right], [[64, 72], left]] :
        [[[112, 70], right], [[56, 70], left]]
    });
    if (end) {
      d.arrow([[43, 49], [65, 52]]);
      d.arrow([[127, 49], [105, 52]]);
    }
  },

  lateral(d, end) {
    const hand = end ? [88, 36] : [87, 89];
    d.rail([[56, 124], [56, 77], [104, 124], [124, 124]]);
    d.pad([[47, 57], [101, 100], [113, 101]]);
    d.person({
      hip: [90, 82], shoulder: [58, 56], head: [46, 45], face: -1,
      legs: [[[114, 91], [132, 116], [145, 118]], [[111, 96], [125, 116], [139, 122]]],
      arms: end ? [[[72, 45], hand], [[63, 74], [83, 80]]] :
        [[[72, 75], hand], [[62, 71], [80, 78]]]
    });
    d.dumbbell(...hand);
    if (end) d.arrow([[109, 79], [108, 63], [101, 48]]);
  },

  triceps(d, end) {
    const wrist = end ? [124, 21] : [66, 44];
    d.rail([[29, 124], [29, 48]]);
    d.roller(29, 59);
    d.cable([29, 59], wrist);
    d.person({
      hip: [81, 81], shoulder: [93, 55], head: [102, 39],
      legs: [[[103, 96], [111, 120], [124, 125]], [[65, 100], [57, 120], [69, 124]]],
      arms: end ? [[[110, 34], wrist], [[105, 35], [119, 22]]] :
        [[[95, 28], wrist], [[91, 28], [63, 47]]]
    });
    if (end) d.arrow([[88, 14], [114, 12]]);
  },

  cablecrunch(d, end) {
    const hands = end ? [66, 83] : [77, 41];
    d.rail([[27, 124], [27, 21], [40, 21]]);
    d.roller(40, 21);
    d.cable([40, 21], [hands[0] - 8, hands[1] - 7], hands);
    d.pad([[64, 124], [122, 124]]);
    d.person({
      hip: [95, 92], shoulder: end ? [70, 79] : [87, 60],
      head: end ? [57, 84] : [80, 46], face: -1, headAngle: end ? -.62 : 0,
      legs: [[[77, 118], [117, 119], [129, 124]], [[72, 118], [109, 120], [121, 124]]],
      arms: end ? [[[73, 101], hands], [[61, 99], [60, 83]]] :
        [[[68, 61], hands], [[62, 60], [72, 40]]]
    });
    if (end) d.arrow([[95, 54], [82, 61], [75, 70]]);
  },

  cablerotation(d, end) {
    const hands = end ? [133, 63] : [49, 63];
    d.rail([[27, 124], [27, 35]]);
    d.roller(27, 61);
    d.cable([27, 61], hands);
    d.person({
      hip: [88, 88], shoulder: end ? [95, 60] : [86, 60],
      head: end ? [97, 44] : [83, 44], face: end ? 1 : -1,
      legs: [[[105, 104], [113, 120], [122, 124]], [[75, 104], [70, 120], [59, 124]]],
      arms: end ? [[[113, 69], hands], [[111, 63], [129, 61]]] :
        [[[66, 69], hands], [[60, 63], [50, 61]]]
    });
    if (end) d.arrow([[53, 78], [70, 92], [101, 95], [124, 81]]);
  },

  pallof(d, end) {
    const hands = end ? [114, 81] : [95, 66];
    d.rail([[27, 124], [27, 27]]);
    d.roller(27, 52);
    d.cable([27, 52], hands);
    d.person({
      hip: [84, 87], shoulder: [85, 60], head: [87, 44],
      legs: [[[99, 103], [103, 120], [114, 125]], [[76, 104], [70, 119], [81, 123]]],
      arms: end ? [[[101, 71], hands], [[101, 65], [114, 76]]] :
        [[[78, 80], hands], [[82, 76], [94, 62]]]
    });
    if (end) d.arrow([[112, 62], [127, 74]]);
  },

  neckflexion(d, end) { neckDiagram(d, end, false); },
  neckextension(d, end) { neckDiagram(d, end, true); },
  wristcurl(d, end) { wristDiagram(d, end, false); },
  wristextend(d, end) { wristDiagram(d, end, true); }
};

function neckDiagram(d, end, faceDown) {
  const head = faceDown ? (end ? [132, 79] : [130, 89]) : (end ? [126, 67] : [132, 79]);
  const headAngle = faceDown ? (end ? 1.57 : 2.12) : (end ? -2.13 : -1.57);
  const diskAngle = faceDown ? (end ? 0 : .55) : (end ? -.54 : 0);
  const diskX = head[0] + Math.sin(diskAngle) * 11;
  const diskY = head[1] - Math.cos(diskAngle) * 11;
  const hands = [diskX - Math.cos(diskAngle) * 7, diskY - Math.sin(diskAngle) * 7];
  d.rail([[31, 124], [44, 124], [44, 91], [104, 91], [104, 124], [115, 124]]);
  d.pad([[26, 89], [113, 89]]);
  d.person({
    hip: [66, 79], shoulder: [112, 79], head, headAngle,
    legs: faceDown ? [[[44, 79], [20, 79], [17, 86]], [[43, 76], [23, 76], [20, 83]]] :
      [[[45, 70], [23, 83], [17, 86]], [[46, 74], [26, 84], [21, 86]]],
    arms: [[[101, 57], hands], [[104, 52], [diskX - 1, diskY - 2]]]
  });
  d.oval(diskX, diskY + 1.6, 9.3, 2.4, diagramPalette.shoe, diagramPalette.outline, diskAngle);
  d.oval(diskX, diskY - 1, 10.2, 2.8, diagramPalette.plate, diagramPalette.outline, diskAngle);
  d.oval(hands[0], hands[1], 2.6, 2.4, diagramPalette.skin, diagramPalette.outline);
  if (end) d.arrow(faceDown ? [[149, 103], [153, 87], [151, 74]] : [[150, 88], [148, 72], [139, 63]]);
}

function wristDiagram(d, end, backOfHandUp) {
  const grip = end ? [120, 68] : [119, 99];
  d.rail([[61, 123], [61, 97], [101, 97], [101, 123]]);
  d.pad([[38, 95], [101, 95]]);
  d.limb([43, 83], [101, 86], 8, 4.4, diagramPalette.skin);
  d.limb([101, 86], grip, 4, 3.6, diagramPalette.skin);
  d.oval(grip[0] - 3, grip[1] + (backOfHandUp ? -2 : 2), 5, 3.7, diagramPalette.skin, diagramPalette.outline, end ? -.7 : .68);
  d.dumbbell(grip[0], grip[1]);
  if (end) d.arrow([[137, 97], [141, 86], [137, 74]]);
}

function drawDiagram(canvas, exercise, end) {
  const ctx = canvas.getContext("2d");
  ctx.scale(canvas.width / 170, canvas.height / 136);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  exerciseDiagrams[exercise](painter(ctx, diagramPalette), end);
}

function drawHero(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.translate(320, 365);
  ctx.scale(5.15, 5.15);
  ctx.translate(-82, -78);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const colors = {
    ...diagramPalette,
    outline: "#14251b", shirt: "#b9e36c", shorts: "#4b6c4a", skin: "#efbc93",
    shade: "#ad775b", shoe: "#e5f2c5", rail: "#75966b", plate: "#314f37",
    plateCenter: "#b1d58a", floor: "#9fc48370", arrow: "#daf995"
  };
  exerciseDiagrams.squat(painter(ctx, colors), true);
}
