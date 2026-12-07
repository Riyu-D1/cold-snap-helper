/* Cold Snap Helper — frontend. Plain JS, no build step, no framework. */

const form = document.getElementById("lookup");
const input = document.getElementById("postcode");
const resultEl = document.getElementById("result");
const errorEl = document.getElementById("error");

const LEVEL_WORD = {
  LOW: "Low risk",
  MODERATE: "Moderate risk",
  HIGH: "High risk",
  SEVERE: "Severe risk",
};

function profileParams() {
  const p = new URLSearchParams();
  if (document.getElementById("opt-car").checked) p.set("car", "1");
  if (document.getElementById("opt-vulnerable").checked) p.set("vulnerable", "1");
  if (document.getElementById("opt-pipes").checked) p.set("outdoor_pipes", "1");
  return p;
}

function weekday(isoDate) {
  return new Date(isoDate + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short" });
}

function shortDate(isoDate) {
  return new Date(isoDate + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function storageKey(postcode) {
  return "csh-done-" + postcode.replace(/\s/g, "");
}

function renderChecklist(items, postcode) {
  const key = storageKey(postcode);
  let done = {};
  try { done = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) { done = {}; }
  const list = document.getElementById("checklist");
  list.innerHTML = "";
  items.forEach((entry, i) => {
    const li = document.createElement("li");
    if (done[i]) li.classList.add("done");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!done[i];
    box.setAttribute("aria-label", entry.item);
    box.addEventListener("change", () => {
      done[i] = box.checked;
      localStorage.setItem(key, JSON.stringify(done));
      li.classList.toggle("done", box.checked);
    });
    const text = document.createElement("div");
    const title = document.createElement("div");
    title.className = "item";
    title.textContent = entry.item;
    const detail = document.createElement("div");
    detail.className = "detail";
    detail.textContent = entry.detail;
    text.appendChild(title);
    text.appendChild(detail);
    li.appendChild(box);
    li.appendChild(text);
    list.appendChild(li);
  });
}

function render(data) {
  document.getElementById("place-name").textContent = data.place;
  document.getElementById("postcode-out").textContent = data.postcode;
  const badge = document.getElementById("level-badge");
  badge.textContent = LEVEL_WORD[data.level];
  badge.className = "badge " + data.level;
  document.getElementById("summary").textContent = data.summary;

  const ORDER = { LOW: 0, MODERATE: 1, HIGH: 2, SEVERE: 3 };
  const worst = data.days.reduce((a, b) => (ORDER[b.level] > ORDER[a.level] ? b : a), data.days[0]);
  document.getElementById("worst-day").textContent =
    worst.level === "LOW"
      ? "No day in the next week needs special preparation."
      : `Worst day: ${weekday(worst.date)} ${shortDate(worst.date)} — ${worst.factors.join("; ").toLowerCase()}.`;

  const strip = document.getElementById("day-strip");
  strip.innerHTML = "";
  data.days.forEach((d) => {
    const card = document.createElement("div");
    card.className = "day";
    const date = document.createElement("div");
    date.className = "d-date";
    date.textContent = `${weekday(d.date)} ${shortDate(d.date)}`;
    const lvl = document.createElement("div");
    lvl.className = "d-level " + d.level;
    lvl.textContent = LEVEL_WORD[d.level];
    const ul = document.createElement("ul");
    d.factors.forEach((f) => {
      const li = document.createElement("li");
      li.textContent = f;
      ul.appendChild(li);
    });
    card.appendChild(date);
    card.appendChild(lvl);
    card.appendChild(ul);
    strip.appendChild(card);
  });

  renderChecklist(data.checklist, data.postcode);
  document.getElementById("sources").textContent = "Sources: " + data.sources.join(" · ");

  // Printable plan sheet
  document.getElementById("pp-postcode").textContent = data.postcode;
  document.getElementById("pp-place").textContent = data.place;
  document.getElementById("pp-level").textContent = LEVEL_WORD[data.level];
  document.getElementById("pp-summary").textContent = data.summary;
  const ppList = document.getElementById("pp-checklist");
  ppList.innerHTML = "";
  data.checklist.forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = `${entry.item} — ${entry.detail}`;
    ppList.appendChild(li);
  });

  resultEl.hidden = false;
  errorEl.hidden = true;
  resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function check(postcode) {
  const params = profileParams();
  params.set("postcode", postcode);
  errorEl.hidden = true;
  try {
    const resp = await fetch("/api/risk?" + params.toString());
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Something went wrong.");
    render(data);
  } catch (err) {
    errorEl.textContent = err.message || "Could not check that postcode. Check your connection and try again.";
    errorEl.hidden = false;
    resultEl.hidden = true;
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (input.value.trim()) check(input.value);
});

document.querySelectorAll(".examples button").forEach((btn) => {
  btn.addEventListener("click", () => {
    input.value = btn.dataset.pc;
    check(btn.dataset.pc);
  });
});

document.getElementById("print-plan").addEventListener("click", () => {
  document.getElementById("print-plan-sheet").hidden = false;
  window.print();
  document.getElementById("print-plan-sheet").hidden = true;
});

document.getElementById("sample-btn").addEventListener("click", async () => {
  errorEl.hidden = true;
  try {
    const resp = await fetch("/api/sample?" + profileParams().toString());
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Something went wrong.");
    render(data);
  } catch (err) {
    errorEl.textContent = "Could not load the sample. Check your connection and try again.";
    errorEl.hidden = false;
  }
});
