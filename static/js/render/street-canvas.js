const STATE_VISUALS = Object.freeze({
  OK: { window: "#6f9ec7", outline: "#315372", mark: "", label: "cool blue window" },
  NEEDS_CHECK: { window: "#b8d9ef", outline: "#d7edf8", mark: "!", label: "exclamation mark" },
  CONTACTED: { window: "#82cfc4", outline: "#59aa9e", mark: "c", label: "letter c" },
  VISIT_QUEUED: { window: "#e5b95e", outline: "#f1cf7c", mark: "q", label: "letter q" },
  VISITED: { window: "#ffd36f", outline: "#ffe0a0", mark: "✓", label: "tick" },
  STILL_UNVISITED: { window: "#d77969", outline: "#ff9b86", mark: "×", label: "cross" },
});

export function createStreetRenderer(canvas, { street }) {
  const context = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let lastFrame = { states: {}, day: 0, label: "Day 0" };
  let resizeObserver = null;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    width = Math.max(280, Math.floor(rect.width));
    height = Math.max(220, Math.floor(rect.height));
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(lastFrame);
  }

  function pointFor(household) {
    const marginX = width < 420 ? 13 : 22;
    const topY = height * 0.27;
    const bottomY = height * 0.68;
    return {
      x: marginX + (household.x / 100) * (width - marginX * 2),
      y: household.side === 0 ? topY + (household.y - 25) * 0.25 : bottomY + (household.y - 72) * 0.22,
    };
  }

  function drawHouse(household, state) {
    const visual = STATE_VISUALS[state] || STATE_VISUALS.OK;
    const { x, y } = pointFor(household);
    const small = width < 430;
    const bodyW = small ? 10 : 15;
    const bodyH = small ? 9 : 12;
    const roofH = small ? 5 : 7;

    context.save();
    context.translate(x, y);
    context.lineWidth = household.highlighted ? 2.5 : 1;
    context.strokeStyle = household.highlighted ? "#ffd36f" : visual.outline;
    context.fillStyle = household.side === 0 ? "#233c51" : "#1d3348";

    context.beginPath();
    context.moveTo(-bodyW / 2 - 1, -bodyH / 2);
    context.lineTo(0, -bodyH / 2 - roofH);
    context.lineTo(bodyW / 2 + 1, -bodyH / 2);
    context.closePath();
    context.fill();
    context.stroke();

    context.fillStyle = "#172b3f";
    context.fillRect(-bodyW / 2, -bodyH / 2, bodyW, bodyH);
    context.strokeRect(-bodyW / 2, -bodyH / 2, bodyW, bodyH);

    context.fillStyle = visual.window;
    const windowSize = small ? 4 : 5;
    context.fillRect(-windowSize / 2, -bodyH / 2 + 3, windowSize, windowSize);

    if (visual.mark) {
      context.font = small ? "8px system-ui" : "10px system-ui";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.lineWidth = 3;
      context.strokeStyle = "#071522";
      context.strokeText(visual.mark, 0, -bodyH / 2 - roofH - 6);
      context.fillStyle = visual.outline;
      context.fillText(visual.mark, 0, -bodyH / 2 - roofH - 6);
    }

    if (household.highlighted) {
      context.strokeStyle = "#ffd36f";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, small ? 11 : 15, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(0, -bodyH / 2 - roofH - 18);
      context.lineTo(-5, -bodyH / 2 - roofH - 11);
      context.lineTo(5, -bodyH / 2 - roofH - 11);
      context.closePath();
      context.fillStyle = "#ffd36f";
      context.fill();
      if (!small) {
        context.font = "700 11px system-ui";
        context.textAlign = "center";
        context.lineWidth = 4;
        context.strokeStyle = "#071522";
        context.strokeText("Mrs A", 0, bodyH + 10);
        context.fillStyle = "#ffe8ad";
        context.fillText("Mrs A", 0, bodyH + 10);
      }
    }
    context.restore();
  }

  function draw(frame) {
    lastFrame = frame;
    if (!context || width === 0) return;
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#071522");
    sky.addColorStop(0.62, "#10283c");
    sky.addColorStop(1, "#16202b");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    context.fillStyle = "rgba(190, 215, 232, 0.08)";
    for (let index = 0; index < 24; index += 1) {
      const x = (index * 67) % width;
      const y = (index * 31) % Math.max(1, height * 0.42);
      context.fillRect(x, y, 1.4, 1.4);
    }

    context.fillStyle = "#101820";
    context.fillRect(0, height * 0.47, width, height * 0.18);
    context.strokeStyle = "rgba(232,238,242,0.28)";
    context.setLineDash([8, 9]);
    context.beginPath();
    context.moveTo(0, height * 0.56);
    context.lineTo(width, height * 0.56);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = "rgba(232,238,242,0.92)";
    context.font = "600 12px system-ui";
    context.textAlign = "left";
    context.fillText(frame.label || `Day ${frame.day}`, 12, 20);
    context.font = "11px system-ui";
    context.fillStyle = "rgba(232,238,242,0.68)";
    const footer = width < 430
      ? "Blue unchecked · warm visited · symbols repeat state"
      : "Cool windows are unchecked; warm windows are visited. Symbols repeat the state.";
    context.fillText(footer, 12, height - 10);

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
