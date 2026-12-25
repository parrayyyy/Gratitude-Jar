"use strict";

const COLORS = ["yellow", "blue", "pink", "sage"];
const PIECE = 100;                      // size of one slip image in the jar (px)
const MAX_SLIPS = 64;                   // slips visible when the jar is full
const FIRST_SLIPS = 12;                 // the first 12 notes each add their own slip
const foldImage = (color, i) => `/static/img/fold-${color}-${(i % 3) + 1}.png`;
const $ = (id) => document.getElementById(id);
const noteImage = (color) => `/static/img/note-${color}.png`;

let state = { notes: [], days: 365 };
let slots = [];
let color = "yellow";

/* ---------- 1. Fit the 1366x768 design to any window ---------- */
function fitStage() {
  const scale = Math.min(innerWidth / 1366, innerHeight / 768);
  $("stage").style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener("resize", fitStage);
fitStage();

/* ---------- 2. Where each note sits inside the jar ---------- */
// Inside outline of your jar, in design pixels.
const JAR = [[915,285],[1141,285],[1180,345],[1183,600],[1180,672],[1140,704],
             [1080,718],[978,718],[915,703],[877,672],[874,600],[875,345]];

function insideJar(x, y) {              // ray-casting point-in-polygon test
  let inside = false;
  for (let i = 0, j = JAR.length - 1; i < JAR.length; j = i++) {
    const [xi, yi] = JAR[i], [xj, yj] = JAR[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Fixed pseudo-random numbers, so the pile looks the same after every reload.
const noise = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

// Build exactly `count` positions, ordered bottom -> top.
function buildSlots(count) {
  let result = [];
  for (let gap = 90; gap > 20; gap -= 0.5) {
    result = [];
    for (let y = 684, row = 0; y >= 308; y -= gap * 0.62, row++) {
      const line = [];
      for (let x = 912 + (row % 2) * gap / 3; x <= 1150; x += gap) {
        if (insideJar(x - 24, y) && insideJar(x + 24, y)) {
          const n = row * 31 + line.length;             // small random nudge
          line.push({ x: x + noise(n + 3) * 14 - 7, y: y + noise(n + 7) * 12 - 6 });
        }
      }
      line.sort((a, b) => noise(a.x) - noise(b.x));     // scatter within a row
      result.push(...line);
    }
    if (result.length >= count) break;
  }
  return result.slice(0, count);
}

// How many slips to DRAW for n saved notes (not one per note).
function slipsFor(n) {
  if (n <= FIRST_SLIPS) return n;
  const share = (n - FIRST_SLIPS) / (state.days - FIRST_SLIPS);
  return Math.min(MAX_SLIPS, FIRST_SLIPS + Math.ceil(share * (MAX_SLIPS - FIRST_SLIPS)));
}

// Slip k takes the colour of the note that first made it appear.
function noteForSlip(k) {
  let n = k + 1;
  while (slipsFor(n) <= k) n++;
  return state.notes[n - 1];
}

function makePiece(_, index) {
  const note = noteForSlip(index);
  const img = document.createElement("img");
  img.src = foldImage(note.color, index);
  img.alt = "";
  img.style.left = `${slots[index].x - PIECE / 2}px`;
  img.style.top = `${slots[index].y - PIECE / 2}px`;
  img.style.transform = `rotate(${Math.round(noise(index + 1) * 100 - 50)}deg)`;
  return img;
}

function render() {
  $("pile").replaceChildren(...Array.from({ length: slipsFor(state.notes.length) }, makePiece));
  const n = state.notes.length;
  $("counter").textContent = n >= state.days
    ? "Your jar is full! 🎉"
    : `${n} / ${state.days} notes · click the jar to read`;
}

/* ---------- 3. Talking to the backend ---------- */
async function api(url, options = {}) {
  const response = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || "Something went wrong. Check the terminal.");
  return body;
}

async function load() {
  try {
    state = await api("/api/notes");
    slots = buildSlots(MAX_SLIPS);
    render();
  } catch (e) {
    toast(e.message);
  }
}

function toast(message) {
  $("toast").textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($("toast").textContent = ""), 3500);
}

/* ---------- 4. The sticky note pop-up ---------- */
function chooseColor(value) {
  color = value;
  $("sticky").dataset.color = value;
  for (const b of $("swatches").children) b.setAttribute("aria-checked", b.dataset.value === value);
}

for (const value of COLORS) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.value = value;
  b.setAttribute("role", "radio");
  b.setAttribute("aria-label", `${value} note`);
  b.style.backgroundImage = `url(${noteImage(value)})`;
  b.onclick = () => chooseColor(value);
  $("swatches").append(b);
}
chooseColor(color);

// Test mode: first free day of the year. Real mode: today.
function defaultDate() {
  const used = new Set(state.notes.map((n) => n.date));
  if (!state.demo) return state.today;
  if (state.today.startsWith(String(state.year)) && !used.has(state.today)) return state.today;
  for (let i = 0; i < state.days; i++) {
    const day = new Date(Date.UTC(state.year, 0, 1 + i)).toISOString().slice(0, 10);
    if (!used.has(day)) return day;
  }
  return `${state.year}-12-31`;
}

$("addBtn").onclick = () => {
  if (!state.year) return toast("The jar has not loaded. Is MySQL running?");
  if (!state.demo && state.today < `${state.year}-01-01`) {
    return toast(`Your jar opens on 1 January ${state.year}.`);
  }
  if (state.notes.length >= state.days) return toast("Your jar is full!");
  const input = $("noteDate");
  input.min = `${state.year}-01-01`;
  input.max = state.demo || state.today > `${state.year}-12-31` ? `${state.year}-12-31` : state.today;
  input.value = defaultDate();
  $("formError").textContent = "";
  $("writeDialog").showModal();
  $("noteText").focus();
};

$("noteText").oninput = (e) => {
  $("chars").textContent = `${e.target.value.length} / ${e.target.maxLength}`;
};

/* ---------- 5. "Put in Jar" ---------- */
$("noteForm").onsubmit = async (event) => {
  event.preventDefault();
  $("putBtn").disabled = true;          // stops double-click duplicates
  try {
    // Save FIRST, animate second: a note only drops in if the database has it.
    const note = await api("/api/notes", {
      method: "POST",
      body: JSON.stringify({ text: $("noteText").value, color, date: $("noteDate").value }),
    });
    const from = $("sticky").getBoundingClientRect();
    $("writeDialog").close();
    $("noteForm").reset();
    $("chars").textContent = `0 / ${$("noteText").maxLength}`;
    await flyIntoJar(note, from);
    state.notes.push(note);
    render();
    toast("Safely in your jar ✨");
  } catch (e) {
    $("formError").textContent = e.message;
  } finally {
    $("putBtn").disabled = false;
  }
};

// The note shrinks, flies to the mouth of the jar, then drops to its place.
async function flyIntoJar(note, from) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = $("stage").getBoundingClientRect();
  const scale = box.width / 1366;
  const startX = (from.left + from.width / 2 - box.left) / scale;
  const startY = (from.top + from.height / 2 - box.top) / scale;
  // New slip's spot, or (if no new slip is due) the top of the pile.
  const target = slots[slipsFor(state.notes.length + 1) - 1];

  const flyer = document.createElement("img");
  flyer.src = foldImage(note.color, slipsFor(state.notes.length + 1) - 1);
  flyer.style.cssText = `position:absolute;width:${PIECE}px;height:${PIECE}px;left:0;top:0`;
  $("pile").append(flyer);

  const at = (x, y, s, r) =>
    `translate(${x - PIECE / 2}px, ${y - PIECE / 2}px) scale(${s}) rotate(${r}deg)`;
  await flyer.animate([
    { transform: at(startX, startY, from.width / scale / PIECE, 0) },
    { transform: at(1028, 100, 1.4, 200), offset: 0.55 },
    { transform: at(1028, 185, 1, 320), offset: 0.7 },
    { transform: at(target.x, target.y, 1, 360) },
  ], { duration: 1500, easing: "ease-in-out", fill: "forwards" }).finished;
  flyer.remove();
}

/* ---------- 6. Click the jar to read ---------- */
function showNotes() {
  const list = $("noteList");
  list.replaceChildren();
  if (!state.notes.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "Your jar is empty. Add your first note!";
    list.append(p);
  }
  for (const note of [...state.notes].sort((a, b) => a.date.localeCompare(b.date))) {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.color = note.color;

    const time = document.createElement("time");
    time.dateTime = note.date;
    time.textContent = new Date(`${note.date}T00:00`).toLocaleDateString("en-IN",
      { day: "numeric", month: "long", year: "numeric" });

    const text = document.createElement("p");
    text.textContent = note.text;       // textContent (never innerHTML) blocks XSS

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.onclick = async () => {
      if (!confirm("Remove this memory forever?")) return;
      try {
        await api(`/api/notes/${note.id}`, { method: "DELETE" });
        state.notes = state.notes.filter((n) => n.id !== note.id);
        render();
        showNotes();
      } catch (e) {
        alert(e.message);
      }
    };
    card.append(time, text, remove);
    list.append(card);
  }
}

$("jarBtn").onclick = () => { showNotes(); $("readDialog").showModal(); };
for (const b of document.querySelectorAll("[data-close]")) {
  b.onclick = () => b.closest("dialog").close();
}

load();
