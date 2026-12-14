const INK = "#FAFAFA";
const SECONDARY = "#A1A1AA";
const MUTED = "#71717A";
const AMBER = "#F59E0B";
const DANGER = "#D71921";
const HAIRLINE = "rgba(255,255,255,0.08)";

const STATE_VISUALS = Object.freeze({
  OK: { window: "rgba(250,250,250,0.06)", outline: "rgba(255,255,255,0.19)", mark: "", label: "dark window" },
  NEEDS_CHECK: { window: "rgba(250,250,250,0.42)", outline: "rgba(250,250,250,0.68)", mark: "!", label: "exclamation mark" },
  CONTACTED: { window: "rgba(245,158,11,0.76)", outline: "rgba(245,158,11,0.95)", mark: "c", label: "letter c" },
  VISIT_QUEUED: { window: "rgba(245,158,11,0.58)", outline: "rgba(245,158,11,0.9)", mark: "q", label: "letter q" },
  VISITED: { window: AMBER, outline: "#FBBF24", mark: "✓", label: "tick" },
  STILL_UNVISITED: { window: DANGER, outline: DANGER, mark: "×", label: "cross" },
});

function pseudoRandom(seed) {
  let value = (seed + 0x6D2B79F5) | 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

export function createStreetRenderer(canvas, { street }) {
  const context = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let lastFrame = { states: {}, day: 0, label: "Day 0" };
  let resizeObserver = null;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    width = Math.max(240, Math.floor(rect.width));
    height = Math.max(170, Math.floor(rect.height));
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(lastFrame);
  }

  function compact() {
    return width < 560;
  }

  function margins() {
    return {
      x: compact() ? 9 : 20,
      top: compact() ? 22 : 28,
      bottom: compact() ? 15 : 20,
    };
  }

  function pointFor(household) {
    const margin = margins();
    const topY = height * (compact() ? 0.285 : 0.29);
    const bottomY = height * (compact() ? 0.715 : 0.71);
    return {
      x: margin.x + (household.x / 100) * (width - margin.x * 2),
      y: household.side === 0 ? topY + (household.y - 25) * 0.22 : bottomY + (household.y - 72) * 0.18,
    };
  }

  function houseSize() {
    const bodyW = compact()
      ? Math.max(12, Math.min(20, width * 0.032))
      : Math.max(11, Math.min(28, width * 0.024));
    return {
      bodyW,
      bodyH: bodyW * 0.72,
      roofH: bodyW * 0.44,
    };
  }

  function drawInstrumentFrame() {
    const margin = margins();
    context.fillStyle = "#080808";
    context.fillRect(0, 0, width, height);

    context.strokeStyle = "rgba(255,255,255,0.055)";
    context.lineWidth = 1;
    for (let x = margin.x; x <= width - margin.x + 1; x += (width - margin.x * 2) / 12) {
      context.beginPath();
      context.moveTo(Math.round(x) + 0.5, height - margin.bottom + 6);
      context.lineTo(Math.round(x) + 0.5, height - margin.bottom + 12);
      context.stroke();
    }

    const roadTop = height * 0.445;
    const roadBottom = height * 0.585;
    context.fillStyle = "#050505";
    context.fillRect(0, roadTop, width, roadBottom - roadTop);

    context.strokeStyle = "rgba(250,250,250,0.13)";
    context.beginPath();
    context.moveTo(0, roadTop + 0.5);
    context.lineTo(width, roadTop + 0.5);
    context.moveTo(0, roadBottom + 0.5);
    context.lineTo(width, roadBottom + 0.5);
    context.stroke();

    context.strokeStyle = "rgba(250,250,250,0.14)";
    context.setLineDash([compact() ? 8 : 14, compact() ? 12 : 18]);
    context.beginPath();
    context.moveTo(margin.x, (roadTop + roadBottom) / 2 + 0.5);
    context.lineTo(width - margin.x, (roadTop + roadBottom) / 2 + 0.5);
    context.stroke();
    context.setLineDash([]);
  }

  function drawAirFrost(day) {
    const frostDay = Math.max(0, Math.min(14, Number(day) || 0));
    const intensity = frostDay / 10;
    const count = Math.floor((compact() ? 80 : 150) + frostDay * (compact() ? 12 : 18));
    context.save();
    for (let index = 0; index < count; index += 1) {
      const born = pseudoRandom(index * 17 + 5);
      if (born > intensity + 0.05) continue;
      const x = pseudoRandom(index * 31 + 11) * width;
      const y = pseudoRandom(index * 47 + 23) * height;
      const size = pseudoRandom(index * 13 + 7) > 0.86 ? 1.8 : 1;
      const alpha = 0.04 + Math.min(0.32, intensity * 0.28) + pseudoRandom(index * 3) * 0.04;
      context.fillStyle = `rgba(250,250,250,${alpha.toFixed(3)})`;
      context.fillRect(Math.round(x), Math.round(y), size, size);
    }
    context.restore();
  }

  function drawHouse(household, state, index, day) {
    const visual = STATE_VISUALS[state] || STATE_VISUALS.OK;
    const { x, y } = pointFor(household);
    const { bodyW, bodyH, roofH } = houseSize();
    const small = compact();
    const frost = Math.max(0, Math.min(1, (Number(day) || 0) / 8));

    context.save();
    context.translate(x, y);

    context.fillStyle = household.side === 0 ? "#151515" : "#101010";
    context.strokeStyle = household.highlighted ? AMBER : visual.outline;
    context.lineWidth = household.highlighted ? 1.7 : 1;

    context.beginPath();
    context.moveTo(-bodyW / 2 - 2, -bodyH / 2);
    context.lineTo(0, -bodyH / 2 - roofH);
    context.lineTo(bodyW / 2 + 2, -bodyH / 2);
    context.closePath();
    context.fill();
    context.stroke();

    if (!small || bodyW > 12) {
      context.fillStyle = "#0A0A0A";
      context.fillRect(bodyW * 0.18, -bodyH / 2 - roofH - 2, Math.max(2, bodyW * 0.13), roofH * 0.45);
    }

    context.fillStyle = household.side === 0 ? "#101010" : "#0C0C0C";
    context.fillRect(-bodyW / 2, -bodyH / 2, bodyW, bodyH);
    context.strokeRect(-bodyW / 2, -bodyH / 2, bodyW, bodyH);

    const doorW = Math.max(2.2, bodyW * 0.16);
    context.fillStyle = "rgba(0,0,0,0.72)";
    context.fillRect(-bodyW * 0.34, bodyH * 0.05, doorW, bodyH * 0.45);

    const windowW = Math.max(3.8, bodyW * 0.27);
    const windowH = Math.max(3.8, bodyH * 0.34);
    const important = household.highlighted || state === "VISITED" || state === "CONTACTED" || state === "STILL_UNVISITED" || state === "VISIT_QUEUED";
    if (important) {
      context.shadowColor = household.highlighted && state === "OK" ? AMBER : visual.window;
      context.shadowBlur = household.highlighted ? 14 : 9;
    }
    context.fillStyle = household.highlighted && state === "OK" ? "rgba(245,158,11,0.88)" : visual.window;
    context.fillRect(bodyW * 0.08, -bodyH * 0.22, windowW, windowH);
    context.shadowBlur = 0;

    if (frost > 0.04) {
      context.strokeStyle = `rgba(250,250,250,${(0.2 + frost * 0.42).toFixed(3)})`;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(-bodyW / 2 - 1, -bodyH / 2 - 0.5);
      context.lineTo(0, -bodyH / 2 - roofH - 0.5);
      context.lineTo(bodyW / 2 + 1, -bodyH / 2 - 0.5);
      context.stroke();
      if (pseudoRandom(index * 91 + 13) < frost) {
        context.fillStyle = `rgba(250,250,250,${(0.13 + frost * 0.3).toFixed(3)})`;
        context.fillRect(-bodyW / 2, -bodyH / 2, bodyW, 1.2);
      }
    }

    if (visual.mark && bodyW > 12) {
      context.font = `500 ${small ? 8 : 10}px "Geist Mono", monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.lineWidth = 3;
      context.strokeStyle = "#080808";
      context.strokeText(visual.mark, 0, -bodyH / 2 - roofH - 7);
      context.fillStyle = visual.outline;
      context.fillText(visual.mark, 0, -bodyH / 2 - roofH - 7);
    }

    if (household.highlighted) {
      context.strokeStyle = AMBER;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(0, -1, small ? 12 : 17, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = AMBER;
      context.beginPath();
      context.moveTo(0, -bodyH / 2 - roofH - 17);
      context.lineTo(-4.5, -bodyH / 2 - roofH - 11);
      context.lineTo(4.5, -bodyH / 2 - roofH - 11);
      context.closePath();
      context.fill();
      if (!small) {
        context.font = '500 10px "Geist Mono", monospace';
        context.textAlign = "center";
        context.lineWidth = 4;
        context.strokeStyle = "#080808";
        context.strokeText("MRS A", 0, bodyH + 12);
        context.fillStyle = AMBER;
        context.fillText("MRS A", 0, bodyH + 12);
      }
    }
    context.restore();
  }

  function draw(frame) {
    lastFrame = frame;
    if (!context || width === 0) return;
    drawInstrumentFrame();
    drawAirFrost(frame.day);

    const states = frame.states || {};
    street.households.forEach((household, index) => {
      drawHouse(household, states[household.id] || "OK", index, frame.day);
    });

    context.fillStyle = "rgba(250,250,250,0.92)";
    context.font = '500 11px "Geist Mono", monospace';
    context.textAlign = "left";
    context.fillText((frame.label || `Day ${frame.day}`).toUpperCase(), 12, 19);
    if (!compact()) {
      context.fillStyle = "rgba(161,161,170,0.68)";
      context.font = '400 9px "Geist Mono", monospace';
      context.textAlign = "right";
      context.fillText("48 HOUSEHOLDS · TWO FOOTWAYS", width - 12, 19);
      context.textAlign = "left";
      context.fillText("DARK UNCHECKED · AMBER CHECKED · RED STILL UNVISITED", 12, height - 9);
    }
  }

  function render(frame) {
    draw(frame);
  }

  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener("resize", resize);
  }
  resize();

  return {
    render,
    resize,
    destroy() {
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener("resize", resize);
    },
  };
}

export { STATE_VISUALS };
