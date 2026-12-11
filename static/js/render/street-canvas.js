const INK = "#FAFAFA";
const SECONDARY = "#A1A1AA";
const MUTED = "#71717A";
const AMBER = "#F59E0B";
const DANGER = "#D71921";
const HAIRLINE = "rgba(255,255,255,0.08)";

const STATE_VISUALS = Object.freeze({
  OK: { window: "rgba(250,250,250,0.055)", outline: "rgba(255,255,255,0.16)", mark: "", label: "dark window" },
  NEEDS_CHECK: { window: "rgba(250,250,250,0.34)", outline: "rgba(250,250,250,0.58)", mark: "!", label: "exclamation mark" },
  CONTACTED: { window: "rgba(245,158,11,0.72)", outline: "rgba(245,158,11,0.9)", mark: "c", label: "letter c" },
  VISIT_QUEUED: { window: "rgba(245,158,11,0.58)", outline: "rgba(245,158,11,0.88)", mark: "q", label: "letter q" },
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
    height = Math.max(180, Math.floor(rect.height));
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(lastFrame);
  }

  function compact() {
    return width < 560;
  }

  function pointFor(household) {
    const marginX = compact() ? 12 : 24;
    const topY = height * 0.29;
    const bottomY = height * 0.69;
    return {
      x: marginX + (household.x / 100) * (width - marginX * 2),
      y: household.side === 0 ? topY + (household.y - 25) * 0.24 : bottomY + (household.y - 72) * 0.2,
    };
  }

  function drawFrost(day) {
    const frostDay = Math.max(0, Math.min(14, Number(day) || 0));
    const intensity = frostDay / 10;
    const count = Math.floor((compact() ? 90 : 150) + frostDay * (compact() ? 13 : 20));
    context.save();
    for (let index = 0; index < count; index += 1) {
      const born = pseudoRandom(index * 17 + 5);
      if (born > intensity + 0.08) continue;
      const x = pseudoRandom(index * 31 + 11) * width;
      const y = pseudoRandom(index * 47 + 23) * height;
      const size = pseudoRandom(index * 13 + 7) > 0.84 ? 1.8 : 1.1;
      const alpha = 0.05 + Math.min(0.34, intensity * 0.28) + pseudoRandom(index * 3) * 0.04;
      context.fillStyle = `rgba(250,250,250,${alpha.toFixed(3)})`;
      context.fillRect(Math.round(x), Math.round(y), size, size);
    }
    context.restore();
  }

  function drawHouse(household, state) {
    const visual = STATE_VISUALS[state] || STATE_VISUALS.OK;
    const { x, y } = pointFor(household);
    const small = compact();
    const bodyW = small ? 13 : 18;
    const bodyH = small ? 10 : 14;
    const roofH = small ? 6 : 8;

    context.save();
    context.translate(x, y);
    context.lineWidth = household.highlighted ? 1.8 : 1;
    context.strokeStyle = household.highlighted ? AMBER : visual.outline;
    context.fillStyle = household.side === 0 ? "#151515" : "#111111";

    context.beginPath();
    context.moveTo(-bodyW / 2 - 2, -bodyH / 2);
    context.lineTo(0, -bodyH / 2 - roofH);
    context.lineTo(bodyW / 2 + 2, -bodyH / 2);
    context.closePath();
    context.fill();
    context.stroke();

    context.fillStyle = household.side === 0 ? "#101010" : "#0D0D0D";
    context.fillRect(-bodyW / 2, -bodyH / 2, bodyW, bodyH);
    context.strokeRect(-bodyW / 2, -bodyH / 2, bodyW, bodyH);

    const windowSize = small ? 4.5 : 6;
    if (household.highlighted || state === "VISITED" || state === "CONTACTED" || state === "STILL_UNVISITED") {
      context.shadowColor = household.highlighted ? AMBER : visual.window;
      context.shadowBlur = household.highlighted ? 13 : 8;
    }
    context.fillStyle = household.highlighted && state === "OK" ? "rgba(245,158,11,0.88)" : visual.window;
    context.fillRect(-windowSize / 2, -bodyH / 2 + 3.5, windowSize, windowSize);
    context.shadowBlur = 0;

    if (visual.mark) {
      context.font = `500 ${small ? 8 : 10}px "Geist Mono", monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.lineWidth = 3;
      context.strokeStyle = "#0A0A0A";
      context.strokeText(visual.mark, 0, -bodyH / 2 - roofH - 6);
      context.fillStyle = visual.outline;
      context.fillText(visual.mark, 0, -bodyH / 2 - roofH - 6);
    }

    if (household.highlighted) {
      context.strokeStyle = AMBER;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(0, -1, small ? 12 : 16, 0, Math.PI * 2);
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
        context.letterSpacing = "1px";
        context.lineWidth = 4;
        context.strokeStyle = "#0A0A0A";
        context.strokeText("MRS A", 0, bodyH + 11);
        context.fillStyle = AMBER;
        context.fillText("MRS A", 0, bodyH + 11);
      }
    }
    context.restore();
  }

  function draw(frame) {
    lastFrame = frame;
    if (!context || width === 0) return;
    context.fillStyle = "#0A0A0A";
    context.fillRect(0, 0, width, height);

    drawFrost(frame.day);

    context.strokeStyle = "rgba(255,255,255,0.07)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, height * 0.48);
    context.lineTo(width, height * 0.48);
    context.moveTo(0, height * 0.63);
    context.lineTo(width, height * 0.63);
    context.stroke();

    context.fillStyle = "rgba(250,250,250,0.9)";
    context.font = '500 11px "Geist Mono", monospace';
    context.textAlign = "left";
    context.fillText((frame.label || `Day ${frame.day}`).toUpperCase(), 12, 20);
    if (!compact()) {
      context.fillStyle = "rgba(161,161,170,0.78)";
      context.font = '400 10px "Geist Mono", monospace';
      context.fillText("DARK WINDOWS UNCHECKED · AMBER CHECKED · RED STILL UNVISITED", 12, height - 12);
    }

    const states = frame.states || {};
    for (const household of street.households) {
      drawHouse(household, states[household.id] || "OK");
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
