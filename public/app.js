import { CHANCES, score, keyMarks, status, pickAnswer, emptyStats, addResult } from "./game.js";
import { WORDS } from "./words.js";

const $ = (id) => document.getElementById(id);
const SAVE_KEY = "fun-word";
const REMEMBER = 500; // do not repeat the last 500 answers of each length

const answers = {};
const allowed = {};
for (const n of [5, 6, 7]) {
  answers[n] = WORDS[n].answers.split(" ");
  allowed[n] = new Set([...answers[n], ...WORDS[n].extra.split(" ")]);
}

// ---------- Saved progress ----------

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved?.games && saved?.stats) return saved;
  } catch { /* nothing saved, or storage is blocked */ }
  return { length: 5, seenHelp: false, games: {}, stats: {}, recent: {} };
}

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch { /* the game still works, it just will not be remembered */ }
}

const state = load();
let typed = "";
let revealTimer = 0; // not 0 while tiles are turning over

const game = () => state.games[state.length];
const stats = () => state.stats[state.length];
const gameStatus = () => status(game().guesses, game().answer);

function newGame() {
  const n = state.length;
  const recent = state.recent[n] || [];
  const answer = pickAnswer(answers[n], recent);
  state.recent[n] = [...recent, answer].slice(-REMEMBER);
  state.games[n] = { answer, guesses: [] };
  typed = "";
  save();
}

// ---------- Drawing ----------

function drawBoard(flipRow = -1) {
  const n = state.length;
  const { answer, guesses } = game();
  const board = $("board");
  board.style.setProperty("--cols", n);
  board.style.setProperty("--rows", CHANCES[n]);
  board.replaceChildren();

  for (let r = 0; r < CHANCES[n]; r++) {
    const row = document.createElement("div");
    row.className = "row";
    const word = guesses[r] ?? (r === guesses.length ? typed : "");
    const marks = guesses[r] ? score(guesses[r], answer) : [];
    if (guesses[r]) {
      row.setAttribute("role", "img");
      row.setAttribute("aria-label", describe(guesses[r], marks));
    }
    for (let i = 0; i < n; i++) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.textContent = word[i] || "";
      if (marks[i]) tile.classList.add(marks[i]);
      else if (word[i]) tile.classList.add("typed");
      if (r === flipRow) {
        tile.classList.add("flip");
        tile.style.setProperty("--i", i);
      }
      row.append(tile);
    }
    board.append(row);
  }
}

function describe(word, marks) {
  const names = { hit: "correct", near: "wrong place", miss: "not in word" };
  return [...word].map((c, i) => `${c.toUpperCase()} ${names[marks[i]]}`).join(", ");
}

function drawKeys() {
  const best = keyMarks(game().guesses, game().answer);
  const names = { hit: "correct", near: "wrong place", miss: "not in word" };
  for (const key of document.querySelectorAll("[data-key]")) {
    const letter = key.dataset.key;
    if (letter.length > 1) continue;
    key.className = best[letter] || "";
    key.setAttribute("aria-label", best[letter] ? `${letter}, ${names[best[letter]]}` : letter);
  }
}

function drawControls() {
  for (const button of document.querySelectorAll("[data-length]")) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.length) === state.length));
  }
  const over = gameStatus() !== "playing";
  $("again-bar").hidden = !over;
  $("keyboard").hidden = over;
}

function drawAll() {
  drawBoard();
  drawKeys();
  drawControls();
}

let toastTimer;
function toast(text) {
  $("toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").textContent = ""), 1800);
}

function showResult() {
  const { answer, guesses } = game();
  const won = gameStatus() === "won";
  $("result-title").textContent = won
    ? `You got it in ${guesses.length}!`
    : "Out of tries";
  $("result-word").textContent = answer;
  $("meaning").href = `https://www.merriam-webster.com/dictionary/${answer}`;
  $("result").showModal();
}

function showStats() {
  const s = stats();
  $("stats-title").textContent = `${state.length} letters`;
  const rate = s.played ? Math.round((s.won / s.played) * 100) : 0;
  const cells = [["Played", s.played], ["Win %", rate], ["Streak", s.streak], ["Best streak", s.best]];
  $("numbers").replaceChildren(...cells.map(([label, value]) => {
    const cell = document.createElement("div");
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = value;
    cell.append(dt, dd);
    return cell;
  }));
  const most = Math.max(1, ...s.spread);
  $("spread").replaceChildren(...s.spread.map((count, i) => {
    const li = document.createElement("li");
    const label = document.createElement("span");
    const track = document.createElement("div");
    const bar = document.createElement("div");
    label.textContent = i + 1;
    track.className = "track";
    bar.className = count ? "bar full" : "bar";
    bar.style.width = `${(count / most) * 100}%`;
    bar.style.maxWidth = "100%";
    if (!count) bar.style.width = "28px";
    bar.textContent = count;
    track.append(bar);
    li.append(label, track);
    return li;
  }));
  $("stats").showModal();
}

// ---------- Playing ----------

function reject(text) {
  toast(text);
  const row = $("board").children[game().guesses.length];
  row.classList.remove("shake");
  void row.offsetWidth; // restart the animation
  row.classList.add("shake");
}

function submit() {
  const n = state.length;
  if (typed.length < n) return reject("Not enough letters");
  if (!allowed[n].has(typed)) return reject("Not in the word list");
  if (game().guesses.includes(typed)) return reject("Already tried");

  const g = game();
  g.guesses.push(typed);
  typed = "";
  const result = gameStatus();
  if (result !== "playing") {
    state.stats[n] = addResult(stats(), result === "won", g.guesses.length);
  }
  save(); // saved before the animation, so closing the app loses nothing

  const row = g.guesses.length - 1;
  drawBoard(row);
  $("spoken").textContent = describe(g.guesses[row], score(g.guesses[row], g.answer));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  revealTimer = setTimeout(() => {
    revealTimer = 0;
    drawKeys();
    drawControls();
    if (result !== "playing" && !document.querySelector("dialog[open]")) showResult();
  }, still ? 0 : n * 120 + 350);
}

function press(key) {
  if (revealTimer || gameStatus() !== "playing") return;
  if (key === "enter") return submit();
  if (key === "back") typed = typed.slice(0, -1);
  else if (typed.length < state.length) typed += key;
  else return;
  drawBoard();
  if (key !== "back") {
    $("board").children[game().guesses.length].children[typed.length - 1].classList.add("pop");
  }
}

function openLength(n) {
  clearTimeout(revealTimer);
  revealTimer = 0;
  state.length = n;
  typed = "";
  state.stats[n] ||= emptyStats(n);
  if (!state.games[n]) newGame();
  save();
  drawAll();
}

function again() {
  $("result").close();
  newGame();
  drawAll();
}

// ---------- Buttons and keys ----------

for (const letters of ["qwertyuiop", "asdfghjkl", "zxcvbnm"]) {
  const row = document.createElement("div");
  row.className = "keys";
  const add = (key, text, label) => {
    const button = document.createElement("button");
    button.dataset.key = key;
    button.textContent = text;
    if (label) { button.className = "wide"; button.setAttribute("aria-label", label); }
    button.addEventListener("click", () => press(key));
    row.append(button);
  };
  if (letters[0] === "z") add("enter", "Enter", "Enter");
  for (const c of letters) add(c, c);
  if (letters[0] === "z") add("back", "Del", "Delete");
  $("keyboard").append(row);
}

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (document.querySelector("dialog[open]")) return;
  const key = event.key.toLowerCase();
  // Let Enter work normally on a focused button outside the letter keys.
  if (key === "enter" && event.target.closest?.("button:not([data-key])")) return;
  if (key === "enter") {
    event.preventDefault();
    if (gameStatus() === "playing") press("enter");
    else if (!revealTimer) again();
  } else if (key === "backspace") press("back");
  else if (/^[a-z]$/.test(key)) press(key);
});

for (const button of document.querySelectorAll("[data-length]")) {
  button.addEventListener("click", () => openLength(Number(button.dataset.length)));
}
for (const button of document.querySelectorAll("dialog .close")) {
  button.addEventListener("click", () => button.closest("dialog").close());
}
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
}
$("again").addEventListener("click", again);
$("result-again").addEventListener("click", again);
$("show-result").addEventListener("click", showResult);
$("open-stats").addEventListener("click", showStats);
$("open-help").addEventListener("click", () => $("help").showModal());

// ---------- Start ----------

openLength(CHANCES[state.length] ? state.length : 5);

const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
$("install-tip").hidden = installed;
if (!state.seenHelp) {
  state.seenHelp = true;
  save();
  $("help").showModal();
}

if ("serviceWorker" in navigator) {
  const alreadySaved = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register("sw.js").catch(() => {
    $("offline-state").textContent = "Could not save for offline play. Reload while online to retry.";
  });
  navigator.serviceWorker.ready.then((registration) => {
    $("offline-state").textContent = "Ready to play offline.";
    if (alreadySaved) registration.active.postMessage("update");
    else toast("Ready to play offline");
  });
  navigator.storage?.persist?.().catch(() => {});
} else {
  $("offline-state").textContent = "This browser cannot save the game for offline play.";
}
